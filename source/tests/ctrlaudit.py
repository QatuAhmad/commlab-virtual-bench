from playwright.sync_api import sync_playwright
JS = r"""(() => {
 const S=__S, MODS=__MODS, out=[]; const nsteps=S.exp.steps.length;
 const sig = () => { const ctx=__sim(5); const parts=[]; for (const id of S.order) { const d=MODS[S.mods[id].type]; for (const sid of Object.keys(d.out||{})) { let y; try { y=ctx.out(id,sid); } catch(e){ continue; } if(!y) continue; let s=0; for (let i=0;i<y.length;i+=7) s+=Math.abs(y[i])*(1+i%13); parts.push(id+'.'+sid+':'+s.toFixed(4)); } } return parts; };
 const svg = id => { try { return __panel(S.mods[id], 0); } catch(e) { return ''; } };
 const seen = {};
 for (let st=0; st<nsteps; st++) { __B.go(st); 
   for (const id of S.order) { const m=S.mods[id], d=MODS[m.type];
     const keys = (d.params||[]).map(p=>p.k);
     for (const k of keys) { const tag=m.type+'.'+k; if (seen[tag]==='ok') continue;
       const p=d.params.find(q=>q.k===k), v0=m.p[k]; let v1;
       if (p.type==='toggle') v1=!v0; else if (p.type==='select') { const o=p.opts.map(x=>x[0]); v1=o[(o.indexOf(String(v0))+1)%o.length]; if (typeof v0==='number') v1=+v1; }
       else if (p.type==='range' || p.type==='num') v1 = v0 === p.max ? (p.min+p.max)/2 : Math.min(p.max, v0 + (p.max-p.min)*0.3);
       else if (p.type==='bits') v1 = (v0 ?? 127) ^ 0x40; else continue;
       const a=sig(), sa=svg(id); m.p[k]=v1; const b=sig(), sb=svg(id); m.p[k]=v0;
       const dOut = a.join()!==b.join(), dSvg = sa!==sb;
       if (dOut) seen[tag]='ok'; else if (!seen[tag]) seen[tag] = dSvg ? 'display only' : 'NO EFFECT'; else if (seen[tag]==='NO EFFECT' && dSvg) seen[tag]='display only';
     } } }
 return Object.entries(seen).filter(([k,v])=>v!=='ok').map(([k,v])=>k+' → '+v).join('\n') || 'all ok';
})()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_page(viewport={'width':1500,'height':1000})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    for i in range(1,12):
        pg.goto(f'file:///home/claude/work/site/debug.html#exp-{i}'); pg.wait_for_timeout(600)
        print(f'exp-{i}:', pg.evaluate(JS))
    print(errs); b.close()
