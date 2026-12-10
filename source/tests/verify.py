import re, json, math
def tiles(e):
    out={}
    for b in open(f'audit/{e}.txt').read().split('\n['):
        L=b.split('\n'); lab=re.sub(r'^\[?\d+\] ','',L[0]).strip(); rd=[l for l in L if 'READ' in l][0]
        out.setdefault(lab,rd)
    return out
T={e:tiles(e) for e in [f'exp-{i}' for i in range(1,12)]}
def get(e,lab):
    for k,v in T[e].items():
        if k.startswith(lab): return v
    raise KeyError(e+' '+lab+' '+str(list(T[e])[:40]))
def peak(e,lab,ch,f):
    r=get(e,lab); m=re.search(ch+r' peaks (.*?)(?: U[AB]1 peaks|$)',r); best=None
    for fk,a in re.findall(r'([\d.]+) kHz: ([\d.]+) V',m.group(1)):
        if abs(float(fk)-f)<0.06: best=float(a)
    return best
def vss(e,lab,ch): return float(re.search(ch+r' Vss ([\d.\-]+)',get(e,lab)).group(1))
def mean(e,lab,ch): return float(re.search(ch+r' Vss [^U]*?mean ([\d.\-]+)',get(e,lab)).group(1))
def fq(e,lab,ch):
    m=re.search(ch+r' Vss \S+ V · f ([\d.]+) (k?Hz)',get(e,lab)); return float(m.group(1))*(1 if m.group(2)=='kHz' else 1e-3)
J=lambda n,b: sum((-1)**k/(math.factorial(k)*math.factorial(k+n))*(b/2)**(2*k+n) for k in range(40))
H4=lambda f,fc: 1/math.sqrt(1+(f/fc)**8)
R=[]
def add(e,what,theory,sim,unit='V',note=''):
    R.append([e,what,theory,sim,unit,note])
add(1,'AM carrier line (16 kHz)',2.0,peak('exp-1','s6 6','UB1',16))
add(1,'AM side line 14 kHz, μ = 0.5',0.5,peak('exp-1','s6 6','UB1',14))
add(1,'AM side line, μ = 1',1.0,peak('exp-1','s6 · μ = 1','UB1',14))
add(1,'Square carrier, 1st line 4A/π',4*2/math.pi,peak('exp-1','s5 5','UB1',16),note='3rd/5th read lower: finite edges (explained on the step)')
add(1,'3.4 kHz LPF at 7 kHz, |H|·Am',2*H4(7000,3400),vss('exp-1','s4 · fm = 7 kHz','UB1')/2)
add(1,'Coherent demod, message amplitude at φ = 45°',1*math.cos(math.pi/4)*H4(2000,3400),vss('exp-1','s8 · φ = 45°','UB1')/2)
add(1,'Coherent demod at φ = 90° (null)',0.0,vss('exp-1','s8 · φ = 90°','UB1')/2)
add(2,'DSB-SC side lines (14 / 18 kHz)',0.5,peak('exp-2','s2 2','UB1',18))
add(2,'SSB-SC single line at 14 kHz (Vss 6 V)',0.745,peak('exp-2','s5 · FFT','UB1',14))
add(3,'Demodulated DSB amplitude',1.0*H4(2000,3400),peak('exp-3','s3 3','UB1',2))
add(3,'Demodulated SSB amplitude',0.5*H4(2000,3400),peak('exp-3','s3 · SSB','UB1',2))
add(4,'k<sub>f</sub>: carrier at +10 V DC',22.0,fq('exp-4','s3 · 10 V','UA1'),'kHz')
add(4,'k<sub>f</sub>: carrier at −6 V DC',18.8,fq('exp-4','s3 · -6 V','UA1'),'kHz')
add(4,'FM β = 0.667: J₀ line',2*J(0,2/3),peak('exp-4','s4 4','UA1',20))
add(4,'FM β = 0.667: J₁ line',2*J(1,2/3),peak('exp-4','s4 4','UA1',23))
add(4,'FM β = 10: J₂ line',2*abs(J(2,10)),peak('exp-4','s4 · fm = 200 Hz','UA1',19.6))
add(4,'Carrier null at β = 2.405 (J₀ ≈ 0)',0.0,peak('exp-4','s6 · β = 2.4048','UA1',20) or 0.0,note='carrier line disappears')
add(4,'PLL τ1 at 1 kHz (A<sub>d</sub>)',2.447,peak('exp-4','s9 · 1000 Hz τ1','UB1',1))
add(4,'PLL τ2 + pre-emphasis at 3 kHz',4.773,peak('exp-4','s10 · 3000 Hz τ2','UB1',3))
add(5,'PM β = 1.745: J₀ line',2*J(0,1.745),peak('exp-5','s3 3','UA1',20))
add(5,'PM β = 1.745: J₁ line',2*J(1,1.745),peak('exp-5','s3 3','UA1',23))
add(5,'PM demod τ2 at 1 kHz',8.774,peak('exp-5','s5 · 1000 Hz τ2','UB1',1))
add(5,'PM demod τ2 at 3 kHz (clipped ±12 V)',14.46,peak('exp-5','s5 · 3000 Hz τ2','UB1',3),note='fundamental of the clipped sine')
sinc=lambda x: 1 if x==0 else math.sin(math.pi*x)/(math.pi*x)
add(6,'Pulse 10 %: 1st line 2Ad·sinc(d)',20*.1*sinc(.1),peak('exp-6','s1 · 10 %','UA1',1))
add(6,'Pulse 20 %: 3rd line',20*.2*abs(sinc(.6)),peak('exp-6','s1 · 20 %','UA1',3))
add(6,'Pulse 50 %: 1st line',20*.5*sinc(.5),peak('exp-6','s1 · 50 %','UA1',1))
add(6,'Sampling clock line at 5 kHz (d = 50 %)',10/math.pi,peak('exp-6','s2 2','UA1',5))
add(6,'Aliasing: image at fp − fm = 2 kHz present',None,peak('exp-6','s7 · Output FFT','UB1',2),note='alias line appears in the output')
add(7,'Code for −9 V → 01110011 → output',-115.5*20/256,mean('exp-7','s5 · -9 V','UB1'))
add(7,'Code for +5 V → 11000000 → output',64.5*20/256,mean('exp-7','s5 · 5 V','UB1'))
add(8,'TDM PCM: CH1 recovered (10 Vss in)',10.0,vss('exp-8','s1 · CH1','UB1'),note='hold steps + reconstruction-filter ripple')
add(8,'TDM PCM: CH2 recovered (5 Vss in)',5.0,vss('exp-8','s1 · CH2','UB1'))
add(9,'LDM A<sub>max</sub> at 100 Hz: 2δf<sub>CL</sub>/2πf (Vss)',3.18,vss('exp-9','s7 · 100 Hz','UB1'))
add(9,'LDM A<sub>max</sub> at 1 kHz (Vss)',0.32,vss('exp-9','s7 · 1000 Hz','UB1'))
add(10,'ASK carrier line, m = 100 %',1.0,peak('exp-10','s3 · A_11','UA1',20))
add(10,'ASK carrier line, m = 50 %',4/3,peak('exp-10','s3 · A_21','UA1',20))
add(10,'ASK first side lines (hard), mean of 19 & 21 kHz',2/math.pi,round((peak('exp-10','s3 · A_11','UA1',19)+peak('exp-10','s3 · A_11','UA1',21))/2,3),note='each line ±2 %: data harmonics fold across 0 Hz (39 − 20 = 19 kHz)')
add(11,'FSK line at 15 kHz',1.0,peak('exp-11','s2 · F_1','UA1',15))
add(11,'PSK first side lines (hard, 50 %), mean',4/math.pi,round((peak('exp-11','s5 · P_1','UA1',19)+peak('exp-11','s5 · P_1','UA1',21))/2,3),note='twice the ASK height, carrier gone')
R=[r for r in R if r[3] is not None or r[2] is None]
for r in R:
    e,w,t,s,u,n=r
    err='' if t is None else ('—' if t==0 else f'{100*(s-t)/abs(t):+.1f} %')
    print(f'exp{e:<2} {w[:48]:48} theory {t if t is None else round(t,3)!s:>7} sim {s!s:>7} {err}')
json.dump(R,open('verify.json','w'))
import statistics
errs=[abs(100*(r[3]-r[2])/r[2]) for r in R if r[2] not in (None,0)]
meta={'n':len(R),'med':round(statistics.median(errs),2),'max':round(max(errs),1),'screens':sum(len(open(f'audit/exp-{i}.txt').read().split('\n['))for i in range(1,12))}
open('src/verify.js','w').write('const VERIFY = '+json.dumps(R,ensure_ascii=False)+', VMETA = '+json.dumps(meta)+';\n')
print(meta)
