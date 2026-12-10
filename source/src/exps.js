/* ===================== EXPERIMENTS ===================== */
const P = k => { const [m, p] = k.split('.'); return S.mods[m] ? S.mods[m].p[p] : undefined; };
const f2 = (v, d = 2) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d);
const kHz = v => v >= 1000 ? f2(v / 1000, v % 1000 ? 2 : 0) + ' kHz' : f2(v, 0) + ' Hz';
const rows = r => `<table class="xt">${r.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table>`;
const Am = (id = 'fg1') => P(id + '.vpp') / 2;
const W = (...p) => p.map(s => s.split(' '));

/* reusable wiring — follows the manual's figures (jumpers where the figure shows a bridging plug) */
const CARJ = ['cftx.g_out cftx.f0_in', 'cftx.car_phi cftx.m1_car'];
const MSGJ = ['fg1.out cftx.lpf_in', 'cftx.lpf_out cftx.m1_in'];
const AMW = W('fg1.out cftx.m1_in', ...CARJ, 'fg1.out cassy.ua1', 'cftx.m1_tap cassy.ub1');
const DEMW = W(...MSGJ, ...CARJ, 'cftx.m1_tap cfrx.d1_in', 'cftx.car_phi cfrx.d1_car', 'cftx.m1_in cassy.ua1', 'cfrx.lpf_out cassy.ub1');
const DEMW0 = W(...MSGJ, ...CARJ, 'cftx.m1_tap cfrx.d1_in', 'cftx.car_phi cfrx.d1_car', 'cftx.m1_in cassy.ua1', 'cfrx.d1_out cassy.ub1');
const NCW = W(...MSGJ, 'cftx.g_out cftx.f0_in', 'cftx.car_sin cftx.m1_car', 'cftx.m1_tap cfrx.d1_in', 'cftx.car_phi cfrx.d1_car', 'cftx.m1_in cassy.ua1', 'cfrx.lpf_out cassy.ub1');
const SSBW = W(...MSGJ, ...CARJ, 'cftx.m1_out cftx.ch1_in', 'cftx.m1_in cassy.ua1', 'cftx.ch1_out cassy.ub1');
const SSBD = W(...MSGJ, ...CARJ, 'cftx.m1_out cftx.ch1_in', 'cftx.ch1_out cfrx.d1_in', 'cftx.car_phi cfrx.d1_car', 'cftx.m1_in cassy.ua1', 'cfrx.lpf_out cassy.ub1');
const SSBN = W(...MSGJ, 'cftx.g_out cftx.f0_in', 'cftx.car_sin cftx.m1_car', 'cftx.m1_out cftx.ch1_in', 'cftx.ch1_out cfrx.d1_in', 'cftx.car_phi cfrx.d1_car', 'cftx.m1_in cassy.ua1', 'cfrx.lpf_out cassy.ub1');
const PLLB = [...MSGJ, 'cftx.g_out cftx.f0_in', 'cftx.car_sq cftx.m1_car', 'cftx.m1_out cftx.ch1_in', 'cftx.ch1_out cftx.sum_a', 'cftx.pilot_out cftx.sum_b', 'cftx.sum_out cfrx.rx_in', 'cfrx.rx_ch1_out cfrx.d1_in', 'cfrx.cr_out cfrx.d1_car'];
const FMW = W('fg1.out fmmod.fm_in', 'fg1.out cassy.ua1', 'fmmod.fm_out cassy.ub1');
const FMDW = W('fg1.out fmmod.fm_in', 'fmmod.fm_out fmdem.dem_in', 'fg1.out cassy.ua1', 'fmdem.dem_out cassy.ub1');
const PAMIN = ['fg1.out pammod.busb', 'pammod.busa pammod.ch1_in', 'pammod.ch1_f pammod.ch1_s'];
const PAMW = W(...PAMIN, 'pammod.ch1_f cassy.ua1', 'pammod.pam1 cassy.ub1');
const PAMDW = W(...PAMIN, 'pammod.pam1 pammod.pam', 'pammod.pam pamdem.pam_in', 'pammod.clock pamdem.clock_in', 'pamdem.dm1 pamdem.f1_in', 'pammod.ch1_f cassy.ua1', 'pamdem.f1_out cassy.ub1');
const PCMW = W('pcmmod.dc_out pcmmod.pam_in', 'pcmmod.pcm_out pcmdem.pcm_in', 'pcmmod.pam_in cassy.ua1', 'pcmdem.pam_out cassy.ub1');
const DMW = (plug, probe) => W('fg1.out dmod.sm_in', `dmod.${plug} dmod.int_in`, 'fg1.out cassy.ua1', `dmod.${probe} cassy.ub1`);
const ASKW = W('fg1.out askmod.tx_in', 'askmod.mod_in cassy.ua1', 'askmod.tx_out cassy.ub1');
const ASKDW = W('fg1.out askmod.tx_in', 'askmod.tx_out askdem.rx_in', 'fg1.out cassy.ua1', 'askdem.rx_out cassy.ub1');
const TDMB = [...PAMIN, 'fg2.out pammod.ch2_in', 'pammod.ch2_f pammod.ch2_s', 'pammod.pam1 pammod.pam', 'pammod.pam pamdem.pam_in', 'pammod.clock pamdem.clock_in', 'pamdem.dm1 pamdem.f1_in', 'pamdem.dm2 pamdem.f2_in'];

const N3 = W('fg1.out cftx.m1_in', ...CARJ, 'cftx.m1_tap noise.n_in', 'cftx.m1_tap cassy.ua1', 'noise.n_out cassy.ub1');
const N3D = W('fg1.out cftx.m1_in', ...CARJ, 'cftx.m1_tap noise.n_in', 'noise.n_out cfrx.d1_in', 'cftx.car_phi cfrx.d1_car', 'noise.n_out cassy.ua1', 'cfrx.lpf_out cassy.ub1');
const N3S = W('fg1.out cftx.m1_in', ...CARJ, 'cftx.m1_out cftx.ch1_in', 'cftx.ch1_out noise.n_in', 'noise.n_out cfrx.rx_in', 'cfrx.rx_ch1_out cfrx.d1_in', 'cftx.car_phi cfrx.d1_car', 'noise.n_out cassy.ua1', 'cfrx.lpf_out cassy.ub1');
const N3N = W('fg1.out cftx.m1_in', ...CARJ, 'noise.n_out cfrx.d1_in', 'cftx.car_phi cfrx.d1_car', 'noise.n_out cassy.ua1', 'cfrx.lpf_out cassy.ub1');
const N3NS = W('fg1.out cftx.m1_in', ...CARJ, 'noise.n_out cfrx.rx_in', 'cfrx.rx_ch1_out cfrx.d1_in', 'cftx.car_phi cfrx.d1_car', 'noise.n_out cassy.ua1', 'cfrx.lpf_out cassy.ub1');
const P8L = ['pammod.ch1_f pammod.ch1_s', 'pammod.ch2_f pammod.ch2_s', 'pammod.pam1 pammod.pam', 'pammod.pam pcmmod.pam_in', 'pammod.clock pcmmod.clk_in', 'pcmmod.pcm_out pcmdem.pcm_in', 'pcmdem.pam_out pamdem.pam_in', 'pcmdem.clock pamdem.clock_in', 'pamdem.dm1 pamdem.f1_in', 'pamdem.dm2 pamdem.f2_in'];
const P8 = ['fg1.out pammod.busb', 'pammod.busa pammod.ch1_in', 'fg2.out pammod.ch2_in', ...P8L];
const P8Q = ['fg1.out pammod.busb', 'pammod.busa pammod.ch1_in', 'pammod.busc pammod.ch2_in', ...P8L];
const qnExp = () => { const mk = P('pcmmod.mask'); let tz = 0; while (tz < 7 && !((mk >> tz) & 1)) tz++; const D = 10 / 128 * 2 ** tz, nl = P('pcmmod.nl') === 'nl', f = P('fg1.f'), hold = 2 * P('fg1.vpp') * f / (2 * pamFp(S.mods.pammod));
  return rows([['Step Δ', `${f2(D * 1000, 0)} mV${nl ? ' near 0 V — larger near ±10 V (companding)' : ''}`], ['Quantization noise', `${nl ? 'grows with the signal level' : 'a sawtooth between ±Δ/2'}, rms ≈ Δ/√12 = ${f2(D / Math.sqrt(12) * 1000, 0)} mV${nl ? ' (at small levels)' : ''}`], ['Sample-and-hold part', `the input moves ≈ ${f2(hold * 1000, 0)} mV between two samples → ${hold > D ? '<b class="bad">larger than Δ</b>: the error is now mostly due to the message frequency' : 'smaller than Δ: the error is mostly quantization'}`], ['Three traces', 'UA1 input, UB1 staircase output, UA1 − UB1 = error (as QNoise.labx)']]); };
const FGs = (o = {}) => Object.fromEntries(Object.entries(o).map(([k, v]) => ['fg1.' + k, v]));

/* expected-value helpers */
const amExp = () => { const a = Am(), mu = K_AM * a, f = P('fg1.f'); return rows([['Message', `A<sub>m</sub> = ${f2(a)} V, f<sub>m</sub> = ${kHz(f)}`], ['Modulation index μ = k·A<sub>m</sub>', `<b>${f2(mu, 3)}</b> (k = ${K_AM} V⁻¹)`], ['Envelope A<sub>max</sub> / A<sub>min</sub>', `${f2(AC * (1 + mu))} V / ${f2(AC * (1 - mu))} V ${mu > 1 ? '(over-modulation: envelope crosses zero → phase reversal)' : ''}`], ['μ from screen', '(A<sub>max</sub> − A<sub>min</sub>) / (A<sub>max</sub> + A<sub>min</sub>)']]); };
const amSpec = () => { const a = Am(), mu = K_AM * a, f = P('fg1.f'), sb = mu * AC / 2, eta = mu * mu / (2 + mu * mu), fc = CFC(); return rows([['Carrier line', `${kHz(fc)} → ${f2(AC)} V`], ['Side lines', `${kHz(fc - f)} and ${kHz(fc + f)} → ${f2(sb, 3)} V each`], ['Bandwidth', `B = 2f<sub>m</sub> = ${kHz(2 * f)}`], ['μ from spectrum', `2·A<sub>SB</sub> / A<sub>c</sub> = ${f2(mu, 3)}`], ['Power (1 Ω)', `P<sub>c</sub> = ${f2(AC * AC / 2, 3)} W, P<sub>SB</sub> = 2·${f2(sb * sb / 2, 4)} W`], ['Efficiency η = μ²/(2+μ²)', `<b>${f2(100 * eta, 1)} %</b> (max 33.3 % at μ = 1)`]]); };
const lpfExp = () => { const f = P('fg1.f'), h = butterH(f, 3400, 4); return rows([['LPF (4th-order, f<sub>c</sub> = 3.4 kHz) at ' + kHz(f), `|H| = ${f2(h.mag, 3)} (${f2(20 * Math.log10(h.mag), 1)} dB)`], ['Phase shift', `${f2(h.ph * 180 / Math.PI, 1)}° → time delay ${f2(-h.ph / TAU / f * 1e6, 0)} µs`]]); };
const bess = (beta, A = AC) => [0, 1, 2, 3, 4, 5].map(n => `J<sub>${n}</sub>: ${f2(A * Math.abs(besselJ(n, beta)), 3)} V`).join(' · ');
const loopExp = (pre, pm) => { const a = Am(), f = P('fg1.f'), [fc, q] = LOOP[P('fmdem.tau')], h = lpH(f, fc, [q]).mag * butterH(f, 6000, 2).mag, g = (pre ? shelfH(f, 150e-6, 15e-6) : 1) * (pm ? KP * f / KF : 1);
  return rows([['Loop filter', `${P('fmdem.tau') === 't1' ? 'τ1 (narrow, ≈1.2 kHz, peaking)' : 'τ2 (wide, ≈3.5 kHz)'}`], pre ? ['Pre-emphasis gain at ' + kHz(f), f2(shelfH(f, 150e-6, 15e-6), 2)] : null, (() => { const lin = a * g * h; if (lin <= DEM_RAIL) return ['Expected A<sub>d</sub>', `<b>${f2(lin, 3)} V</b> → A<sub>d</sub>/A<sub>m</sub> = ${f2(g * h, 3)}`]; const r = DEM_RAIL / lin, fund = 2 * lin / Math.PI * (Math.asin(r) + r * Math.sqrt(1 - r * r));
    return ['Expected A<sub>d</sub>', `linear theory ${f2(lin, 2)} V is above the ±${DEM_RAIL} V rail → the output is <b>clipped</b> (flat tops). FFT line ≈ <b>${f2(fund, 2)} V</b>, peak ${DEM_RAIL} V. A real demodulator saturates the same way — use a smaller V<sub>ss</sub> to stay linear.`]; })()].filter(Boolean)); };

const EXPS = [
 {
  n: 1, id: 'exp-1', t: 'Normal Amplitude Modulation & Demodulation', kit: 'CF Transmitter + CF Receiver — 16 kHz kit (lab) / 20 kHz (manual)', mods: ['psu', 'fg1', 'cftx', 'cfrx', 'cassy'],
  th: `Your lab kit (photos) is the 16 kHz version: 160 kHz ÷ 10. The manual figures show the 20 kHz kit (÷ 8); switch the kit version in the CF panels’ inspector. s(t) = A<sub>c</sub>[1 + k·m(t)]·cos(2πf<sub>c</sub>t), μ = k·A<sub>m</sub> = (A<sub>max</sub>−A<sub>min</sub>)/(A<sub>max</sub>+A<sub>min</sub>). Spectrum: carrier ±f<sub>m</sub> side lines of μA<sub>c</sub>/2, B = 2f<sub>m</sub>, η = μ²/(2+μ²). Coherent demodulation multiplies by the carrier and low-pass filters: output ∝ cos φ.`,
  steps: [
   { t: 'Message signal m(t)', set: FGs({ wave: 'sine', f: 2000, vpp: 4, off: 0 }), w: W('fg1.out cassy.ua1'), cas: { mode: 'time', T: 2.5, dt: 10 },
     d: 'Set the function generator to sine, V<sub>ss</sub> = 4 V, f<sub>m</sub> = 2 kHz and plot 5 cycles.',
     exp: () => rows([['V<sub>ss</sub>', P('fg1.vpp') + ' V'], ['Period', f2(1e3 / P('fg1.f'), 3) + ' ms'], ['5 cycles', f2(5e3 / P('fg1.f'), 2) + ' ms']]) },
   { t: 'Carrier signal (sine & square)', w: W('cftx.g_out cftx.f0_in', 'cftx.car_sin cassy.ua1', 'cftx.car_sq cassy.ub1'), cas: { mode: 'time', T: 0.25, dt: 2.5 },
     d: 'Bridge G (160 kHz) into the f₀ divider with the vertical jumper — without it the carrier block is dead. The 16 kHz kit divides by 10 (the 20 kHz kit in the manual by 8). Probe the sine and the square carrier.',
     exp: () => rows([['A<sub>c</sub>', AC + ' V (sine)'], ['f<sub>c</sub>', `${kHz(CFC())} = 160 kHz / ${CFC() === 16000 ? 10 : 8}`], ['Square carrier', `±2 V, period ${f2(1e6 / CFC(), 1)} µs`]]),
     q: [['What is a frequency oscillator?', 'A circuit that produces a periodic signal at a set frequency without an input (here a 160 kHz clock that is divided down to the carrier).']] },
   { t: 'Modulated signal s(t) — CARRIER ON', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4 }), 'cftx.carrier': true }, w: AMW, cas: { mode: 'time', T: 2.5, dt: 10 },
     d: 'As in the manual figure: FG OUT → M1 input, jumper from the φ output to the M1 carrier input (φ at minimum = 0°), CARRIER ON. UA1 on m(t), UB1 on the lower M1 output socket s(t). Lay m(t) on the envelope with the UA1 ↕ shift box or the ↕ Shift trace tool (Alt+S): drag the red curve up onto the upper envelope.',
     v: [{ l: 'f<sub>m</sub> = 1 kHz', set: FGs({ f: 1000 }) }, { l: 'f<sub>m</sub> = 3 kHz', set: FGs({ f: 3000 }) }, { l: 'V<sub>ss</sub> = 2 V', set: FGs({ f: 2000, vpp: 2 }) }, { l: 'V<sub>ss</sub> = 6 V', set: FGs({ f: 2000, vpp: 6 }) }, { l: 'μ = 1 (V<sub>ss</sub> = 8 V)', set: FGs({ f: 2000, vpp: 8 }) }, { l: 'μ > 1 (V<sub>ss</sub> = 12 V)', set: FGs({ f: 2000, vpp: 12 }) }],
     exp: amExp,
     q: [['Describe s(t) in terms of m(t).', 'The envelope of s(t) follows A<sub>c</sub>[1 + k·m(t)]: the upper envelope is a shifted copy of m(t), the lower envelope its mirror.'], ['Effect of changing f<sub>m</sub>?', 'Only the envelope speed changes; μ stays the same because μ = k·A<sub>m</sub> does not depend on f<sub>m</sub>.'], ['Effect of changing A<sub>m</sub>?', 'μ grows linearly with A<sub>m</sub> (0.25, 0.5, 0.75 for 2, 4, 6 V<sub>ss</sub>). Above μ = 1 the envelope folds over (over-modulation) and an envelope detector would distort.']] },
   { t: 'LPF phase shift effect', set: FGs({ wave: 'sine', f: 2000, vpp: 4 }), w: W(...MSGJ, ...CARJ, 'fg1.out cassy.ua1', 'cftx.lpf_out cassy.ub1'), cas: { mode: 'time', T: 2.5, dt: 10 },
     d: 'Feed m(t) through the 0…3.4 kHz low-pass filter before the modulator and compare the input and output of the filter.',
     v: [{ l: 'f<sub>m</sub> = 2 kHz', set: FGs({ f: 2000 }) }, { l: 'f<sub>m</sub> = 7 kHz', set: FGs({ f: 7000 }) }],
     exp: lpfExp, q: [['What happens to the phase?', 'The filter delays the signal: a phase lag that grows with frequency (about −150° at 2 kHz for a 4th-order filter). The amplitude is unchanged inside the passband.'], ['At 7 kHz?', 'The tone is above the 3.4 kHz cut-off, so it is strongly attenuated (≈ −25 dB). The modulated signal almost loses its side bands: only the carrier is left.']] },
   { t: 'Spectrum of message & carriers (FFT)', set: FGs({ wave: 'sine', f: 2000, vpp: 4 }), w: W('cftx.g_out cftx.f0_in', 'fg1.out cassy.ua1', 'cftx.car_sq cassy.ub1'), cas: { mode: 'fft', T: 20, dt: 2.5, fmax: 120 },
     d: 'Switch CASSY Lab to FFT. A sine gives one line; the square carrier gives odd harmonics. Decrease the interval and increase the measuring time for a sharper impulse.',
     exp: () => rows([['Sine message', `one line at ${kHz(P('fg1.f'))}, height ${f2(Am())} V`], ['Square carrier', `lines at ${[1, 3, 5].map(n => kHz(n * CFC())).join(', ')} with ideal heights 4A/(nπ): ${[1, 3, 5].map(n => f2(4 * AC / (n * Math.PI))).join(', ')} V`], ['On the real kit', 'the square edges are not infinitely steep, so the 3rd and 5th lines read a little lower (≈ 0.81 and 0.45 V here). Only odd harmonics appear (50 % duty).']]),
     q: [['Does the spectrum of cosine differ from sine?', 'The magnitude spectrum is identical (one line at ±f<sub>m</sub>); only the phase differs by 90°.'], ['Why does the square carrier have more lines?', 'A square wave is a Fourier series of odd harmonics f, 3f, 5f… with amplitudes falling as 1/n.']] },
   { t: 'Spectrum of the AM signal', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4 }), 'cftx.carrier': true }, w: AMW, cas: { mode: 'fft', T: 20, dt: 2.5, fmin: 8, fmax: 28 },
     d: 'Plot the FFT of s(t). Repeat for f<sub>m</sub> = 3 kHz fed directly (3 kHz is still inside the LPF passband, but feeding it directly avoids the filter loss).',
     v: [{ l: 'f<sub>m</sub> = 2 kHz', set: FGs({ f: 2000 }) }, { l: 'f<sub>m</sub> = 3 kHz', set: FGs({ f: 3000 }) }, { l: 'μ = 1', set: FGs({ f: 2000, vpp: 8 }) }],
     exp: amSpec,
     q: [['How do the upper/lower lines move with f<sub>m</sub>?', 'USB sits at f<sub>c</sub> + f<sub>m</sub> and LSB at f<sub>c</sub> − f<sub>m</sub>; both move away from the carrier as f<sub>m</sub> increases.'], ['Bandwidth?', 'B = 2f<sub>m</sub> (4 kHz for 2 kHz). For a general message B = 2W where W is the highest message frequency.'], ['When is the efficiency maximum?', 'At μ = 1: η = 1/3 = 33.3 %. Try the μ = 1 variant and compute 2·(0.5)²/2 ÷ total power.']] },
   { t: 'Coherent demodulation', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4 }), 'cftx.carrier': true, 'cftx.phi': 0 }, w: DEMW, cas: { mode: 'time', T: 2.5, dt: 10 },
     d: 'As in the manual figure: message through the 0…3.4 kHz filter into M1 (two jumpers), φ output jumpered to the M1 carrier input, s(t) straight into D1 (no filter on the way), and a wire stacked on the φ output to the D1 carrier input. UA1 on m(t), UB1 before and after the receiver output filter.',
     v: [{ l: 'Probe before filter', w: DEMW0 }, { l: 'Probe after filter', w: DEMW }],
     exp: () => { const a = Am(); return rows([['D1 output', 's(t)·c(t) = A<sub>c</sub>²[1+k m]/2 · (1 + cos 4πf<sub>c</sub>t)'], ['After LPF', `DC ${f2(AC * AC / 2)} V + message of amplitude ${f2(AC * AC * K_AM * a / 2)} V`], ['Why the filter?', 'removes the 2f<sub>c</sub> = 40 kHz term']]); },
     q: [['Why feed the carrier by a wire?', 'Coherent detection needs a local carrier with the same frequency and phase as the transmitter. In the lab we simply take it from the transmitter.'], ['Why is the output filter needed? (math)', 's·c = A<sub>c</sub>²(1+km)cos² ωt = A<sub>c</sub>²(1+km)/2 + A<sub>c</sub>²(1+km)/2·cos 2ωt; the LPF removes the term at 2f<sub>c</sub>.']] },
   { t: 'Non-coherent demodulation (phase φ)', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4 }), 'cftx.carrier': true, 'cftx.phi': 0 }, w: NCW, cas: { mode: 'time', T: 2.5, dt: 10 },
     d: 'Remove the M1 carrier jumper. Modulator carrier by wire from the sine pin before the phase shifter, demodulator carrier from the φ pin after it. Turn φ.',
     v: [0, 45, 60, 90, 135, 180].map(p => ({ l: `φ = ${p}°`, set: { 'cftx.phi': p } })),
     exp: () => { const ph = P('cftx.phi'), a = Am() * butterH(P('fg1.f'), 3400).mag; return rows([['Output ∝ cos φ', `cos ${ph}° = ${f2(Math.cos(ph * Math.PI / 180), 3)}`], ['Message amplitude', `${f2(AC * AC * K_AM * a / 2 * Math.abs(Math.cos(ph * Math.PI / 180)), 3)} V ${ph > 90 ? '(inverted)' : ''}`]]); },
     q: [['Conclusion?', 'The output is scaled by cos φ: phase error reduces the output and above 90° inverts it.'], ['When does it disappear?', 'At φ = 90° (quadrature null), cos 90° = 0.']] },
  ],
  post: [['Q3: m(t) = 2 sin 500πt, c(t) = sin 10kπt, k = 0.5', 'f<sub>m</sub> = 250 Hz, f<sub>c</sub> = 5 kHz, μ = 1. AM: carrier line 1 V at 5 kHz, side lines 0.5 V at 4.75 and 5.25 kHz. DSB: only the two side lines (k·A<sub>m</sub>/2 = 0.5 V).'], ['Q4: PLL', 'Phase detector (multiplier) compares input and VCO, loop filter keeps the slow error voltage, VCO changes frequency until it locks in frequency and phase to the input.']],
 },
 {
  n: 2, id: 'exp-2', t: 'DSB-SC and SSB Modulation', kit: 'CF Transmitter + CF Receiver — 16 kHz kit (lab) / 20 kHz (manual)', mods: ['psu', 'fg1', 'cftx', 'cfrx', 'cassy'],
  th: `DSB-SC: s(t) = k·m(t)·c(t) — no carrier line, two side lines, B = 2f<sub>m</sub>, η = 100 %. SSB-SC: filter one side band (the LSB filter keeps f<sub>c</sub> − f<sub>m</sub>), B = f<sub>m</sub>. Filtering normal AM leaves a residual carrier (SSB-RC, filter gain ≈ 0.2 at f<sub>c</sub>).`,
  steps: [
   { t: 'DSB-SC modulation (time)', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4 }), 'cftx.carrier': false }, w: AMW, cas: { mode: 'time', T: 2.5, dt: 10 },
     d: 'Same wiring as normal AM but set CARRIER OFF.', v: [{ l: 'f<sub>m</sub> 1 kHz', set: FGs({ f: 1000 }) }, { l: 'f<sub>m</sub> 3 kHz', set: FGs({ f: 3000 }) }, { l: 'V<sub>ss</sub> 2 V', set: FGs({ f: 2000, vpp: 2 }) }, { l: 'V<sub>ss</sub> 6 V', set: FGs({ f: 2000, vpp: 6 }) }],
     exp: () => rows([['Peak of s(t)', `A<sub>c</sub>·k·A<sub>m</sub> = ${f2(AC * K_AM * Am())} V`], ['Envelope', '|m(t)| — the carrier flips 180° at every zero of m(t)']]),
     q: [['Describe s(t)', 'The envelope is |m(t)|, not m(t); at each zero crossing of the message the carrier phase reverses. An envelope detector cannot recover it.']] },
   { t: 'DSB-SC spectrum', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4 }), 'cftx.carrier': false }, w: AMW, cas: { mode: 'fft', T: 20, dt: 2.5, fmin: 8, fmax: 28 },
     d: 'Two lines only, no carrier.', v: [{ l: 'f<sub>m</sub> 2 kHz', set: FGs({ f: 2000 }) }, { l: 'f<sub>m</sub> 3 kHz', set: FGs({ f: 3000 }) }],
     exp: () => { const f = P('fg1.f'), sb = AC * K_AM * Am() / 2, fc = CFC(); return rows([['Lines', `${kHz(fc - f)} and ${kHz(fc + f)}: ${f2(sb, 3)} V each`], ['Carrier', 'suppressed'], ['B', kHz(2 * f)], ['η', '100 % (all power in side bands)']]); } },
   { t: 'DSB-SC coherent demodulation', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4 }), 'cftx.carrier': false, 'cftx.phi': 0 }, w: DEMW, cas: { mode: 'time', T: 2.5, dt: 10 },
     d: 'Feed s(t) into D1 and the sine carrier into its carrier input.', v: [{ l: 'Before filter', w: DEMW0 }, { l: 'After filter', w: DEMW }],
     exp: () => rows([['After LPF', `A<sub>c</sub>²k·m(t)/2 → amplitude ${f2(AC * AC * K_AM * Am() / 2)} V, no DC`]]) },
   { t: 'DSB-SC non-coherent demodulation', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4 }), 'cftx.carrier': false, 'cftx.phi': 0 }, w: NCW, cas: { mode: 'time', T: 2.5, dt: 10 },
     d: 'Demodulator carrier taken after the phase shifter.', v: [0, 45, 90, 135, 180].map(p => ({ l: `φ = ${p}°`, set: { 'cftx.phi': p } })),
     exp: () => { const c = Math.cos(P('cftx.phi') * Math.PI / 180); return rows([['Output amplitude', `${f2(AC * AC * K_AM * Am() / 2 * Math.abs(c), 3)} V (∝ cos φ)`]]); },
     q: [['When does it disappear?', 'φ = 90°. DSB suffers the same cos φ problem as coherent AM.']] },
   { t: 'SSB-SC modulation (CH1 LSB filter)', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4 }), 'cftx.carrier': false }, w: SSBW, cas: { mode: 'time', T: 2.5, dt: 10 },
     d: 'CARRIER OFF; jumper the M1 output into the LSB filter (CH1 on the 16 kHz kit, CH2 on the 20 kHz kit).', v: [{ l: 'f<sub>m</sub> 1 kHz', set: FGs({ f: 1000 }) }, { l: 'f<sub>m</sub> 3 kHz', set: FGs({ f: 3000 }) }, { l: 'V<sub>ss</sub> 2 V', set: FGs({ f: 2000, vpp: 2 }) }, { l: 'V<sub>ss</sub> 6 V', set: FGs({ f: 2000, vpp: 6 }) }, { l: 'FFT', cas: { mode: 'fft', T: 20, dt: 2.5, fmin: 8, fmax: 28 } }],
     exp: () => { const f = P('fg1.f'), fc = CFC(), a = Am() * butterH(f, 3400).mag; return rows([['Output', `a single sine at f<sub>c</sub> − f<sub>m</sub> = ${kHz(fc - f)}`], ['Amplitude', `${f2(AC * K_AM * a / 2 * SSB_G(fc - f, fc), 3)} V (constant envelope)`], ['B', kHz(f)]]); },
     q: [['Why CARRIER OFF?', 'To make SSB-SC (filtering DSB-SC). With the carrier on, the non-ideal filter would leave a residual carrier (SSB-RC).'], ['Describe s(t)', 'For a single tone it is a pure sinusoid at f<sub>c</sub> − f<sub>m</sub>; its amplitude follows A<sub>m</sub>, its frequency follows f<sub>m</sub>.']] },
   { t: 'SSB-SC coherent & non-coherent demodulation', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4 }), 'cftx.carrier': false, 'cftx.phi': 0 }, w: SSBD, cas: { mode: 'time', T: 2.5, dt: 10 },
     d: 'Demodulate the SSB signal. Then feed M1 from the sine pin and the receiver from the φ pin, and turn φ.',
     v: [{ l: 'Coherent', w: SSBD }, ...[45, 90, 180].map(p => ({ l: `φ = ${p}°`, set: { 'cftx.phi': p }, w: SSBN }))],
     exp: () => rows([['Output amplitude', `${f2(AC * K_AM * Am() * butterH(P('fg1.f'), 3400).mag / 2 * SSB_G(CFC() - P('fg1.f'), CFC()), 3)} V`], ['With phase error φ', 'amplitude stays the same; the output tone is shifted in phase by φ (no null!)']]),
     q: [['Is SSB affected by non-coherence?', 'Not in amplitude: (A/2)cos((ω<sub>c</sub>−ω<sub>m</sub>)t)·cos(ω<sub>c</sub>t+φ) → (A/4)cos(ω<sub>m</sub>t + φ). Only a phase shift — inaudible for speech — while DSB is scaled by cos φ.']] },
   { t: 'PLL coherent demodulation (pilot tone)', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4 }), 'cftx.carrier': false }, w: W(...PLLB, 'cftx.pilot_out cassy.ua1', 'cfrx.cr_out cassy.ub1'), cas: { mode: 'time', T: 0.25, dt: 2.5 },
     d: 'Square carrier into M1 (the PLL makes a square carrier). Chain of jumpers: M1 → LSB filter → Σ, pilot → Σ, Σ → receiver IN; in the receiver jumper the filter output into D1 and the recovered carrier into the D1 carrier input. Compare the pilot and the recovered carrier, then the message and the output.',
     v: [{ l: 'Pilot vs recovered', w: W(...PLLB, 'cftx.pilot_out cassy.ua1', 'cfrx.cr_out cassy.ub1'), cas: { mode: 'time', T: 0.25, dt: 2.5 } }, { l: 'Message vs output', w: W(...PLLB, 'cftx.m1_in cassy.ua1', 'cfrx.lpf_out cassy.ub1'), cas: { mode: 'time', T: 2.5, dt: 10 } }, { l: 'Remove pilot (no lock)', w: W(...PLLB.filter(x => !x.includes('pilot_out')), 'cftx.m1_in cassy.ua1', 'cfrx.lpf_out cassy.ub1'), cas: { mode: 'time', T: 2.5, dt: 10 } }],
     exp: () => { const lk = !!(S.mods.cfrx && S.mods.cfrx.locked); return rows([['PLL', lk ? '<b class="ok">locked</b> to the pilot' : `<b class="bad">not locked</b> (no ${kHz(CFC())} pilot at the input)`], ['Recovered carrier', lk ? `square wave at ${kHz(CFC())}, same frequency & phase as the pilot (pilot is −30 dB ≈ 63 mV)` : `free-running VCO ≈ ${kHz(CFC() - 380)}, about 380 Hz off`], ['Demodulation', lk ? 'succeeds: the output is the 2 kHz message' : '<b class="bad">fails</b>: the 380 Hz carrier error shifts the tone (≈ 1.6 kHz instead of 2 kHz) and it drifts — this is why the pilot is needed']]); },
     q: [['Are the pilot and recovered signal the same?', 'Same frequency and phase, but the recovered carrier is a full-amplitude square wave, while the pilot is a weak sine.'], ['Does demodulation succeed?', 'Yes: the PLL regenerates a synchronous carrier, so coherent detection works without a wire from the transmitter.']] },
  ],
  post: [['m(t) = 2 sin 500πt, c(t) = sin 5kπt, filter gain at 2.5 kHz = 0.2', 'f<sub>m</sub> = 250 Hz, f<sub>c</sub> = 2.5 kHz. DSB: 2.25 and 2.75 kHz lines. SSB-SC (LSB): one line at 2.25 kHz. SSB-RC: LSB line plus a residual carrier at 2.5 kHz of 0.2 × the carrier amplitude.']],
 },
 {
  n: 3, id: 'exp-3', t: 'Noise in Normal AM and DSB', kit: 'CF Transmitter + Noise channel + CF Receiver', mods: ['psu', 'fg1', 'cftx', 'noise', 'cfrx', 'cassy'],
  steps: [
   { t: 'DSB-SC with noise (time)', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4, off: 0 }), 'cftx.carrier': false, 'noise.lvl': '0' }, w: N3, cas: { mode: 'time', T: 2.5, dt: 10 },
     d: 'Build the DSB-SC transmitter, wire s(t) into the noise channel input. UA1 on the channel input, UB1 on the channel output. Turn the noise level knob (click it) through −30, −12 and 0 dB.',
     v: NLV.map(l => ({ l: l === 'off' ? 'Noise OFF' : l + ' dB', set: { 'noise.lvl': l } })),
     exp: () => { const s = NOISE_RMS[P('noise.lvl')]; return rows([['Noise level', P('noise.lvl') === 'off' ? 'OFF' : P('noise.lvl') + ' dB'], ['Noise rms', `${f2(s * 1000, 1)} mV (0 dB = 500 mV rms in this simulator)`], ['Picture', s > .3 ? 'the DSB envelope is buried in fuzz' : s > .05 ? 'clear fuzz riding on the DSB signal, shape still visible' : s > .01 ? 'a thin fuzz on top of the DSB signal' : 'the clean DSB signal']]); } },
   { t: 'DSB-SC with noise (spectrum, 0–50 kHz)', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4, off: 0 }), 'cftx.carrier': false, 'noise.lvl': '0' }, w: N3, cas: { mode: 'fft', T: 20, dt: 2.5, fmin: 0, fmax: 50 },
     d: 'Same signals in FFT mode, 0–50 kHz.', v: NLV.map(l => ({ l: l === 'off' ? 'Noise OFF' : l + ' dB', set: { 'noise.lvl': l } })),
     exp: () => rows([['Side lines', `${kHz(CFC() - 2000)} and ${kHz(CFC() + 2000)}, 0.5 V each`], ['Noise floor', 'flat up to ≈ 45 kHz, rising 6 dB per −6 dB of attenuation removed'], ['Note', 'the noise is random, so its spectrum is a carpet, not lines']]) },
   { t: 'Signal power — modulated and demodulated', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4, off: 0 }), 'cftx.carrier': false, 'noise.lvl': 'off', 'cftx.phi': 0 }, w: N3D, cas: { mode: 'fft', T: 20, dt: 2.5, fmin: 0, fmax: 25 },
     d: 'Noise OFF. Read A<sub>DSB</sub> of a side line at the channel output (UA1) and the demodulated amplitude after the receiver filter (UB1). Then repeat for SSB.',
     v: [{ l: 'DSB', w: N3D }, { l: 'SSB', w: N3S }],
     exp: () => { const ssb = S.wires.some(w => w.a === 'cftx.ch1_out' || w.b === 'cftx.ch1_out'); return ssb ? rows([['SSB at the channel', 'one line 0.5 V → P<sub>SSB</sub> = A²/2 = 0.125 W'], ['Demodulated', 'A = 0.5 V → P<sub>DeM</sub> = 0.125 W']]) : rows([['DSB at the channel', 'two lines 0.5 V → P<sub>DSB</sub> = 2·A²/2 = 0.25 W'], ['Demodulated', 'A = 1 V → P<sub>DeM</sub> = A²/2 = 0.5 W']]); } },
   { t: 'Noise power and SNR', set: { ...FGs({ wave: 'sine', f: 2000, vpp: 4, off: 0 }), 'cftx.carrier': false, 'noise.lvl': '0', 'cftx.phi': 0 }, w: N3N, cas: { mode: 'fft', T: 50, dt: 2.5, fmin: 0, fmax: 25 },
     d: 'Noise at 0 dB. Disconnect the modulated signal from the channel so only noise is transmitted. UA1 shows the noise at the channel output, UB1 the noise after the demodulator and its 3.4 kHz filter. Read the average noise level in the band and compute N = S·BW.',
     v: [{ l: 'DSB receiver', w: N3N }, { l: 'SSB receiver', w: N3NS }],
     exp: () => { const s2 = NOISE_RMS[P('noise.lvl')] ** 2, W = 3400, B = NOISE_BW, n1d = s2 * 2 * W / B, n1s = s2 * W / B, n2d = AC * AC * s2 * W / (2 * B), n2s = n2d / 2;
       return rows([['Noise PSD', `σ²/B = ${f2(s2 / B * 1e6, 3)} µW/Hz (σ = ${f2(NOISE_RMS[P('noise.lvl')], 3)} V, B ≈ 46 kHz)`], ['DSB', `N<sub>ch</sub> (2W band) = ${f2(n1d * 1000, 1)} mW · SNR₁ = ${f2(.25 / n1d, 1)} · N<sub>LPF</sub> = ${f2(n2d * 1000, 1)} mW · SNR₂ = ${f2(.5 / n2d, 1)} · γ = <b>2</b>`], ['SSB', `N<sub>ch</sub> (W band) = ${f2(n1s * 1000, 1)} mW · SNR₁ = ${f2(.125 / n1s, 1)} · N<sub>LPF</sub> = ${f2(n2s * 1000, 1)} mW · SNR₂ = ${f2(.125 / n2s, 1)} · γ = <b>1</b>`], ['Conclusion', 'coherent DSB gains 3 dB because the two side bands add coherently while the noise adds in power; SSB has no such gain but needs half the bandwidth — for the same transmitted power they give the same output SNR']]); },
     q: [['Compare DSB and SSB', 'Figure of merit γ = SNR₂/SNR₁: 2 for DSB, 1 for SSB. Referred to the same transmitted power and message bandwidth both reach the same output SNR; SSB uses half the bandwidth.'], ['Ideal vs practical', 'Practically the readings scatter because the noise is random and the filters are not ideal; averaging several spectra brings the numbers close to theory.']] },
  ],
  post: [],
 },
 {
  n: 4, id: 'exp-4', t: 'Frequency Modulation', kit: 'FM/PM Modulator + FM/PM Demodulator (PLL)', mods: ['psu', 'fg1', 'fmmod', 'fmdem', 'cassy'],
  th: `s(t) = A<sub>c</sub>cos(2πf<sub>c</sub>t + 2πk<sub>f</sub>∫m dτ), f<sub>i</sub>(t) = f<sub>c</sub> + k<sub>f</sub>m(t), Δf = k<sub>f</sub>A<sub>m</sub>, β = Δf/f<sub>m</sub>. Lines at f<sub>c</sub> ± n·f<sub>m</sub> with heights A<sub>c</sub>|J<sub>n</sub>(β)|; carrier nulls at β = 2.4048, 5.5201, 8.6537. Carson B ≈ 2(Δf + f<sub>m</sub>). Simulated k<sub>f</sub> = ${KF} Hz/V.`,
  steps: [
   { t: 'FM signal in the time domain', set: { ...FGs({ wave: 'sine', f: 1000, vpp: 20 }), 'fmmod.knob': 0 }, w: FMW, cas: { mode: 'time', T: 1, dt: 10 },
     d: 'Message sine 1 kHz, V<sub>ss</sub> = 20 V, carrier knob at its minimum. Show one message period.',
     exp: () => rows([['Carrier (knob)', kHz(fmFc(S.mods.fmmod))], ['Δf = k<sub>f</sub>A<sub>m</sub>', kHz(KF * Am())], ['f<sub>i</sub> swings between', `${kHz(fmFc(S.mods.fmmod) - KF * Am())} and ${kHz(fmFc(S.mods.fmmod) + KF * Am())}`]]),
     q: [['Does the frequency change with message amplitude?', 'Yes. The instantaneous frequency follows m(t): the cycles crowd together at the positive peak and spread out at the negative peak. The amplitude stays constant.']] },
   { t: 'Set the carrier to exactly 20 kHz', set: { ...FGs({ wave: 'dc', off: 0 }) }, check: { 'fmmod.knob': [0.5, 0.012] }, w: W('fg1.out fmmod.fm_in', 'fmmod.fm_out cassy.ua1', 'fg1.out cassy.ub1'), cas: { mode: 'fft', T: 20, dt: 2.5, fmin: 10, fmax: 30 },
     d: 'Make the message 0 V. Then s(t) = A<sub>c</sub>cos 2πf<sub>c</sub>t. In the FFT, turn the carrier knob until the line sits on 20 kHz. (Use the knob on the panel or the inspector slider.)',
     exp: () => rows([['Current carrier line', `<b>${kHz(fmFc(S.mods.fmmod))}</b>`], ['Target', '20.00 kHz (knob ≈ 50 %)']]) },
   { t: 'Modulator characteristic k<sub>f</sub> (DC message)', set: { ...FGs({ wave: 'dc', off: -10 }), 'fmmod.knob': 0.5 }, w: W('fg1.out fmmod.fm_in', 'fmmod.fm_out cassy.ua1', 'fg1.out cassy.ub1'), cas: { mode: 'fft', T: 20, dt: 2.5, fmin: 10, fmax: 30 },
     d: 'Modulate DC from −10 V to +10 V in steps of 2 V and read the carrier line each time.',
     v: [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10].map(v => ({ l: `${v} V`, set: FGs({ wave: 'dc', off: v }) })),
     exp: () => rows([['f = f<sub>c</sub> + k<sub>f</sub>·V', `${kHz(fmFc(S.mods.fmmod) + KF * P('fg1.off'))}`], ['Slope k<sub>f</sub>', `${KF} Hz/V (straight line through 20 kHz)`], ['Δf for 10 V', kHz(KF * 10)]]),
     q: [['What if the message is constant?', 'The carrier is simply shifted to a new fixed frequency f<sub>c</sub> + k<sub>f</sub>V — that is how k<sub>f</sub> is measured.']] },
   { t: 'FM spectrum — sine message', set: { ...FGs({ wave: 'sine', f: 3000, vpp: 20, off: 0 }), 'fmmod.knob': 0.5 }, w: W('fg1.out fmmod.fm_in', 'fmmod.fm_out cassy.ua1', 'fg1.out cassy.ub1'), cas: { mode: 'fft', T: 50, dt: 2.5, fmin: 0, fmax: 35 },
     d: 'V<sub>ss</sub> = 20 V at 3000 Hz, then at 200 Hz.', v: [{ l: 'f<sub>m</sub> = 3000 Hz', set: FGs({ f: 3000 }) }, { l: 'f<sub>m</sub> = 200 Hz', set: FGs({ f: 200 }), cas: { mode: 'fft', T: 100, dt: 2.5, fmin: 15, fmax: 25 } }],
     exp: () => { const b = KF * Am() / P('fg1.f'); return rows([['β = Δf/f<sub>m</sub>', f2(b, 3)], ['Line spacing', kHz(P('fg1.f'))], ['Line heights', bess(b)], ['Carson bandwidth', kHz(2 * (KF * Am() + P('fg1.f')))]]); },
     q: [['Compare the two spectra', 'At 3 kHz β is small (0.67): a carrier plus one or two pairs of lines spaced 3 kHz. At 200 Hz β = 10: many closely spaced lines filling about ±2 kHz around f<sub>c</sub>. Total width stays near 2Δf for large β.']] },
   { t: 'FM spectrum — square message', set: { ...FGs({ wave: 'square', f: 200, vpp: 20, duty: 50, off: 0 }), 'fmmod.knob': 0.5 }, w: W('fg1.out fmmod.fm_in', 'fmmod.fm_out cassy.ua1', 'fg1.out cassy.ub1'), cas: { mode: 'fft', T: 100, dt: 2.5, fmin: 15, fmax: 25 },
     d: 'Square message 200 Hz, 20 V<sub>ss</sub>, 50 % duty.',
     exp: () => rows([['Spectrum', `two clusters at ${kHz(FC - KF * Am())} and ${kHz(FC + KF * Am())} (the two frequencies the carrier jumps between), lines spaced 200 Hz — it looks like FSK`]]) },
   { t: 'Carrier zeros — vary amplitude (f<sub>m</sub> = 100 Hz)', set: { ...FGs({ wave: 'sine', f: 100, vpp: 0, off: 0 }), 'fmmod.knob': 0.5 }, w: W('fg1.out fmmod.fm_in', 'fmmod.fm_out cassy.ua1', 'fg1.out cassy.ub1'), cas: { mode: 'fft', T: 200, dt: 5, fmin: 18, fmax: 22 },
     d: 'Slowly increase the amplitude and watch the carrier line at 20 kHz vanish.',
     v: [2.4048, 5.5201, 8.6537].map(b => ({ l: `β = ${b}`, set: FGs({ vpp: +(2 * b * 100 / KF).toFixed(2) }) })),
     exp: () => rows([['Theory A = β·f<sub>m</sub>/k<sub>f</sub>', [2.4048, 5.5201, 8.6537].map(b => `${f2(b * 100 / KF, 3)} V`).join(', ') + ' (amplitude)'], ['Current β', f2(KF * Am() / P('fg1.f'), 3) + `, carrier line J₀ = ${f2(AC * Math.abs(besselJ(0, KF * Am() / P('fg1.f'))), 3)} V`]]) },
   { t: 'Carrier zeros — vary frequency (A<sub>m</sub> = 10 V)', set: { ...FGs({ wave: 'sine', f: 1000, vpp: 20, off: 0 }), 'fmmod.knob': 0.5 }, w: W('fg1.out fmmod.fm_in', 'fmmod.fm_out cassy.ua1', 'fg1.out cassy.ub1'), cas: { mode: 'fft', T: 200, dt: 5, fmin: 16, fmax: 24 },
     d: 'Start at 1 kHz and slowly reduce f<sub>m</sub>.',
     v: [2.4048, 5.5201, 8.6537].map(b => ({ l: `β = ${b}`, set: FGs({ f: Math.round(KF * 10 / b) }) })),
     exp: () => rows([['Theory f<sub>m</sub> = k<sub>f</sub>A/β', [2.4048, 5.5201, 8.6537].map(b => kHz(KF * 10 / b)).join(', ')], ['Current β', f2(KF * Am() / P('fg1.f'), 3)]]) },
   { t: 'PLL demodulation', set: { ...FGs({ wave: 'sine', f: 500, vpp: 10, off: 0 }), 'fmmod.knob': 0.5, 'fmdem.tau': 't2' }, w: FMDW, cas: { mode: 'time', T: 5, dt: 10 },
     d: 'Message 500 Hz, 10 V<sub>ss</sub>, loop filter τ2.', exp: () => loopExp(),
     q: [['Does the PLL demodulator work for FM?', 'Yes. The VCO control voltage follows the instantaneous frequency, so it reproduces m(t) (slightly delayed by the loop filter).']] },
   { t: 'Loop filters τ1/τ2 — without pre-emphasis', set: { ...FGs({ wave: 'sine', f: 500, vpp: 4, off: 0 }), 'fmmod.knob': 0.5 }, w: FMDW, cas: { mode: 'fft', T: 20, dt: 5, fmin: 0, fmax: 6 },
     d: 'Read A<sub>d</sub> from the spectrum for each loop filter and fill the table for 500 … 4000 Hz.', v: [500, 1000, 1500, 2000, 3000, 4000].flatMap(f => [['t1', 'τ1'], ['t2', 'τ2']].map(([k, l]) => ({ l: `${f} Hz ${l}`, set: { ...FGs({ f }), 'fmdem.tau': k } }))),
     exp: () => loopExp() },
   { t: 'Loop filters τ1/τ2 — with pre-emphasis', set: { ...FGs({ wave: 'sine', f: 500, vpp: 4, off: 0 }), 'fmmod.knob': 0.5 }, w: W('fg1.out fmmod.pre_in', 'fmmod.fm_out fmdem.dem_in', 'fg1.out cassy.ua1', 'fmdem.dem_out cassy.ub1'), cas: { mode: 'fft', T: 20, dt: 5, fmin: 0, fmax: 6 },
     d: 'Feed the message through the PREEMPHASIS input instead.', v: [500, 1000, 1500, 2000, 3000, 4000].flatMap(f => [['t1', 'τ1'], ['t2', 'τ2']].map(([k, l]) => ({ l: `${f} Hz ${l}`, set: { ...FGs({ f }), 'fmdem.tau': k } }))),
     exp: () => loopExp(true),
     q: [['Different characteristics of the loop filters?', 'τ1 is narrow with a resonant peak (high gain, small bandwidth); τ2 is wider and flatter, so it follows faster messages.'], ['Effect of pre-emphasis?', 'It boosts high message frequencies before modulation, which lifts the demodulated amplitude at high f<sub>m</sub> and compensates the loop roll-off (and in practice, the FM noise that rises with frequency). A matching de-emphasis restores flat response.']] },
  ],
  post: [['Q2: f<sub>c</sub> = 75 kHz, k<sub>f</sub> = 120 Hz/V, γ = 6 kHz between outer lines', 'Read f<sub>m</sub> from the line spacing; β from the number of significant lines (γ = 2(β+1)f<sub>m</sub>); then A<sub>m</sub> = βf<sub>m</sub>/k<sub>f</sub> and s(t) = cos(2π75k t + β sin 2πf<sub>m</sub>t).'], ['Q3: de-emphasis', 'Used at the receiver after pre-emphasis: a low-pass shelf that attenuates the high frequencies by the same amount, restoring the message and cutting high-frequency noise.']],
 },
 {
  n: 5, id: 'exp-5', t: 'Phase Modulation', kit: 'FM/PM Modulator + FM/PM Demodulator (PLL)', mods: ['psu', 'fg1', 'fmmod', 'fmdem', 'cassy'],
  th: `s(t) = A<sub>c</sub>cos(2πf<sub>c</sub>t + k<sub>p</sub>m(t)), β = k<sub>p</sub>A<sub>m</sub> (independent of f<sub>m</sub>). Phase from time shift: Δθ = Δt·f·360°. A frequency detector (PLL) on a PM signal outputs the derivative k<sub>p</sub>m′(t)/2π. Simulated k<sub>p</sub> = 100°/V.`,
  steps: [
   { t: 'PM signal in the time domain', set: { ...FGs({ wave: 'sine', f: 1000, vpp: 2, off: 0 }), 'fmmod.knob': 0.5 }, w: W('fg1.out fmmod.pm_in', 'fg1.out cassy.ua1', 'fmmod.pm_out cassy.ub1'), cas: { mode: 'time', T: 1, dt: 10 },
     d: 'Message 1 kHz, 2 V<sub>ss</sub>, carrier ≈ 20 kHz (PM_TDscope).', exp: () => rows([['Peak phase deviation', `${f2(100 * Am())}° = ${f2(KP * Am(), 3)} rad`], ['Equivalent peak Δf', `k<sub>p</sub>A<sub>m</sub>f<sub>m</sub> = ${kHz(KP * Am() * P('fg1.f'))}`]]),
     q: [['Does the phase change with message amplitude?', 'Yes, θ(t) = k<sub>p</sub>m(t). The zero crossings shift most where m(t) changes fastest, so the frequency is highest at the zero crossings of m(t) (not at its peaks, as in FM).']] },
   { t: 'Modulator characteristic k<sub>p</sub>', set: { ...FGs({ wave: 'dc', off: -1 }), 'fmmod.knob': 0.5 }, w: W('fg1.out fmmod.pm_in', 'fmmod.fm_out cassy.ua1', 'fmmod.pm_out cassy.ub1'), cas: { mode: 'time', T: 0.1, dt: 2.5 },
     d: 'DC message from −1 V to +1 V in 0.2 V steps; read the time shift Δt between the FM output (pure carrier) and the PM output.',
     v: [-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1].map(v => ({ l: `${v} V`, set: FGs({ wave: 'dc', off: v }) })),
     exp: () => { const th = 100 * P('fg1.off'), f = fmFc(S.mods.fmmod); return rows([['Δθ', f2(th, 1) + '°'], ['Δt = Δθ/(360°·f)', `<b>${f2(th / 360 / f * 1e6, 2)} µs</b> (PM output ${th >= 0 ? 'leads' : 'lags'})`], ['k<sub>p</sub>', '100 °/V = 1.745 rad/V']]); } },
   { t: 'PM spectrum', set: { ...FGs({ wave: 'sine', f: 3000, vpp: 2, off: 0 }), 'fmmod.knob': 0.5 }, w: W('fg1.out fmmod.pm_in', 'fmmod.pm_out cassy.ua1', 'fmmod.fm_out cassy.ub1'), cas: { mode: 'fft', T: 50, dt: 2.5, fmin: 5, fmax: 35 },
     d: 'V<sub>ss</sub> = 2 V at 3000 Hz, then 200 Hz.', v: [{ l: '3000 Hz', set: FGs({ f: 3000 }) }, { l: '200 Hz', set: FGs({ f: 200 }), cas: { mode: 'fft', T: 100, dt: 2.5, fmin: 18, fmax: 22 } }],
     exp: () => { const b = KP * Am(); return rows([['β = k<sub>p</sub>A<sub>m</sub>', f2(b, 3) + ' rad (same for both frequencies)'], ['Lines', bess(b)], ['Bandwidth', `≈ 2(β+1)f<sub>m</sub> = ${kHz(2 * (b + 1) * P('fg1.f'))}`]]); },
     q: [['How does PM differ from FM?', 'In PM, β does not depend on f<sub>m</sub>: the line pattern is the same, only spaced by f<sub>m</sub>, so bandwidth grows with f<sub>m</sub>. In FM, β = Δf/f<sub>m</sub> shrinks at high f<sub>m</sub> and bandwidth stays near 2Δf.']] },
   { t: 'PLL demodulation of PM', set: { ...FGs({ wave: 'sine', f: 500, vpp: 2, off: 0 }), 'fmmod.knob': 0.5, 'fmdem.tau': 't2' }, w: W('fg1.out fmmod.pm_in', 'fmmod.pm_out fmdem.dem_in', 'fg1.out cassy.ua1', 'fmdem.dem_out cassy.ub1'), cas: { mode: 'time', T: 5, dt: 10 },
     d: 'Message 500 Hz, 2 V<sub>ss</sub>, loop filter τ2.', exp: () => loopExp(false, true),
     q: [['Does the PLL work for PM?', 'It outputs the derivative of m(t): a sine shifted by 90° whose amplitude grows with f<sub>m</sub>. An integrator after the PLL would give m(t).']] },
   { t: 'Loop filters τ1/τ2 for PM', set: { ...FGs({ wave: 'sine', f: 500, vpp: 2, off: 0 }), 'fmmod.knob': 0.5 }, w: W('fg1.out fmmod.pm_in', 'fmmod.pm_out fmdem.dem_in', 'fg1.out cassy.ua1', 'fmdem.dem_out cassy.ub1'), cas: { mode: 'fft', T: 20, dt: 5, fmin: 0, fmax: 6 },
     d: 'Fill A<sub>d</sub> for 500 … 4000 Hz with each loop filter.', v: [500, 1000, 1500, 2000, 3000, 4000].flatMap(f => [['t1', 'τ1'], ['t2', 'τ2']].map(([k, l]) => ({ l: `${f} Hz ${l}`, set: { ...FGs({ f }), 'fmdem.tau': k } }))),
     exp: () => loopExp(false, true) },
  ],
  post: [['Table: 0.3 V → 6 µs, f = 15 kHz, A<sub>c</sub> = 2 V', 'Δθ = 6 µs × 15 kHz × 360° = 32.4° per 0.3 V → k<sub>p</sub> = 108 °/V = 1.885 rad/V. f<sub>c</sub> = 15 kHz. For m(t) = 4cos 1000πt: β = 7.54 rad, s(t) = 2cos(2π·15k·t + 7.54 cos 1000πt).']],
 },
 {
  n: 6, id: 'exp-6', t: 'Pulse Amplitude Modulation (Sampling)', kit: 'PAM Modulator + PAM Demodulator', mods: ['psu', 'fg2', 'fg1', 'pammod', 'pamdem', 'cassy'],
  th: `Pulse train of duty d: lines at k·f<sub>p</sub> under a sinc envelope with zeros at n/τ. Natural sampling multiplies m(t) by the pulses; flat-top holds the sample. Spectrum: copies of M(f) around k·f<sub>p</sub>. Nyquist: f<sub>p</sub> ≥ 2f<sub>m</sub>, otherwise aliases at |k·f<sub>p</sub> − f<sub>m</sub>|. Demodulator output ≈ d × gain × m(t).`,
  steps: [
   { t: 'Pulse train — time & spectrum', set: FGs({ wave: 'pulse', f: 1000, vpp: 10, duty: 10, off: 0 }), w: W('fg1.out cassy.ua1'), cas: { mode: 'time', T: 5, dt: 2.5 },
     d: 'Pulse train 1 kHz, 10 V, 10 % duty. View 5 cycles, then the FFT; repeat for 20, 30, 40, 50, 90 %.',
     v: [{ l: 'Time', cas: { mode: 'time', T: 5, dt: 2.5 } }, { l: 'FFT', cas: { mode: 'fft', T: 50, dt: 5, fmin: 0, fmax: 25 } }, ...[10, 20, 30, 40, 50, 90].map(d => ({ l: `${d} %`, set: FGs({ duty: d }), cas: { mode: 'fft', T: 50, dt: 5, fmin: 0, fmax: 25 } }))],
     exp: () => { const d = P('fg1.duty') / 100, f = P('fg1.f'); return rows([['τ', f2(d * 1e3 / f * 1000, 0) + ' µs'], ['First envelope zero 1/τ', `<b>${kHz(f / d)}</b>`], ['Lines', `every ${kHz(f)}, height 2Ad·|sinc(kd)|; DC = ${f2(P('fg1.vpp') * d)} V`], ['Table', [20, 30, 40, 50, 90].map(x => `${x}%: ${kHz(f / (x / 100))}`).join(' · ')]]); },
     q: [['Why do pulse trains need large bandwidth?', 'Narrow pulses have fast edges; their spectrum extends to about 1/τ, which is many times the pulse rate.'], ['Structure of the spectrum?', 'Discrete lines at multiples of f<sub>p</sub>, weighted by a sinc envelope whose zeros are at multiples of 1/τ.']] },
   { t: 'Adjust the sampling clock to 5 kHz', set: { 'pammod.dk': 1 }, check: { 'pammod.fp': [0.375, 0.02] }, w: W('pammod.clk_a cassy.ua1', 'pammod.clk_b cassy.ub1'), cas: { mode: 'fft', T: 20, dt: 2.5, fmin: 0, fmax: 40 },
     d: 'Start with f<sub>p</sub> and duty at max; probe the clock G and slowly reduce f<sub>p</sub> until the fundamental is at 5 kHz (3f<sub>0</sub> at 15 kHz).',
     exp: () => rows([['Current f<sub>p</sub>', `<b>${kHz(pamFp(S.mods.pammod))}</b>`], ['Duty τ/T<sub>p</sub>', f2(100 * pamDuty(S.mods.pammod), 0) + ' %'], ['Target', '5 kHz (knob ≈ 37.5 %)']]) },
   { t: 'Channel filter CH1 gain at 500 Hz', set: FGs({ wave: 'sine', f: 500, vpp: 10, off: 0 }), w: W('fg1.out pammod.busb', 'pammod.busa pammod.ch1_in', 'fg1.out cassy.ua1', 'pammod.ch1_f cassy.ub1'), cas: { mode: 'time', T: 10, dt: 5 },
     d: 'Compare the filter input and output.', exp: () => { const h = butterH(P('fg1.f'), 3400, 4); return rows([['Gain', `${f2(h.mag, 3)} (≈ 0 dB)`], ['Phase', f2(h.ph * 180 / Math.PI, 1) + '°']]); } },
   { t: 'PAM1 (natural sampling)', set: { ...FGs({ wave: 'sine', f: 500, vpp: 10, off: 0 }), 'pammod.fp': 0.375, 'pammod.dk': 1 }, w: PAMW, cas: { mode: 'time', T: 10, dt: 2.5 },
     d: 'Input chain as in the manual: FG OUT → input bus (jumper), bus → CH1 input (jumper), CH1 filter → sampler (jumper). Display PAM1. Then minimise the duty cycle. Then view the spectrum (UA1 on the clock) for f<sub>m</sub> = 1 and 2 kHz and duty 10 % / 30 %.',
     v: [{ l: 'Duty max', set: { 'pammod.dk': 1 } }, { l: 'Duty min', set: { 'pammod.dk': 0 } }, { l: 'FFT', cas: { mode: 'fft', T: 50, dt: 2.5, fmin: 0, fmax: 30 }, w: W(...PAMIN, 'pammod.clk_a cassy.ua1', 'pammod.pam1 cassy.ub1') }, { l: 'f<sub>m</sub> 1 kHz', set: FGs({ f: 1000 }) }, { l: 'f<sub>m</sub> 2 kHz', set: FGs({ f: 2000 }) }, { l: 'duty 10 %', set: { ...FGs({ f: 500 }), 'pammod.dk': 0.111 } }, { l: 'duty 30 %', set: { ...FGs({ f: 500 }), 'pammod.dk': 0.556 } }],
     exp: () => { const fp = pamFp(S.mods.pammod), d = pamDuty(S.mods.pammod), f = P('fg1.f'); return rows([['Sampling', `f<sub>p</sub> = ${kHz(fp)}, d = ${f2(100 * d, 0)} %`], ['Spectrum', `m at ${kHz(f)} (height d·A<sub>m</sub> = ${f2(d * Am())} V), then ${kHz(fp)} ± ${kHz(f)}, ${kHz(2 * fp)} ± ${kHz(f)} … under sinc envelope (zero at ${kHz(fp / d)})`]]); },
     q: [['Effect of duty cycle in time?', 'Narrower pulses carry less energy: the PAM pulses become thin slices, the average (baseband) amplitude drops by d.'], ['Effect of f<sub>m</sub> in frequency?', 'The side lines around each k·f<sub>p</sub> move outward as f<sub>m</sub> rises.'], ['Effect of duty in frequency?', 'Smaller duty → wider sinc envelope (more harmonics, flatter), but lower amplitudes.']] },
   { t: 'PAM2 (flat-top sampling)', set: { ...FGs({ wave: 'sine', f: 500, vpp: 10, off: 0 }), 'pammod.fp': 0.375, 'pammod.dk': 1 }, w: W(...PAMIN, 'pammod.ch1_f cassy.ua1', 'pammod.pam2 cassy.ub1'), cas: { mode: 'time', T: 10, dt: 2.5 },
     d: 'Same as PAM1 but probe PAM2: the top of each pulse is flat (sample & hold).', v: [{ l: 'Duty max', set: { 'pammod.dk': 1 } }, { l: 'Duty min', set: { 'pammod.dk': 0 } }, { l: 'FFT', cas: { mode: 'fft', T: 50, dt: 2.5, fmin: 0, fmax: 30 } }],
     exp: () => rows([['Difference', 'flat tops → aperture effect: spectrum multiplied by sinc(fτ), a slight high-frequency droop']]) },
   { t: 'PAM demodulation', set: { ...FGs({ wave: 'sine', f: 500, vpp: 10, off: 0 }), 'pammod.fp': 1, 'pammod.dk': 1, 'pamdem.dt': 0 }, w: PAMDW, cas: { mode: 'time', T: 10, dt: 2.5 },
     d: 'Clock at maximum, demodulate with the CH1 filter. Change the duty to 10 % and 30 %.', v: [{ l: 'duty 50 %', set: { 'pammod.dk': 1 } }, { l: 'duty 30 %', set: { 'pammod.dk': 0.556 } }, { l: 'duty 10 %', set: { 'pammod.dk': 0.111 } }],
     exp: () => { const d = pamDuty(S.mods.pammod); return rows([['Output amplitude', `≈ 2·d·A<sub>m</sub> = <b>${f2(2 * d * Am())} V</b> (filter gain 2) → V<sub>ss</sub> ≈ ${f2(4 * d * Am())} V`], ['Why V<sub>ss</sub> reads a bit higher', `the image at f<sub>p</sub> − f<sub>m</sub> = ${kHz(pamFp(S.mods.pammod) - P('fg1.f'))} is only partly removed by the 3.4 kHz filter and adds a small ripple; the FFT line at ${kHz(P('fg1.f'))} gives the clean 2·d·A<sub>m</sub>`], ['For exact recovery', `filter gain = 1/d = ${f2(1 / d, 2)}`]]); } },
   { t: 'Aliasing (f<sub>p</sub> = 5 kHz, f<sub>m</sub> = 3 kHz)', set: { ...FGs({ wave: 'sine', f: 3000, vpp: 5, off: 0 }), 'pammod.fp': 0.375, 'pammod.dk': 1, 'pamdem.dt': 0 }, w: PAMDW, cas: { mode: 'time', T: 5, dt: 2.5 },
     d: 'Sampling below Nyquist. Look at PAM1, the demodulated output, and both spectra.', v: [{ l: 'Output (time)' }, { l: 'PAM1', w: PAMW }, { l: 'Output FFT', cas: { mode: 'fft', T: 50, dt: 2.5, fmin: 0, fmax: 10 } }],
     exp: () => { const fp = pamFp(S.mods.pammod), f = P('fg1.f'); return rows([['Nyquist rate', kHz(2 * f) + ' > f<sub>p</sub> = ' + kHz(fp)], ['Alias', `f<sub>p</sub> − f<sub>m</sub> = <b>${kHz(Math.abs(fp - f))}</b> falls inside the 3.4 kHz filter`], ['Result', 'output is 3 kHz + 2 kHz mixture → beating, message cannot be recovered']]); } },
   { t: 'TDM — two channels & cross-talk', set: { ...FGs({ wave: 'tri', duty: 50, f: 200, vpp: 5, off: 0 }), 'fg2.wave': 'sine', 'fg2.f': 300, 'fg2.vpp': 10, 'fg2.off': 0, 'pammod.fp': 1, 'pammod.dk': 1, 'pamdem.dt': 0 },
     w: W(...TDMB, 'pamdem.f1_out cassy.ua1', 'pamdem.f2_out cassy.ub1'), cas: { mode: 'time', T: 20, dt: 5 },
     d: 'Triangle 200 Hz on CH1, sine 300 Hz on CH2, both share PAM1. Recover both. Then turn Δt to create cross-talk.', v: [{ l: 'Line (PAM1)', w: W(...TDMB, 'pammod.ch1_f cassy.ua1', 'pammod.pam1 cassy.ub1'), cas: { mode: 'time', T: 2, dt: 2.5 } }, ...[0, 0.25, 0.5, 0.75, 1].map(v => ({ l: `Δt ${v * 100} %`, set: { 'pamdem.dt': v }, w: W(...TDMB, 'pamdem.f1_out cassy.ua1', 'pamdem.f2_out cassy.ub1'), cas: { mode: 'time', T: 20, dt: 5 } })), { l: 'Triangle 10 V', set: FGs({ vpp: 10 }), w: W(...TDMB, 'pamdem.f1_out cassy.ua1', 'pamdem.f2_out cassy.ub1'), cas: { mode: 'time', T: 20, dt: 5 } }],
     exp: () => { const dt = P('pamdem.dt'); return rows([['Δt', `${f2(dt * 50, 0)} % of T<sub>p</sub>`], ['Cross-talk', dt < 0.05 ? 'none — each output shows only its own message' : `about ${f2(dt * 100, 0)} % of each slot is taken from the other channel`]]); },
     q: [['What is cross-talk?', 'When the demultiplexer is not synchronised, part of the other user’s pulses fall in the gate, so m₁ leaks into the m₂ output and vice versa.']] },
  ],
  post: [['TDM: m₁ = 20 tri(2000πt), m₂ = 10 tri(1000πt), d = 50 %', 'Each sampler/filter path keeps d = 0.5 of the energy, so the reconstruction filter gain must be 1/d = 2. f<sub>p</sub> must exceed twice the highest message frequency (here ≥ 2 kHz for the 1 kHz component, practically higher because triangles have harmonics).']],
 },
 {
  n: 7, id: 'exp-7', t: 'PCM — Quantizers & Encoders', kit: 'PCM Modulator + PCM Demodulator', mods: ['psu', 'pcmmod', 'pcmdem', 'cassy'],
  th: `8-bit quantizer over ±10 V: sign bit + 7 magnitude bits (folded / sign-magnitude binary), step Δ = 10/128 = 78 mV. Non-linear: compressor y = sgn·10·ln(1+μ|x|/10)/ln(1+μ) (μ = 255 in this simulator) and the matching expander. Deactivating LSBs coarsens the staircase: 5 bits → Δ = 0.625 V.`,
  steps: [
   { t: 'Linear quantizer characteristic', set: { 'pcmmod.sweep': true, 'pcmmod.nl': 'lin', 'pcmdem.nl': 'lin', 'pcmmod.mask': 127 }, w: PCMW, cas: { mode: 'xy', T: 50, dt: 2.5 },
     d: 'Jumper the PCM modulator’s own −10…+10 V DC source into its PAM input, jumper PCM OUT into the demodulator, UA1 on the PAM input, UB1 on the demodulator PAM output. The potentiometer is swept from −10 V to +10 V during the measurement (Quant.labx); CASSY plots UB1 against UA1 (XY).',
     exp: () => rows([['Shape', 'uniform staircase on a straight line through the origin'], ['Step', `${f2(10 / 128 * 1000, 1)} mV`]]) },
   { t: 'Non-linear quantizer', set: { 'pcmmod.sweep': true, 'pcmmod.nl': 'nl', 'pcmdem.nl': 'nl', 'pcmmod.mask': 127 }, w: PCMW, cas: { mode: 'xy', T: 50, dt: 2.5 },
     d: 'Both panels non-linear.', exp: () => rows([['Shape', 'still a straight line overall, but steps are tiny near 0 V and large near ±10 V']]) },
   { t: 'Compressor & expander', set: { 'pcmmod.sweep': true, 'pcmmod.nl': 'nl', 'pcmdem.nl': 'lin', 'pcmmod.mask': 127 }, w: PCMW, cas: { mode: 'xy', T: 50, dt: 2.5 },
     d: 'Compressor: modulator non-linear, demodulator linear. Expander: the opposite.', v: [{ l: 'Compressor', set: { 'pcmmod.nl': 'nl', 'pcmdem.nl': 'lin' } }, { l: 'Expander', set: { 'pcmmod.nl': 'lin', 'pcmdem.nl': 'nl' } }],
     exp: () => rows([['Compressor', 'log-shaped curve, steep near zero (small signals amplified)'], ['Expander', 'the inverse (exponential) curve'], ['Together', 'compressor × expander = straight line']]) },
   { t: 'Resolution: 8 → 5 bits', set: { 'pcmmod.sweep': true, 'pcmmod.nl': 'lin', 'pcmdem.nl': 'lin', 'pcmmod.mask': 120 }, w: PCMW, cas: { mode: 'xy', T: 50, dt: 2.5 },
     d: 'On the PCM modulator press SELECT to move the orange cursor to a bit and ON/OFF to switch it off: switch off the three least significant bits (or use the bit buttons in the inspector). Repeat for each quantizer combination.', v: [['lin', 'lin', 'Linear – linear'], ['nl', 'nl', 'Non-linear – non-linear'], ['lin', 'nl', 'Linear mod. – non-linear demod.'], ['nl', 'lin', 'Non-linear mod. – linear demod.']].map(([a, b, l]) => ({ l, set: { 'pcmmod.nl': a, 'pcmdem.nl': b } })).concat([{ l: 'All 8 bits back on', set: { 'pcmmod.mask': 127 } }]),
     exp: () => { const mk = P('pcmmod.mask'), nb = 1 + [...Array(7).keys()].filter(b => (mk >> b) & 1).length, tz = (() => { let z = 0; while (z < 7 && !((mk >> z) & 1)) z++; return z; })(); return rows([['Active bits', `${nb} of 8 (sign + ${nb - 1} magnitude bits)`], ['Levels', `${2 ** nb}`], ['Step', `${f2(10 / 128 * 2 ** tz * 1000, 0)} mV${tz ? ` (8-bit step × 2<sup>${tz}</sup>)` : ''}`], ['Effect', 'fewer, larger steps → more quantization error; the staircase is coarser everywhere (linear) or mostly near ±10 V (non-linear)']]); } },
   { t: 'Encoding table (bit patterns)', set: { 'pcmmod.sweep': false, 'pcmmod.dc': -9, 'pcmmod.nl': 'lin', 'pcmdem.nl': 'lin', 'pcmmod.mask': 127 }, w: PCMW, cas: { mode: 'meter', T: 5, dt: 2.5 },
     d: 'Linear quantization, all 8 bits. CASSY in Meter view (the instantaneous display of Code.labx): turn the DC potentiometer to each value and read UA1, UB1 and the bit pattern of the green LEDs.', v: [-9, -7, -5, -3, -1, 0, 1, 3, 5, 7, 9].map(v => ({ l: `${v} V`, set: { 'pcmmod.dc': v } })),
     exp: () => { const v = P('pcmmod.dc'), st = 10 / 128, q = Math.min(127, Math.floor(Math.abs(v) / st)) & P('pcmmod.mask'), c = (v >= 0 ? 128 : 0) | q; return rows([['Code', `<code>${c.toString(2).padStart(8, '0')}</code>`], ['Output', `${f2((v >= 0 ? 1 : -1) * (q + .5) * st, 3)} V`], ['Encoding', 'sign-magnitude (folded binary): first bit = polarity (1 = positive), the other 7 bits = |x|/Δ']]); } },
  ],
  post: [['Fill the blanks', '46 levels → 6 bits; more bits → increases resolution; compressor × expander → linear (constant); reduce quantization error → increase number of bits; to see the expander the compressor is set linear; 35 levels need 6 bits (5 bits give only 32) → false.']],
 },
 {
  n: 8, id: 'exp-8', t: 'PCM Part 2 — TDM, Quantization Noise, DPCM', kit: 'PAM Modulator + PCM Modulator + PCM Demodulator + PAM Demodulator', mods: ['psu', 'fg2', 'fg1', 'pammod', 'pcmmod', 'pcmdem', 'pamdem', 'cassy'],
  steps: [
   { t: 'PCM transmission with TDM — CH1', set: { ...FGs({ wave: 'sine', f: 300, vpp: 10, off: 0 }), 'fg2.wave': 'tri', 'fg2.duty': 50, 'fg2.f': 200, 'fg2.vpp': 5, 'fg2.off': 0, 'pammod.dk': 1, 'pammod.fp': 1, 'pamdem.dt': 0, 'pcmmod.nl': 'lin', 'pcmdem.nl': 'lin', 'pcmmod.mask': 127, 'pcmmod.sweep': false },
     w: W(...P8, 'pammod.ch1_in cassy.ua1', 'pamdem.f1_out cassy.ub1'), cas: { mode: 'time', T: 20, dt: 5 },
     d: 'Two messages are sampled by the PAM modulator (duty max; sampling frequency at max here — at the simulator’s minimum of 2 kHz the first spectral copy at 2 kHz − 300 Hz falls inside the 3.4 kHz output filter and adds a 1.7 kHz ripple, try it with the fp knob), every pulse is quantized and coded by the PCM modulator, sent as bits, decoded, and split again by the PAM demodulator (Δt at minimum). Jumpers: PAM → PCM, CLOCK → PCM CLOCK, PCM → PCM, PAM → PAM demodulator, CLOCK → CLOCK.',
     v: [{ l: 'CH1 (sine 300 Hz)', w: W(...P8, 'pammod.ch1_in cassy.ua1', 'pamdem.f1_out cassy.ub1') }, { l: 'CH2 (triangle 200 Hz)', w: W(...P8, 'pammod.ch2_in cassy.ua1', 'pamdem.f2_out cassy.ub1') }, { l: 'The digital line (bits)', w: W(...P8, 'pammod.pam cassy.ua1', 'pcmmod.pcm_out cassy.ub1'), cas: { mode: 'time', T: 1, dt: 2.5 } }, { l: 'PCM demodulator output', w: W(...P8, 'pammod.pam cassy.ua1', 'pcmdem.pam_out cassy.ub1'), cas: { mode: 'time', T: 2, dt: 2.5 } }],
     exp: () => { const fp = pamFp(S.mods.pammod); return rows([['Sampling', `${kHz(fp)} per channel → ${kHz(2 * fp)} PCM words per second, 8 bits each = ${f2(16 * fp / 1000, 0)} kbit/s`], ['Output', 'both messages come back, delayed a little and slightly stepped (quantized and held)'], ['Why it works', 'quantization + binary coding only adds ±Δ/2 = ±39 mV of error; the bits are regenerated perfectly']]); },
     q: [['Does digital transmission still recover both messages over TDM?', 'Yes. The PCM words of CH1 and CH2 alternate on the line; the decoder rebuilds the PAM samples and the PAM demodulator separates them with the clock. The only new error is quantization noise.']] },
   { t: 'Quantization noise — triangle (linear)', set: { ...FGs({ wave: 'tri', duty: 50, f: 30, vpp: 12, off: 0 }), 'pammod.dk': 1, 'pammod.fp': 1, 'pcmmod.nl': 'lin', 'pcmdem.nl': 'lin', 'pcmmod.mask': 127, 'pcmmod.sweep': false },
     w: W(...P8Q, 'pammod.ch2_in cassy.ua1', 'pcmdem.pam_out cassy.ub1'), cas: { mode: 'time', T: 50, dt: 5, diff: true },
     d: 'One generator feeds both PAM channels (through the input bus) so the PCM output has no gaps. UA1 on the PAM input, UB1 on the PCM demodulator output. The third trace is UA1 − UB1 (as in QNoise.labx): the quantization noise.',
     v: [{ l: '8 bits', set: { 'pcmmod.mask': 127 } }, { l: '5 bits', set: { 'pcmmod.mask': 120 } }, { l: '5 bits · 300 Hz', set: { 'pcmmod.mask': 120, ...FGs({ f: 300 }) }, cas: { mode: 'time', T: 10, dt: 2.5, diff: true } }, { l: 'One input removed (gaps)', set: { 'pcmmod.mask': 127, ...FGs({ f: 30 }) }, w: W(...P8Q.filter(x => !x.includes('busc')), 'pammod.ch2_in cassy.ua1', 'pcmdem.pam_out cassy.ub1'), cas: { mode: 'time', T: 5, dt: 2.5, diff: true } }],
     exp: qnExp },
   { t: 'Quantization noise — sine (non-linear)', set: { ...FGs({ wave: 'sine', f: 30, vpp: 12, off: 0 }), 'pammod.dk': 1, 'pammod.fp': 1, 'pcmmod.nl': 'nl', 'pcmdem.nl': 'nl', 'pcmmod.mask': 127, 'pcmmod.sweep': false },
     w: W(...P8Q, 'pammod.ch2_in cassy.ua1', 'pcmdem.pam_out cassy.ub1'), cas: { mode: 'time', T: 50, dt: 5, diff: true },
     d: 'Same, with a sine and non-linear (companding) quantization on both panels.',
     v: [{ l: '8 bits', set: { 'pcmmod.mask': 127 } }, { l: '5 bits', set: { 'pcmmod.mask': 120 } }, { l: '5 bits · 300 Hz', set: { 'pcmmod.mask': 120, ...FGs({ f: 300 }) }, cas: { mode: 'time', T: 10, dt: 2.5, diff: true } }],
     exp: qnExp },
   { t: 'DPCM — predictor and difference coding', set: { ...FGs({ wave: 'sine', f: 100, vpp: 12, off: 0 }), 'pammod.dk': 1, 'pammod.fp': 1, 'pcmmod.nl': 'dpcm', 'pcmdem.nl': 'dpcm', 'pcmmod.mask': 127, 'pcmmod.sweep': false },
     w: W(...P8Q, 'pammod.ch2_in cassy.ua1', 'pcmmod.pred cassy.ub1'), cas: { mode: 'time', T: 20, dt: 5 },
     d: 'Switch both panels to DPCM (MODE). Only the difference between the sample and the predicted value is coded. Switch-on sequence on the real kit: PAM input to 0 V, DPCM on both panels at the same moment, then bring the amplitude up gradually. Probe each point with UB1, then reduce the number of active bits.',
     v: [{ l: 'Predictor (modulator)', w: W(...P8Q, 'pammod.ch2_in cassy.ua1', 'pcmmod.pred cassy.ub1') }, { l: 'DPCM output (bits)', w: W(...P8Q, 'pammod.ch2_in cassy.ua1', 'pcmmod.pcm_out cassy.ub1'), cas: { mode: 'time', T: 1, dt: 2.5 } }, { l: 'Predictor (demodulator)', w: W(...P8Q, 'pammod.ch2_in cassy.ua1', 'pcmdem.pred cassy.ub1') }, { l: 'PAM output (demodulator)', w: W(...P8Q, 'pammod.ch2_in cassy.ua1', 'pcmdem.pam_out cassy.ub1') },
       { l: '4 bits (S + 3 low bits)', set: { 'pcmmod.mask': 7 }, w: W(...P8Q, 'pammod.ch2_in cassy.ua1', 'pcmdem.pam_out cassy.ub1') }, { l: '3 bits', set: { 'pcmmod.mask': 3 }, w: W(...P8Q, 'pammod.ch2_in cassy.ua1', 'pcmdem.pam_out cassy.ub1') }, { l: '2 bits', set: { 'pcmmod.mask': 1 }, w: W(...P8Q, 'pammod.ch2_in cassy.ua1', 'pcmdem.pam_out cassy.ub1') }],
     exp: () => { const mk = P('pcmmod.mask'), dmax = ((mk & 127) + .5) * 10 / 128, a = Am(), f = P('fg1.f'), need = TAU * f * a / (2 * pamFp(S.mods.pammod)); return rows([['Largest step per sample', `${f2(dmax, 3)} V`], ['Steepest change between samples', `2πf<sub>m</sub>A / (2f<sub>p</sub>) = ${f2(need, 3)} V`], ['Result', need > dmax ? '<b class="bad">slope overload</b> — the predictor cannot follow, like delta modulation' : 'the predictor follows the input; fewer bits are needed than in plain PCM']]); },
     q: [['Effect of reducing the bits', 'With fewer bits the largest difference that can be sent shrinks: the predictor starts to lag the input (slope overload), exactly like delta modulation. DPCM saves bits because neighbouring samples are similar.']] },
  ],
  post: [['TDM: m₁ = 20 tri(2000πt), m₂ = 10 tri(1000πt), d = 50 %', 'Same as Exp 6: each path keeps d = 0.5 of the energy, so the reconstruction filters need gain 1/d = 2.']],
 },
 {
  n: 9, id: 'exp-9', t: 'Delta Modulation (LDM & DCDM)', kit: 'Delta Modulator + Delta Demodulator', mods: ['psu', 'fg1', 'dmod', 'ddem', 'cassy'],
  th: `X(t) follows m(t) by ±δ every clock. LDM: δ fixed (δ·f<sub>CL</sub> = ${DM_S} V/s here) → slope overload when 2πf<sub>m</sub>A > δf<sub>CL</sub>, granular noise ≈ δ. DCDM: the compressor detects runs of 3 equal bits and enlarges the step (up to ×6) → larger dynamic range. D = 20 log(A<sub>max</sub>/A<sub>min</sub>).`,
  steps: [
   { t: 'LDM prediction signal X(t)', set: { ...FGs({ wave: 'sine', f: 100, vpp: 1, off: 0 }), 'dmod.ck': 1 }, w: DMW('ldm', 'x'), cas: { mode: 'time', T: 20, dt: 5 },
     d: 'Bridge LDM → ∫₂. f<sub>CL</sub> = 100 kHz, then 10 kHz.', v: [{ l: 'f<sub>CL</sub> 100 kHz', set: { 'dmod.ck': 1 } }, { l: 'f<sub>CL</sub> 10 kHz', set: { 'dmod.ck': 0 } }],
     exp: () => { const fc = 10000 + 90000 * P('dmod.ck'); return rows([['Step δ', `${f2(DM_S / fc * 1000, 1)} mV`], ['Max slope', `${DM_S} V/s vs message ${f2(TAU * P('fg1.f') * Am(), 0)} V/s`]]); } },
   { t: 'DCDM prediction signal', set: { ...FGs({ wave: 'sine', f: 100, vpp: 1, off: 0 }), 'dmod.ck': 1 }, w: DMW('dcdm', 'x'), cas: { mode: 'time', T: 20, dt: 5 },
     d: 'Bridge DCDM → ∫₂.', v: [{ l: '100 kHz', set: { 'dmod.ck': 1 } }, { l: '10 kHz', set: { 'dmod.ck': 0 } }], exp: () => rows([['DCDM', 'the step grows on steep parts and shrinks near peaks; tracking is better at low clock']]) },
   { t: 'Pulse height LDM vs DCDM', set: { ...FGs({ wave: 'sine', f: 100, vpp: 1, off: 0 }), 'dmod.ck': 0.444 }, w: DMW('ldm', 'ldm'), cas: { mode: 'time', T: 5, dt: 2.5 },
     d: 'f<sub>CL</sub> ≈ 50 kHz; probe the input of ∫₂ and raise V<sub>ss</sub> from 1 to 7 V.', v: [1, 3, 5, 7].map(v => ({ l: `LDM ${v} V`, set: FGs({ vpp: v }), w: DMW('ldm', 'ldm') })).concat([1, 3, 5, 7].map(v => ({ l: `DCDM ${v} V`, set: FGs({ vpp: v }), w: DMW('dcdm', 'dcdm') }))),
     exp: () => rows([['LDM', 'pulse height constant (independent of S<sub>m</sub>) — X(t) slope-overloads as V<sub>ss</sub> grows'], ['DCDM', 'pulse height increases with the slope/amplitude of S<sub>m</sub>']]) },
   { t: 'Output signals: RZ / NRZ', set: { ...FGs({ wave: 'sine', f: 100, vpp: 1, off: 0 }), 'dmod.ck': 0 }, w: W('fg1.out dmod.sm_in', 'dmod.ldm dmod.int_in', 'dmod.ldm cassy.ua1', 'dmod.rz cassy.ub1'), cas: { mode: 'time', T: 2, dt: 2.5 },
     d: 'Compare the ∫₂ input (LDM) and the bipolar RZ output.', exp: () => rows([['Line code', 'bipolar RZ: +pulse for "1", −pulse for "0", half-bit wide']]) },
   { t: 'Granular noise', set: { ...FGs({ wave: 'pulse', f: 200, vpp: 2, duty: 50, off: -1 }), 'dmod.ck': 0 }, w: DMW('ldm', 'x'), cas: { mode: 'time', T: 10, dt: 2.5 },
     d: 'Square (pulse) 200 Hz, 2 V<sub>ss</sub>. Look at the flat parts. Then ground the input (remove the source).', v: [{ l: 'LDM 10 kHz', set: { 'dmod.ck': 0 }, w: DMW('ldm', 'x') }, { l: 'LDM 100 kHz', set: { 'dmod.ck': 1 }, w: DMW('ldm', 'x') }, { l: 'DCDM 10 kHz', set: { 'dmod.ck': 0 }, w: DMW('dcdm', 'x') }, { l: 'Input grounded', w: W('dmod.ldm dmod.int_in', 'dmod.x cassy.ub1') }],
     exp: () => rows([['Granular noise', `±δ hunting on flat parts, δ = ${f2(DM_S / (10000 + 90000 * P('dmod.ck')) * 1000, 1)} mV`]]) },
   { t: 'Slope overload', set: { ...FGs({ wave: 'sine', f: 100, vpp: 4, off: 0 }), 'dmod.ck': 1 }, w: DMW('ldm', 'x'), cas: { mode: 'time', T: 20, dt: 5 },
     d: 'LDM with 4 V<sub>ss</sub>, then pulse trains of 100 and 300 Hz; then DCDM with 9 V<sub>ss</sub>.', v: [{ l: 'LDM sine', set: FGs({ wave: 'sine', f: 100, vpp: 4, off: 0 }), w: DMW('ldm', 'x') }, { l: 'LDM pulse 100 Hz', set: FGs({ wave: 'square', f: 100, vpp: 4, off: 0 }), w: DMW('ldm', 'x') }, { l: 'LDM pulse 300 Hz', set: FGs({ wave: 'square', f: 300, vpp: 4, off: 0 }), w: DMW('ldm', 'x') }, { l: 'DCDM sine 9 V', set: FGs({ wave: 'sine', f: 100, vpp: 9, off: 0 }), w: DMW('dcdm', 'x') }],
     exp: () => { const need = P('fg1.wave') === 'sine' ? TAU * P('fg1.f') * Am() : Infinity; return rows([['Message max slope', isFinite(need) ? f2(need, 0) + ' V/s' : 'infinite (edges)'], ['LDM capability', DM_S + ' V/s → ' + (need > DM_S ? '<b class="bad">slope overload</b>' : 'tracks')]]); } },
   { t: 'Dynamic range A<sub>max</sub>', set: { ...FGs({ wave: 'sine', f: 100, vpp: 1, off: 0 }), 'dmod.ck': 1 }, w: DMW('ldm', 'x'), cas: { mode: 'time', T: 20, dt: 5 },
     d: 'Increase V<sub>ss</sub> until X(t) starts to slope-overload, for each frequency.', v: [100, 200, 300, 400, 500, 1000, 1500, 2000].map(f => ({ l: `${f} Hz`, set: FGs({ f, vpp: +(2 * DM_S / (TAU * f)).toFixed(2) }), cas: { mode: 'time', T: Math.max(2, 2000 / f), dt: 2.5 } })),
     exp: () => { const f = P('fg1.f'), A = 2 * DM_S / (TAU * f); return rows([['LDM A<sub>max</sub> (V<sub>ss</sub>)', `2δf<sub>CL</sub>/(2πf) = <b>${f2(A, 2)} V</b>`], ['D (A<sub>min</sub> = 20 mV<sub>pp</sub>)', `${f2(20 * Math.log10(A / 0.02), 1)} dB`], ['DCDM', `≈ 6 × larger: ${f2(6 * A, 1)} V<sub>pp</sub>, D ≈ ${f2(20 * Math.log10(6 * A / 0.02), 1)} dB`]]); } },
   { t: 'Demodulation', set: { ...FGs({ wave: 'sine', f: 100, vpp: 4, off: 0 }), 'dmod.ck': 1 }, w: W('fg1.out dmod.sm_in', 'dmod.ldm dmod.int_in', 'dmod.rz ddem.rz_in', 'ddem.ldm ddem.int_in', 'fg1.out cassy.ua1', 'ddem.out cassy.ub1'), cas: { mode: 'time', T: 20, dt: 5 },
     d: 'Same plug (LDM or DCDM) in modulator and demodulator.', v: [{ l: 'LDM sine', set: FGs({ wave: 'sine' }) }, { l: 'LDM pulse 100 Hz', set: FGs({ wave: 'square', f: 100 }) }, { l: 'LDM pulse 300 Hz', set: FGs({ wave: 'square', f: 300 }) }, { l: 'DCDM sine', set: FGs({ wave: 'sine', f: 100 }), w: W('fg1.out dmod.sm_in', 'dmod.dcdm dmod.int_in', 'dmod.rz ddem.rz_in', 'ddem.dcdm ddem.int_in', 'fg1.out cassy.ua1', 'ddem.out cassy.ub1') }],
     exp: () => rows([['Output', 'smoothed X(t): follows m(t) where there is no slope overload']]) },
  ],
  post: [['Two distortions', 'Slope overload and granular noise.'], ['Max step vs sinusoid', 'No overload if δ·f<sub>CL</sub> ≥ 2πf<sub>m</sub>A<sub>m</sub>, i.e. A<sub>max</sub> = δf<sub>CL</sub>/(2πf<sub>m</sub>).']],
 },
 {
  n: 10, id: 'exp-10', t: 'Amplitude Shift Keying (ASK)', kit: 'ASK/FSK/PSK Modulator + Demodulator', mods: ['psu', 'fg1', 'askmod', 'askdem', 'cassy'],
  th: `The A/D comparator turns the bipolar square into unipolar NRZ (0/5 V) at MOD<sub>IN</sub>. ASK: carrier ${FC / 1000} kHz switched between two amplitudes; m = (A₁−A₀)/(A₁+A₀). Hard keying = abrupt edges (wide spectrum, sinc side lobes), soft keying = shaped edges (narrow spectrum). Lines at f<sub>c</sub> ± odd multiples of the bit-pattern frequency.`,
  steps: [
   { t: 'Hard keying, m = 100 % (A_11)', set: { ...FGs({ wave: 'square', f: 1000, vpp: 10, duty: 50, off: 0 }), 'askmod.ana': false, 'askmod.mode': 'A_11' }, w: ASKW, cas: { mode: 'time', T: 5, dt: 10 },
     d: 'Square 1 kHz, 10 V<sub>ss</sub>. Probe the message → MOD<sub>IN</sub>, then MOD<sub>IN</sub> → TX<sub>OUT</sub>.', v: [{ l: 'Message vs MOD<sub>IN</sub>', w: W('fg1.out askmod.tx_in', 'fg1.out cassy.ua1', 'askmod.mod_in cassy.ub1') }, { l: 'MOD<sub>IN</sub> vs TX<sub>OUT</sub>', w: ASKW }, ...['A_11', 'A_21', 'A_12', 'A_22'].map(c => ({ l: c, set: { 'askmod.mode': c } }))],
     exp: () => { const md = P('askmod.mode'); return rows([['Mode', `${md} — ${MODE_NAMES[md]}`], ['Levels', md.startsWith('A_2') ? `A₁ = ${AC} V, A₀ = ${f2(AC / 3)} V → m = 50 %` : `A₁ = ${AC} V, A₀ = 0 → m = 100 % (OOK)`], ['Coding at MOD<sub>IN</sub>', 'unipolar NRZ']]); },
     q: [['Coding method?', 'Unipolar NRZ (0 V / +5 V for the full bit).'], ['Similarity with AM?', 'ASK is AM with a two-level (digital) message; m plays the role of the modulation index.'], ['Hard vs soft', 'Hard: rectangular envelope, wide bandwidth. Soft: smooth envelope transitions, narrower bandwidth but slower edges.']] },
   { t: 'Comparator thresholds', set: { ...FGs({ wave: 'dc', off: 0 }), 'askmod.mode': 'A_11', 'askmod.ana': false }, w: ASKW, cas: { mode: 'time', T: 1, dt: 10 },
     d: 'Slowly raise the DC until the ASK carrier appears, then lower it from 2.5 V until it disappears.', v: [0, 0.4, 0.8, 1.2, 1.6, 2.5, 1.0, 0.6, 0.3].map(v => ({ l: `${v} V`, set: FGs({ off: v }) })),
     exp: () => { const v = P('fg1.off'), st = S.mods.askmod ? S.mods.askmod.hyst : 0; return rows([['Now', `${f2(v, 1)} V → carrier ${st ? '<b class="ok">ON</b>' : '<b class="bad">OFF</b>'}`], ['Upper threshold', '≈ 1.2 V: going up, the carrier appears above it'], ['Lower threshold', '≈ 0.4 V: coming down from 2.5 V, the carrier stays on until below it'], ['Meaning', 'hysteresis (Schmitt trigger): between 0.4 V and 1.2 V the output keeps its previous state — the chips go up first, then down, to show this']]); } },
   { t: 'ASK spectrum (hard & soft)', set: { ...FGs({ wave: 'square', f: 1000, vpp: 10, duty: 50, off: 0 }), 'askmod.mode': 'A_11', 'askmod.ana': false }, w: W('fg1.out askmod.tx_in', 'askmod.tx_out cassy.ua1', 'fg1.out cassy.ub1'), cas: { mode: 'fft', T: 50, dt: 2.5, fmin: 0, fmax: 35 },
     d: 'FFT of TX<sub>OUT</sub> for each mode; then the message variations.', v: [...['A_11', 'A_21', 'A_12', 'A_22'].map(c => ({ l: c, set: { 'askmod.mode': c } })), { l: 'V<sub>ss</sub> = 3 V', set: FGs({ vpp: 3 }) }, { l: '500 Hz', set: FGs({ vpp: 10, f: 500 }) }, ...[10, 30, 70, 90].map(d => ({ l: `duty ${d} %`, set: FGs({ f: 1000, duty: d }) }))],
     exp: () => { const md = P('askmod.mode'), f = P('fg1.f'), d = P('fg1.duty') / 100, A0 = md.startsWith('A_2') ? AC / 3 : 0; return rows([['Carrier line', `${kHz(FC)}: ${f2(A0 + (AC - A0) * d)} V`], ['Side lines', `${kHz(FC)} ± ${d === .5 ? 'odd multiples of ' + kHz(f) : 'multiples of ' + kHz(f)}; first pair ${f2((AC - A0) * Math.abs(Math.sin(Math.PI * d)) / Math.PI)} V`], ['Keying', /_12|_22/.test(md) ? 'soft: higher side lines decay fast → narrow band' : 'hard: slowly decaying sinc side lobes → wide band'], ['V<sub>ss</sub>', 'no effect as long as it crosses the comparator thresholds'], ['Why 19 and 21 kHz differ slightly', /_12|_22/.test(md) ? 'soft keying removes the high data harmonics, so the two lines are equal' : `the data’s high harmonics fold across 0 Hz (e.g. 39 kHz − 20 kHz = 19 kHz) and add ±2 % to the side lines; their <b>average</b> is the textbook value`]]); } },
   { t: 'ASK demodulation', set: { ...FGs({ wave: 'square', f: 1000, vpp: 10, duty: 50, off: 0 }), 'askmod.mode': 'A_11', 'askmod.ana': false, 'askdem.mode': 'A_11', 'askdem.ana': false }, w: ASKDW, cas: { mode: 'time', T: 5, dt: 10 },
     d: 'Demodulator DIG, type A. Compare the message with RX<sub>OUT</sub> for all four modes; then 500 Hz and different duty cycles.', v: [...['A_11', 'A_21', 'A_12', 'A_22'].map(c => ({ l: c, set: { 'askmod.mode': c } })), { l: '500 Hz', set: FGs({ f: 500 }) }, ...[10, 30, 50, 90].map(d => ({ l: `duty ${d} %`, set: FGs({ f: 1000, duty: d }) }))],
     exp: () => rows([['Result', 'RX<sub>OUT</sub> reproduces the square wave (bipolar ±5 V)'], ['Delay', 'a small delay from the envelope detector low-pass filter; larger for soft keying (slower edges), roughly independent of m'], ['Small duty', 'very short "1" bits may be shortened or lost after the filter']]),
     q: [['Main difference between message and output?', 'The output is delayed (and edges are slightly reshaped) — caused by the detector filter and comparator. A fixed delay is not a real disadvantage.'], ['Soft vs hard delay?', 'Soft keying has slower amplitude transitions, so the comparator switches later: larger delay.']] },
  ],
  post: [],
 },
 {
  n: 11, id: 'exp-11', t: 'Frequency & Phase Shift Keying', kit: 'ASK/FSK/PSK Modulator + Demodulator', mods: ['psu', 'fg1', 'askmod', 'askdem', 'cassy'],
  th: `FSK: "0" → 15 kHz, "1" → 25 kHz (constant amplitude, continuous phase). Spectrum ≈ two ASK spectra centred on f₀ and f₁. PSK (BPSK): "1" → phase 180°, no carrier line for 50 % duty, B ≈ 2/T<sub>b</sub>. Soft keying smooths the frequency / phase transitions.`,
  steps: [
   { t: 'FSK modulation (F_1 / F_2)', set: { ...FGs({ wave: 'square', f: 1000, vpp: 10, duty: 50, off: 0 }), 'askmod.mode': 'F_1', 'askmod.ana': false }, w: ASKW, cas: { mode: 'time', T: 2, dt: 10 },
     d: 'Probe MOD<sub>IN</sub> and TX<sub>OUT</sub>.', v: [{ l: 'F_1 hard', set: { 'askmod.mode': 'F_1' } }, { l: 'F_2 soft', set: { 'askmod.mode': 'F_2' } }],
     exp: () => rows([['"0"', '15 kHz'], ['"1"', '25 kHz'], ['Amplitude', 'constant 2 V']]) },
   { t: 'FSK spectrum', set: { ...FGs({ wave: 'square', f: 1000, vpp: 10, duty: 50, off: 0 }), 'askmod.mode': 'F_1', 'askmod.ana': false }, w: W('fg1.out askmod.tx_in', 'askmod.tx_out cassy.ua1', 'fg1.out cassy.ub1'), cas: { mode: 'fft', T: 50, dt: 2.5, fmin: 0, fmax: 35 },
     d: 'Hard, soft, V<sub>ss</sub> 4 V, 500 Hz, duty sweep.', v: [{ l: 'F_1', set: { 'askmod.mode': 'F_1' } }, { l: 'F_2', set: { 'askmod.mode': 'F_2' } }, { l: 'V<sub>ss</sub> 4 V', set: FGs({ vpp: 4 }) }, { l: '500 Hz', set: FGs({ vpp: 10, f: 500 }) }, ...[10, 30, 70, 90].map(d => ({ l: `duty ${d} %`, set: FGs({ f: 1000, duty: d }) }))],
     exp: () => rows([['Peaks', 'two groups around 15 kHz and 25 kHz, lines spaced by the message frequency'], ['Duty', 'more time at "1" → the 25 kHz group grows and the 15 kHz group shrinks'], ['B', '≈ |f₁ − f₀| + 2/T<sub>b</sub>']]) },
   { t: 'FSK demodulation', set: { ...FGs({ wave: 'square', f: 1000, vpp: 10, duty: 50, off: 0 }), 'askmod.mode': 'F_1', 'askdem.mode': 'F_1', 'askmod.ana': false, 'askdem.ana': false }, w: ASKDW, cas: { mode: 'time', T: 5, dt: 10 },
     d: 'Demodulator type F.', v: [{ l: 'F_1', set: { 'askmod.mode': 'F_1' } }, { l: 'F_2', set: { 'askmod.mode': 'F_2' } }, { l: '500 Hz', set: FGs({ f: 500 }) }, { l: 'Wrong type (A)', set: { 'askdem.mode': 'A_11' } }],
     exp: () => rows([['Result', P('askdem.mode')[0] === 'F' ? 'square wave recovered with a small delay' : '<b class="bad">type mismatch</b> — FSK has a constant envelope, the ASK detector sees nothing']]) },
   { t: 'PSK modulation (P_1 / P_2)', set: { ...FGs({ wave: 'square', f: 1000, vpp: 10, duty: 50, off: 0 }), 'askmod.mode': 'P_1', 'askmod.ana': false }, w: ASKW, cas: { mode: 'time', T: 2, dt: 10 },
     d: 'Probe MOD<sub>IN</sub> and TX<sub>OUT</sub>; watch the phase reversals.', v: [{ l: 'P_1 hard', set: { 'askmod.mode': 'P_1' } }, { l: 'P_2 soft', set: { 'askmod.mode': 'P_2' } }],
     exp: () => rows([['"0"', 'cos(ω<sub>c</sub>t)'], ['"1"', 'cos(ω<sub>c</sub>t + π)'], ['Soft', 'phase rotates gradually over ≈0.3 ms']]) },
   { t: 'PSK spectrum', set: { ...FGs({ wave: 'square', f: 1000, vpp: 10, duty: 50, off: 0 }), 'askmod.mode': 'P_1', 'askmod.ana': false }, w: W('fg1.out askmod.tx_in', 'askmod.tx_out cassy.ua1', 'fg1.out cassy.ub1'), cas: { mode: 'fft', T: 50, dt: 2.5, fmin: 0, fmax: 35 },
     d: 'Hard, soft and the message variations.', v: [{ l: 'P_1', set: { 'askmod.mode': 'P_1' } }, { l: 'P_2', set: { 'askmod.mode': 'P_2' } }, { l: 'V<sub>ss</sub> 4 V', set: FGs({ vpp: 4 }) }, { l: '500 Hz', set: FGs({ vpp: 10, f: 500 }) }, ...[10, 30, 70, 90].map(d => ({ l: `duty ${d} %`, set: FGs({ f: 1000, duty: d }) }))],
     exp: () => { const d = P('fg1.duty') / 100, soft = P('askmod.mode') === 'P_2', c = AC * Math.abs(1 - 2 * d); return rows([['Mode', soft ? 'P_2 — soft keying' : 'P_1 — hard keying'], ['Carrier line', soft ? `≈ ${f2(c)} V from |1−2d| <b>plus</b> a residual carrier: during each ≈0.3 ms soft transition the phase turns gradually instead of jumping, so the carrier does <b>not</b> vanish even at 50 % (≈ 0.5 V here)` : `<b>${f2(c)} V</b> (A<sub>c</sub>|1−2d|) → vanishes at 50 %`], ['Side lines', soft ? 'f<sub>c</sub> ± f<sub>m</sub> strong, higher lines drop quickly → narrow band' : `f<sub>c</sub> ± odd multiples of f<sub>m</sub>; first pair ≈ ${f2(AC * 2 / Math.PI * Math.abs(Math.sin(Math.PI * d)) * 2 / 2)} V (twice the ASK height)`]]); } },
   { t: 'PSK demodulation', set: { ...FGs({ wave: 'square', f: 1000, vpp: 10, duty: 50, off: 0 }), 'askmod.mode': 'P_1', 'askdem.mode': 'P_1', 'askmod.ana': false, 'askdem.ana': false }, w: ASKDW, cas: { mode: 'time', T: 5, dt: 10 },
     d: 'Demodulator type P.', v: [{ l: 'P_1', set: { 'askmod.mode': 'P_1', 'askdem.mode': 'P_1' } }, { l: 'P_2', set: { 'askmod.mode': 'P_2', 'askdem.mode': 'P_2' } }, { l: '500 Hz', set: FGs({ f: 500 }) }],
     exp: () => rows([['Result', 'message recovered (coherent detection with a synchronous carrier)'], ['Phase', 'the output has the same polarity as the message, delayed by the detector filter']]) },
  ],
  post: [],
 },
];
const FREE = { n: 0, id: 'free', t: 'Free bench', kit: 'Choose your own modules', mods: ['psu', 'fg1', 'cftx', 'cfrx', 'cassy'], th: 'Mount any modules, wire anything, and measure with CASSY Lab. No checks — just experiments.', steps: [{ t: 'Free wiring', w: [], cas: { mode: 'time', T: 2.5, dt: 2.5 }, d: 'Use the module picker above to choose the panels on the rack.', exp: () => '' }], post: [] };

/* ---------- theory cards: [label, formula, note] ---------- */
const fr = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const v = s => `<i>${s}</i>`;
const TH = {
  'exp-1': { note: 'Your lab kit (photos) is the 16 kHz version: 160 kHz ÷ 10. The manual figures show the 20 kHz kit (÷ 8) — switch it in the CF panels’ inspector.', cards: [
    ['AM signal', `${v('s')}(${v('t')}) = ${v('A')}<sub>c</sub> [1 + μ cos 2π${v('f')}<sub>m</sub>${v('t')}] cos 2π${v('f')}<sub>c</sub>${v('t')}`],
    ['Modulation index', `μ = ${v('k')}·${v('A')}<sub>m</sub> = ${fr(`${v('A')}<sub>max</sub> − ${v('A')}<sub>min</sub>`, `${v('A')}<sub>max</sub> + ${v('A')}<sub>min</sub>`)}`, `here ${v('k')} = 0.25 V⁻¹`],
    ['Spectrum', `carrier: ${v('A')}<sub>c</sub> at ${v('f')}<sub>c</sub><br>side lines: ${fr(`μ${v('A')}<sub>c</sub>`, '2')} at ${v('f')}<sub>c</sub> ± ${v('f')}<sub>m</sub>`],
    ['Bandwidth', `${v('B')} = 2${v('f')}<sub>m</sub>`],
    ['Power efficiency', `η = ${fr('μ²', '2 + μ²')}`, 'maximum 33.3 % at μ = 1'],
    ['Coherent detection', `${v('s')} · cos(2π${v('f')}<sub>c</sub>${v('t')} + φ) → LPF<br>→ ${fr(`${v('A')}<sub>c</sub>`, '2')} [1 + μ${v('m')}(${v('t')})] cos φ`, 'output vanishes at φ = 90°'],
  ] },
  'exp-2': { note: 'Same kit as Exp 1: 16 kHz in your lab, 20 kHz in the manual figures.', cards: [
    ['DSB-SC', `${v('s')}(${v('t')}) = ${v('k')}·${v('m')}(${v('t')})·${v('c')}(${v('t')})`, 'two side lines, no carrier line'],
    ['Side lines', `${fr(`${v('k')}${v('A')}<sub>m</sub>${v('A')}<sub>c</sub>`, '2')} each<br>at ${v('f')}<sub>c</sub> − ${v('f')}<sub>m</sub> and ${v('f')}<sub>c</sub> + ${v('f')}<sub>m</sub>`],
    ['SSB-SC (lower side band)', `${v('s')}(${v('t')}) = ${fr(`${v('k')}${v('A')}<sub>m</sub>${v('A')}<sub>c</sub>`, '2')} cos 2π(${v('f')}<sub>c</sub> − ${v('f')}<sub>m</sub>)${v('t')}`],
    ['Bandwidth', `${v('B')}<sub>DSB</sub> = 2${v('f')}<sub>m</sub><br>${v('B')}<sub>SSB</sub> = ${v('f')}<sub>m</sub>`],
    ['DSB with phase error', `output ∝ cos φ`, 'null at φ = 90°'],
    ['SSB with phase error', `output ∝ cos(2π${v('f')}<sub>m</sub>${v('t')} + φ)`, 'only a phase shift — the amplitude stays'],
  ] },
  'exp-3': { note: 'Simulator noise: band-limited white noise to ≈ 45 kHz; 0 dB = 500 mV rms.', cards: [
    ['Signal power (from a spectral line)', `${v('P')} = ${fr(`${v('A')}²`, '2')}`, 'DSB: add both side lines'],
    ['Noise power in a band', `${v('N')} = ${v('S')} · ${v('BW')}`, 'S = average noise level per hertz'],
    ['Signal-to-noise ratio', `SNR = ${fr(v('P'), v('N'))} &nbsp; SNR<sub>dB</sub> = 10 log SNR`],
    ['Figure of merit', `γ = ${fr('SNR<sub>2</sub> (after the LPF)', 'SNR<sub>1</sub> (at the channel)')}`],
    ['Coherent detection', `γ<sub>DSB</sub> = 2 &nbsp;·&nbsp; γ<sub>SSB</sub> = 1`, 'DSB side bands add coherently; noise adds in power'],
  ] },
  'exp-8': { note: 'Words are 8 bits (sign + 7) at ±10 V; DPCM codes the difference to the predicted sample.', cards: [
    ['Bit rate with TDM', `${v('R')} = ${v('n')} · ${v('N')}<sub>ch</sub> · ${v('f')}<sub>s</sub>`, '8 bits × 2 channels × f<sub>p</sub>'],
    ['Quantization noise', `${v('e')} = ${v('x')} − ${v('x')}<sub>q</sub>, &nbsp;|${v('e')}| ≤ ${fr('Δ', '2')}`],
    ['Noise power', `${v('N')}<sub>q</sub> = ${fr('Δ²', '12')}`],
    ['SQNR (full-scale sine)', `≈ 6.02${v('n')} + 1.76 dB`, '5 bits → 31.9 dB · 8 bits → 49.9 dB'],
    ['DPCM', `${v('d')}<sub>${v('k')}</sub> = ${v('x')}<sub>${v('k')}</sub> − ${v('x̂')}<sub>${v('k')}</sub><br>${v('x̂')}<sub>${v('k')}+1</sub> = ${v('x̂')}<sub>${v('k')}</sub> + ${v('d')}<sub>q</sub>`],
    ['DPCM slope limit', `|Δ${v('x')}| per sample ≤ largest coded difference`, 'otherwise slope overload'],
  ] },
  'exp-4': { note: `Simulator sensitivity k<sub>f</sub> = ${KF} Hz/V.`, cards: [
    ['FM signal', `${v('s')}(${v('t')}) = ${v('A')}<sub>c</sub> cos(2π${v('f')}<sub>c</sub>${v('t')}<br>&emsp;+ 2π${v('k')}<sub>f</sub> ∫ ${v('m')}(τ) dτ)`],
    ['Instantaneous frequency', `${v('f')}<sub>i</sub>(${v('t')}) = ${v('f')}<sub>c</sub> + ${v('k')}<sub>f</sub> ${v('m')}(${v('t')})`],
    ['Deviation & index', `Δ${v('f')} = ${v('k')}<sub>f</sub>${v('A')}<sub>m</sub><br>β = ${fr(`Δ${v('f')}`, `${v('f')}<sub>m</sub>`)}`],
    ['Spectral lines', `${v('A')}<sub>c</sub> |${v('J')}<sub>n</sub>(β)| at ${v('f')}<sub>c</sub> ± ${v('n')}${v('f')}<sub>m</sub>`],
    ['Carrier zeros', `${v('J')}<sub>0</sub>(β) = 0 → β = 2.405, 5.520, 8.654`],
    ['Carson bandwidth', `${v('B')} ≈ 2(Δ${v('f')} + ${v('f')}<sub>m</sub>)`],
  ] },
  'exp-5': { note: 'Simulator sensitivity k<sub>p</sub> = 100 °/V = 1.745 rad/V.', cards: [
    ['PM signal', `${v('s')}(${v('t')}) = ${v('A')}<sub>c</sub> cos(2π${v('f')}<sub>c</sub>${v('t')} + ${v('k')}<sub>p</sub> ${v('m')}(${v('t')}))`],
    ['Modulation index', `β = ${v('k')}<sub>p</sub>${v('A')}<sub>m</sub>`, 'does not depend on f<sub>m</sub>'],
    ['Phase from a time shift', `Δθ = 360° · Δ${v('t')} · ${v('f')}<sub>c</sub><br>${v('k')}<sub>p</sub> = ${fr('Δθ', `Δ${v('V')}`)}`],
    ['Equivalent frequency deviation', `Δ${v('f')} = β ${v('f')}<sub>m</sub>`],
    ['Bandwidth', `${v('B')} ≈ 2(β + 1) ${v('f')}<sub>m</sub>`, 'grows with f<sub>m</sub>'],
    ['PLL on a PM signal', `output ∝ ${fr(`d${v('m')}`, `d${v('t')}`)}`, 'add an integrator to get m(t) back'],
  ] },
  'exp-6': { note: 'd = τ/T<sub>p</sub> is the duty cycle.', cards: [
    ['Pulse-train spectrum', `lines at ${v('n')}${v('f')}<sub>p</sub><br>height 2${v('A')}${v('d')} |sinc(${v('n')}${v('d')})|`, 'DC = A·d'],
    ['First envelope zero', `${v('f')} = ${fr('1', 'τ')}`],
    ['Natural PAM', `${v('s')}(${v('t')}) = ${v('m')}(${v('t')}) · ${v('p')}(${v('t')})`, 'flat-top PAM = sample & hold'],
    ['PAM spectrum', `${v('d')}·${v('M')}(${v('f')})<br>+ copies at ${v('n')}${v('f')}<sub>p</sub> ± ${v('f')}<sub>m</sub>`],
    ['Nyquist & aliasing', `${v('f')}<sub>p</sub> ≥ 2${v('f')}<sub>m</sub><br>alias at |${v('f')}<sub>p</sub> − ${v('f')}<sub>m</sub>|`],
    ['Reconstruction gain', `${v('G')} = ${fr('1', v('d'))}`, 'the simulator filter gain is 2 (exact at d = 50 %)'],
  ] },
  'exp-7': { note: 'Range ±10 V, sign-magnitude (folded binary) code.', cards: [
    ['Levels', `${v('L')} = 2<sup>${v('n')}</sup>`, '8 bits → 256 levels'],
    ['Step size', `Δ = ${fr(`2${v('V')}<sub>max</sub>`, v('L'))} = ${fr('20 V', '256')} = 78 mV`],
    ['Code word', `[ S | b6 b5 b4 b3 b2 b1 b0 ]`, 'S = 1 for positive, the other 7 bits = |x| / Δ'],
    ['Quantization error', `|${v('e')}| ≤ ${fr('Δ', '2')}<br>SQNR ≈ 6.02${v('n')} + 1.76 dB`],
    ['Compressor (μ-law)', `${v('y')} = sgn(${v('x')}) · ${v('V')}<br>&emsp;× ${fr(`ln(1 + μ|${v('x')}|/${v('V')})`, 'ln(1 + μ)')}`, 'μ = 255 in the simulator'],
    ['Compressor then expander', `${v('x')} → ${v('y')} → ${v('x')}`, 'together they give a straight line'],
  ] },
  'exp-9': { note: `Simulator: δ·f<sub>CL</sub> = ${DM_S} V/s for LDM; DCDM can grow the step up to × 6.`, cards: [
    ['Prediction', `${v('x')}<sub>${v('k')}</sub> = ${v('x')}<sub>${v('k')}−1</sub> ± δ`],
    ['No slope overload', `δ ${v('f')}<sub>CL</sub> ≥ 2π ${v('f')}<sub>m</sub> ${v('A')}<sub>m</sub>`],
    ['Largest amplitude', `${v('A')}<sub>max</sub> = ${fr(`δ ${v('f')}<sub>CL</sub>`, `2π ${v('f')}<sub>m</sub>`)}`],
    ['Granular noise', `about ±δ on flat parts`],
    ['Dynamic range', `${v('D')} = 20 log ${fr(`${v('A')}<sub>max</sub>`, `${v('A')}<sub>min</sub>`)}`],
    ['DCDM', `step grows after 3 equal bits`, 'larger A<sub>max</sub> → larger D'],
  ] },
  'exp-10': { note: 'Simulator: f<sub>c</sub> = 20 kHz, A<sub>1</sub> = 2 V; comparator thresholds 1.2 V (up) and 0.4 V (down).', cards: [
    ['ASK signal', `${v('s')}(${v('t')}) = ${v('A')}(${v('t')}) cos 2π${v('f')}<sub>c</sub>${v('t')}<br>${v('A')} ∈ {${v('A')}<sub>1</sub>, ${v('A')}<sub>0</sub>}`],
    ['Modulation index', `${v('m')} = ${fr(`${v('A')}<sub>1</sub> − ${v('A')}<sub>0</sub>`, `${v('A')}<sub>1</sub> + ${v('A')}<sub>0</sub>`)}`, '100 % → A<sub>0</sub> = 0 · 50 % → A<sub>0</sub> = A<sub>1</sub>/3'],
    ['Carrier line', `${v('A')}<sub>0</sub> + (${v('A')}<sub>1</sub> − ${v('A')}<sub>0</sub>) ${v('d')}`],
    ['Side lines', `at ${v('f')}<sub>c</sub> ± ${v('k')}${v('f')}<sub>m</sub><br>first pair ${fr(`${v('A')}<sub>1</sub> − ${v('A')}<sub>0</sub>`, 'π')}`, 'only odd k at 50 % duty'],
    ['Bandwidth', `${v('B')} ≈ ${fr('2', `${v('T')}<sub>b</sub>`)}`, 'soft keying is narrower than hard keying'],
  ] },
  'exp-11': { note: 'Simulator: FSK 15 kHz / 25 kHz, PSK f<sub>c</sub> = 20 kHz.', cards: [
    ['FSK', `bit 0 → ${v('f')}<sub>0</sub> = 15 kHz<br>bit 1 → ${v('f')}<sub>1</sub> = 25 kHz`, 'constant amplitude'],
    ['FSK bandwidth', `${v('B')} ≈ |${v('f')}<sub>1</sub> − ${v('f')}<sub>0</sub>| + ${fr('2', `${v('T')}<sub>b</sub>`)}`],
    ['PSK', `${v('s')}(${v('t')}) = ${v('A')}<sub>c</sub> cos(2π${v('f')}<sub>c</sub>${v('t')} + π${v('b')})`],
    ['PSK carrier line', `${v('A')}<sub>c</sub> |1 − 2${v('d')}|`, 'disappears at 50 % duty'],
    ['Coherent PSK detection', `${v('s')} · cos 2π${v('f')}<sub>c</sub>${v('t')}<br>→ LPF → sign`],
  ] },
};
EXPS.forEach(x => { if (TH[x.id]) x.th = TH[x.id]; });
{ const REF = [['fmmod.pm_out', 'fmmod.fm_in', ' <span class="ubnote">UB1 shows the PM output with nothing on its input: the unmodulated carrier, as a fixed reference for the FM lines.</span>'],
  ['fmmod.fm_out', 'fmmod.pm_in', ' <span class="ubnote">UB1 shows the FM output with nothing on its input: the unmodulated carrier, as a fixed reference for the PM lines.</span>'],
  ['fg1.out', 'askmod.tx_in', ' <span class="ubnote">UB1 shows the data signal itself: its baseband lines (left) next to the modulated spectrum around the carrier.</span>'],
  ['pammod.clk_b', '', ' <span class="ubnote">UB1 shows the second clock (channel B): same rate, shifted by half a period.</span>']];
  /* a variant with no wiring of its own uses the step's wiring (not whatever the previous variant left) */
  EXPS.forEach(x => x.steps.forEach(st => { if (st.v && st.w && st.v.some(v => v.w)) st.v.forEach(v => { if (!v.w) v.w = st.w; }); }));
  EXPS.forEach(x => x.steps.forEach(st => { if (!st.w || !st.cas || st.cas.mode !== 'fft') return; const ub = st.w.find(w => w[1] === 'cassy.ub1'); if (!ub) return; const r = REF.find(([src, need]) => ub[0] === src && (!need || st.w.some(w => w[1] === need))); if (r && st.d && !st.d.includes('ubnote')) st.d += r[2]; })); }
