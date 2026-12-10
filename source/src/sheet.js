/* ===================== LAB SHEET — every requirement of the manual, in order, with its set-up and its answer =====================
   item kinds:  { h }                         section heading (manual wording)
                { r, q, go, a }               r = manual reference, q = what the manual asks, go = [step, variant] to set it up, a = answer
                { r, q, go, t: { cols, rows, fit } }   a table from the manual: rows = [label, theory, measure()], filled live on the bench */
const SH = {};
const fx = (v, d = 3) => (v === null || v === undefined || isNaN(v)) ? '—' : (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d);
const bitsOf = (v, mask = 127) => { const D = 10 / 128, n = Math.min(127, Math.floor(Math.abs(v) / D)) & mask; return (v >= 0 ? '1' : '0') + n.toString(2).padStart(7, '0'); };
const loopTh = (f, tau, a, pre, pm) => { const [fc, q] = LOOP[tau], h = lpH(f, fc, [q]).mag * butterH(f, 6000, 2).mag, g = (pre ? shelfH(f, 150e-6, 15e-6) : 1) * (pm ? KP * f / KF : 1), lin = a * g * h;
  if (lin <= DEM_RAIL) return lin; const r = DEM_RAIL / lin; return 2 * lin / Math.PI * (Math.asin(r) + r * Math.sqrt(1 - r * r)); };
const linfit = (xs, ys) => { const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n; let sxy = 0, sxx = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; }); const k = sxy / sxx; return [k, my - k * mx]; };
const fc_ = () => CFC() / 1000;

/* ================================ EXPERIMENT 1 ================================ */
SH['exp-1'] = [
 { h: 'Part one · Section 1.1 — Time domain' },
 { r: '3', q: 'Message signal: sine, V<sub>ss</sub> = 4 V, f<sub>m</sub> = 2 kHz. Plot 5 cycles.', go: [0],
   a: 'A clean sine of amplitude A<sub>m</sub> = 2 V (4 V peak-to-peak), period 0.5 ms, so 5 cycles fill 2.5 ms. V<sub>ss</sub> is the peak-to-peak value: A<sub>m</sub> = V<sub>ss</sub>/2.' },
 { r: '4', q: 'Carrier signal: plot the sinusoidal carrier. A<sub>c</sub> = ___ , f<sub>c</sub> = ___', go: [1],
   a: () => `<b>A<sub>c</sub> = ${AC} V</b> (V<sub>ss</sub> = ${2 * AC} V), <b>f<sub>c</sub> = ${kHz(CFC())}</b>. The kit makes it from a 160 kHz pulse oscillator divided by ${160000 / CFC()} (${CFC() === 20000 ? 'manual figures' : 'the 16 kHz kit in the lab photos; the manual describes the 20 kHz version'}); the square output is the divided pulse itself, the sine output is the same signal after filtering away its harmonics.` },
 { r: '5', q: 'Modulated signal (CARRIER ON). Plot s(t) and m(t) together, put m(t) on the envelope. Describe s(t), find μ and the modulator sensitivity k.', go: [2],
   a: () => `s(t) is the carrier whose <b>envelope follows the message</b>: A<sub>c</sub>[1 + k·m(t)]. With V<sub>ss</sub> = 4 V the envelope swings between A<sub>max</sub> = ${f2(AC * 1.5)} V and A<sub>min</sub> = ${f2(AC * 0.5)} V.<br>
   <b>μ</b> = (A<sub>max</sub> − A<sub>min</sub>)/(A<sub>max</sub> + A<sub>min</sub>) = (3 − 1)/(3 + 1) = <b>0.5</b>.<br>
   <b>k</b> = μ / A<sub>m</sub> = 0.5 / 2 V = <b>${K_AM} V⁻¹</b>.` },
 { r: '5.1', q: 'Effect of frequency: V<sub>ss</sub> = 4 V, f<sub>m</sub> = 1 kHz and 3 kHz. Measure μ.', go: [2, 0],
   a: 'μ stays <b>0.5</b> for both: μ = k·A<sub>m</sub> does not depend on f<sub>m</sub>. Only the speed of the envelope changes — 1 kHz gives 2 envelope cycles per 2 ms, 3 kHz gives 6. The envelope stays the same height.' },
 { r: '5.2', q: 'Effect of amplitude: f<sub>m</sub> = 2 kHz, V<sub>ss</sub> = 2 V and 6 V. Measure μ.', go: [2, 2],
   t: { cols: ['V<sub>ss</sub>', 'A<sub>max</sub> / A<sub>min</sub> (theory)', 'μ theory', 'μ on the bench'],
     rows: [[2, 2], [4, null], [6, 3], [8, 4], [12, 5]].map(([v, vi]) => [`${v} V`, `${f2(AC * (1 + K_AM * v / 2))} / ${f2(AC * (1 - K_AM * v / 2))} V${K_AM * v / 2 > 1 ? ' (envelope folds over)' : ''}`, fx(K_AM * v / 2, 2), () => { B.go(2, vi === null ? { set: FGs({ vpp: 4 }), cas: { dt: 2.5 } } : { v: vi, cas: { dt: 2.5 } }); const x = B.x('b'); let hi = -1e9; for (const s of x) hi = Math.max(hi, s); const mu = hi / AC - 1; return fx(mu, 2); }]),
     note: 'μ grows linearly with the message amplitude. At V<sub>ss</sub> = 8 V, μ = 1 (the envelope just touches zero). At 12 V, μ = 1.5 > 1: over-modulation, the envelope folds over and an envelope detector could no longer recover m(t).' } },
 { r: 'LPF', q: 'LPF phase-shift effect: feed m(t) through the low-pass filter. What happens to the phase?', go: [3, 0],
   a: () => { const h = butterH(2000, 3400, 4); return `The 4th-order 3.4 kHz low-pass filter passes 2 kHz with |H| = ${f2(h.mag, 3)} but <b>delays it by ${f2(-h.ph * 180 / Math.PI, 1)}°</b> (≈ ${f2(-h.ph / (TAU * 2000) * 1000, 3)} ms). The shape is unchanged; only a phase (time) shift appears. Because both the message and the envelope come out of the same filter, the modulated signal is just shifted in time.`; } },
 { r: 'LPF', q: 'Change f<sub>m</sub> to 7 kHz. What do you observe? Does it affect the modulated signal?', go: [3, 1],
   a: () => { const h = butterH(7000, 3400, 4); return `7 kHz is far above the 3.4 kHz cut-off: |H| = ${f2(h.mag, 4)} (${f2(20 * Math.log10(h.mag), 1)} dB). The message almost vanishes after the filter, so the modulator sees ≈ 0 V. <b>Yes</b> — the AM signal becomes practically the bare carrier (μ ≈ ${f2(K_AM * 2 * h.mag, 3)}).`; } },
 { h: 'Section 1.2 — Frequency domain (spectrum)' },
 { r: 'iii', q: 'What is the spectrum of a sinusoid? Does the cosine spectrum differ from the sine?', go: [4],
   a: 'A sinusoid is a single impulse (line) at its frequency, ±f<sub>m</sub> in the two-sided spectrum, with height A/2 each (CASSY shows the one-sided amplitude A). Sine and cosine have the <b>same magnitude spectrum</b>; they differ only in phase (sin = cos shifted by 90°), which the magnitude FFT does not show.' },
 { r: 'iii', q: 'Plot the 2 kHz message spectrum, then change f<sub>m</sub>.', go: [4],
   a: 'One line at 2 kHz, height 2 V. Changing f<sub>m</sub> moves the line along the frequency axis; its height stays A<sub>m</sub>. A longer measuring time and a smaller interval make the line sharper (resolution Δf = 1/T).' },
 { r: 'iv', q: 'Carrier spectra: sine carrier, then square carrier. Why does the square carrier have more lines? What is the spectrum of a square train?', go: [4],
   a: () => `Sine carrier: one line at ${kHz(CFC())}, ${AC} V. Square carrier: lines at the <b>odd harmonics</b> f<sub>c</sub>, 3f<sub>c</sub>, 5f<sub>c</sub>… with heights 4A/(nπ) = ${[1, 3, 5].map(n => f2(4 * AC / (n * Math.PI))).join(', ')} V. A square wave is not a single sinusoid; by Fourier series it is a sum of odd harmonics (even ones vanish at 50 % duty), and its envelope is a sinc.` },
 { r: 'v', q: 'AM spectrum (message through the LPF, f<sub>m</sub> = 2 kHz). Observations.', go: [5, 0],
   a: () => `Three lines: the carrier at ${kHz(CFC())} (${AC} V) and two side lines at ${kHz(CFC() - 2000)} and ${kHz(CFC() + 2000)} with μA<sub>c</sub>/2 = 0.5 V each. The message information is entirely in the side lines; the carrier line does not depend on the message.` },
 { r: 'v', q: 'Repeat with f<sub>m</sub> = 3 kHz fed directly (without the LPF). Why?', go: [5, 1],
   a: () => `Without the LPF because 3 kHz is close to the 3.4 kHz cut-off: the filter would cut it to |H| = ${f2(butterH(3000, 3400, 4).mag, 3)} and the side lines would shrink. Fed directly, the side lines are again 0.5 V, now at ${kHz(CFC() - 3000)} and ${kHz(CFC() + 3000)}.` },
 { r: 'v', q: 'How does the upper side line move with f<sub>m</sub>? The lower one? Transmission bandwidth? Generalise.',
   a: () => `The <b>upper line</b> sits at f<sub>c</sub> + f<sub>m</sub> and moves <b>up</b> as f<sub>m</sub> grows; the <b>lower line</b> at f<sub>c</sub> − f<sub>m</sub> moves <b>down</b> — they mirror each other about the carrier. Bandwidth B<sub>T</sub> = 2f<sub>m</sub>: 4 kHz at 2 kHz, 6 kHz at 3 kHz. For any message band-limited to W: <b>B<sub>T</sub> = 2W</b> (the whole message spectrum appears twice, upright above f<sub>c</sub> and mirrored below).` },
 { r: 'v', q: 'Determine μ from the spectra.', go: [5, 0],
   a: 'μ = 2·A<sub>SB</sub>/A<sub>c</sub> = 2 × 0.5 / 2 = <b>0.5</b> — the same as from the time domain. (With the μ = 1 variant, A<sub>SB</sub> = 1 V → μ = 1.)' },
 { r: 'v', q: 'Power of each line and the power efficiency. When is it maximum? Prove it experimentally.', go: [5, 2],
   a: () => `With a 1 Ω reference, P = A²/2 per line. μ = 0.5: P<sub>c</sub> = ${AC}²/2 = <b>2 W</b>, each side line 0.5²/2 = <b>0.125 W</b>, η = P<sub>SB</sub>/P<sub>total</sub> = 0.25/2.25 = <b>11.1 %</b> (= μ²/(2+μ²)).<br>η grows with μ and is <b>maximum at μ = 1: η = 1/3 = 33.3 %</b>. Experimentally: V<sub>ss</sub> = 8 V (variant μ = 1) gives side lines of 1 V → P<sub>SB</sub> = 2 × 0.5 = 1 W, P<sub>c</sub> = 2 W → η = 1/3. Beyond μ = 1 the envelope distorts, so μ = 1 is the practical maximum.` },
 { h: 'Part two · Section 2.1 — Demodulation, time domain' },
 { r: '1', q: 'Coherent demodulation: φ at minimum (0°), carrier wired to the auxiliary carrier input. Why?', go: [6, 0],
   a: 'Coherent (synchronous) detection multiplies s(t) by a local carrier that must have <b>exactly the same frequency and phase</b> as the transmitter carrier. In the lab we simply take it from the transmitter by a wire — the ideal case of a perfectly synchronised receiver.' },
 { r: '1', q: 'Plot m(t) and the demodulated signal before and after the output filter. Why is the filter needed? Prove it mathematically.', go: [6, 0],
   a: 'Before the filter: s(t)·cos ω<sub>c</sub>t = A<sub>c</sub>[1 + k m(t)]·cos²ω<sub>c</sub>t = <b>½A<sub>c</sub>[1 + k m(t)]</b> + ½A<sub>c</sub>[1 + k m(t)]·cos 2ω<sub>c</sub>t.<br>The first term is the message (plus DC); the second sits around <b>2f<sub>c</sub></b>. The scope shows the message with a fast ripple at 2f<sub>c</sub> riding on it. The 3.4 kHz low-pass filter removes the 2f<sub>c</sub> term and leaves the message — with the switch “Probe after filter” you see a clean sine with the small filter delay.' },
 { r: '2', q: 'Non-coherent demodulation: change the phase φ. Conclusion? When does the output disappear?', go: [7, 3],
   t: { cols: ['φ', 'cos φ', 'V(0°)·|cos φ|', 'Output V<sub>ss</sub> bench'],
     rows: [0, 45, 60, 90, 135, 180].map((ph, i) => [`${ph}°`, fx(Math.cos(ph * Math.PI / 180), 3), () => { B.go(7, { v: 0 }); const v0 = B.vss('b'); return fx(v0 * Math.abs(Math.cos(ph * Math.PI / 180)), 2) + ' V'; }, () => { B.go(7, { v: i }); return fx(B.vss('b'), 2) + ' V'; }]),
     note: 'The output is multiplied by <b>cos φ</b>: s(t)·cos(ω<sub>c</sub>t + φ) → ½A<sub>c</sub>k m(t)·cos φ after the filter. It falls as φ grows, <b>disappears completely at φ = 90°</b> (quadrature), and comes back inverted towards 180°. This is the problem of coherent detection: the receiver carrier must be phase-locked.' } },
 { h: 'Section 2.2 — Demodulation, frequency domain' },
 { r: '1–2', q: 'Spectrum of the message with the demodulated signal (coherent and non-coherent). Does the demodulated line disappear?', go: [7, 3],
   a: 'Coherent: the demodulated line sits at the same 2 kHz as the message line. Non-coherent: the line stays at 2 kHz but its height follows |cos φ| — it <b>vanishes at φ = 90°</b> and grows back towards 180° (the FFT shows magnitude, so the 180° sign inversion is not visible, only in the time domain).' },
];

/* ================================ EXPERIMENT 2 ================================ */
SH['exp-2'] = [
 { h: 'Part one · Section 1.1 — DSB-SC modulation' },
 { r: 'Time', q: 'CARRIER OFF, m(t) sine 4 V<sub>ss</sub>, 2 kHz. Plot s(t) with m(t) as an envelope. Describe s(t).', go: [0],
   a: 's(t) = m(t)·c(t): the carrier amplitude is <b>proportional to m(t) itself</b>, so the envelope is |m(t)| (both the message and its mirror). At every zero crossing of m(t) the envelope goes to zero and the carrier <b>reverses its phase by 180°</b> — the key visual difference from normal AM. There is no constant carrier.' },
 { r: '1', q: 'f<sub>m</sub> = 1 kHz and 3 kHz.', go: [0, 0], a: 'The “lobes” between zero crossings get longer (1 kHz) or shorter (3 kHz); their height stays the same. The phase reversals happen at every zero crossing, 2f<sub>m</sub> times per second.' },
 { r: '2', q: 'V<sub>ss</sub> = 2 V and 6 V.', go: [0, 2], a: 'The envelope height scales with the message: half the height at 2 V, 1.5× at 6 V. Unlike normal AM there is no over-modulation limit — DSB-SC is linear in m(t) for any amplitude.' },
 { r: 'Freq.', q: 'Spectrum through the LPF (2 kHz), then 3 kHz without the LPF. Observations; upper/lower lines; bandwidth; generalise; power and efficiency.', go: [1, 0],
   a: () => `<b>Only two lines</b>, at ${kHz(CFC() - 2000)} and ${kHz(CFC() + 2000)}, 0.5 V each, and <b>no carrier line</b>. With 3 kHz they move to ${kHz(CFC() - 3000)} / ${kHz(CFC() + 3000)}. Upper line f<sub>c</sub>+f<sub>m</sub> rises, lower f<sub>c</sub>−f<sub>m</sub> falls. B<sub>T</sub> = 2f<sub>m</sub>; in general B<sub>T</sub> = 2W.<br>Power: 2 × 0.5²/2 = <b>0.25 W</b>, all of it in the side bands → <b>η = 100 %</b> (no power wasted in a carrier).` },
 { h: 'Section 1.2 — DSB-SC demodulation' },
 { r: '1', q: 'Coherent demodulation. Why feed the carrier by a wire? Before/after the filter. Why the filter?', go: [2, 0],
   a: 'Same reason as Exp 1: the product detector needs a carrier of the same frequency and phase. s(t)·cos ω<sub>c</sub>t = m(t)cos²ω<sub>c</sub>t = ½m(t) + ½m(t)cos 2ω<sub>c</sub>t; the filter removes the 2f<sub>c</sub> term and leaves ½m(t). Before the filter you see m(t) with 2f<sub>c</sub> ripple (all of it on one side of zero following m), after it a clean sine.' },
 { r: '2', q: 'Non-coherent: vary φ. Conclusion; when does the output disappear?', go: [3, 2],
   a: 'Output = ½m(t)·cos φ: smaller with φ, <b>zero at 90°</b>, inverted at 180°. DSB-SC suffers from the phase problem exactly like the coherent AM receiver — and here there is no carrier to fall back on with an envelope detector.' },
 { h: 'Part two · Section 2.1 — SSB-SC' },
 { r: 'Mod.', q: 'CARRIER OFF — why? Plot s(t) and m(t); describe s(t).', go: [4],
   a: () => `The SSB here is made by filtering DSB-SC through the CH1 lower-sideband filter. CARRIER OFF so that there is no carrier to leak through the non-ideal filter: with the carrier on we would get <b>SSB with residual carrier (SSB-RC)</b>. s(t) is a sinusoid of <b>constant amplitude</b> at f<sub>c</sub> − f<sub>m</sub> = ${kHz(CFC() - 2000)}: a single tone, no visible envelope shape.` },
 { r: '1–2', q: 'f<sub>m</sub> = 1 / 3 kHz; V<sub>ss</sub> = 2 / 6 V.', go: [4, 0],
   a: () => `Changing f<sub>m</sub> changes the <b>frequency</b> of s(t) (${kHz(CFC() - 1000)} and ${kHz(CFC() - 3000)}); changing V<sub>ss</sub> changes its <b>amplitude</b> (0.25 V, 0.75 V). The message information is carried as a frequency offset and an amplitude.` },
 { r: 'Freq.', q: 'SSB spectrum: observations, upper/lower lines, bandwidth, generalise.', go: [4, 4],
   a: () => `One line only at ${kHz(CFC() - 2000)} (0.5 V); the upper side line is filtered away. As f<sub>m</sub> increases the line moves further down. <b>B<sub>T</sub> = f<sub>m</sub> = W</b> — half of DSB. For a general message the spectrum is the message spectrum shifted and mirrored below f<sub>c</sub>.` },
 { h: 'Section 2.2.2 — SSB demodulation' },
 { r: '1–2', q: 'Coherent and non-coherent demodulation of SSB.', go: [5, 0],
   a: 'Coherent: the 2 kHz message comes back (amplitude ½ of the DSB case because only one side band carries power). Non-coherent: here the amplitude does <b>not</b> vanish — a phase error φ in SSB turns into a <b>phase shift of the output by φ</b> (cos(ω<sub>m</sub>t + φ)), not an amplitude loss. For speech this is hardly audible, so SSB is less sensitive to the carrier phase than DSB.' },
 { r: '3', q: 'PLL coherent demodulation with the pilot tone (square carrier). Pilot vs recovered carrier — the same? Demodulation success?', go: [6, 0],
   a: () => `The transmitter adds a weak pilot (−30 dB ≈ 63 mV) at f<sub>c</sub>. The receiver PLL locks to it (<b>LOCK LED lit</b>) and outputs a full 2 V square carrier with the <b>same frequency and phase</b> as the pilot — yes, the same apart from amplitude. Demodulation then <b>succeeds</b>: the 2 kHz message is recovered. Remove the pilot and the PLL runs free about 380 Hz off; the output tone is shifted and drifts — this is why the pilot is needed.` },
];

/* ================================ EXPERIMENT 3 ================================ */
SH['exp-3'] = [
 { h: 'Part 1 — DSB-SC with noise in time and frequency' },
 { r: '4–7', q: 'DSB-SC (2 kHz, 4 V<sub>ss</sub>) into the noise channel; noise 0, −12, −30 dB; input and output of the channel.', go: [0, 3],
   a: () => `Noise rms in this simulator: 0 dB = 500 mV, −12 dB = ${f2(NOISE_RMS['-12'] * 1000, 0)} mV, −30 dB = ${f2(NOISE_RMS['-30'] * 1000, 0)} mV. At −30 dB the DSB signal is almost clean; at −12 dB fuzz rides on it but the shape is clear; at 0 dB (noise rms comparable to the 0.7 V rms of s(t)) the envelope is buried.` },
 { r: '8', q: 'Same signals in the spectrum (0–50 kHz).', go: [1, 3],
   a: 'The two side lines stay where they are; the noise appears as a <b>flat carpet</b> under them up to the channel bandwidth (≈ 46 kHz). Each 6 dB less attenuation raises the carpet by 6 dB. Noise is random, so its spectrum has no lines.' },
 { h: 'Part 2 — Power of the modulated and demodulated signals (Table 1)' },
 { r: '1–15', q: 'Noise OFF. P<sub>DSB</sub>, P<sub>SSB</sub> from the modulated spectrum; P<sub>DeM</sub> from the demodulated amplitude.', go: [2, 0],
   t: { cols: ['Quantity', 'Formula', 'Theory', 'Bench'],
     rows: [
      ['DSB modulated', 'two lines × A²/2', '0.250 W', () => { B.go(2, { v: 0 }); const a = B.peak('a', fc_() - 2) , b = B.peak('a', fc_() + 2); return fx(a * a / 2 + b * b / 2, 3) + ' W'; }],
      ['DSB demodulated', 'A²/2', '0.500 W', () => { B.go(2, { v: 0 }); const a = B.peak('b', 2); return fx(a * a / 2, 3) + ' W'; }],
      ['SSB modulated', 'one line A²/2', '0.125 W', () => { B.go(2, { v: 1 }); const a = B.peak('a', fc_() - 2); return fx(a * a / 2, 3) + ' W'; }],
      ['SSB demodulated', 'A²/2', '0.125 W', () => { B.go(2, { v: 1 }); const a = B.peak('b', 2); return fx(a * a / 2, 3) + ' W'; }],
     ],
     note: 'All powers are on a 1 Ω reference. DSB puts two 0.5 V lines on the channel (0.25 W) and demodulates to a 1 V tone (0.5 W). SSB puts one line (0.125 W) and demodulates to 0.5 V (0.125 W).' } },
 { h: 'Part 3 — Noise power and SNR (Tables 1 and 2)' },
 { r: '3–e', q: 'Noise 0 dB, signal disconnected. Noise power on the channel (N) and after the LPF (N<sub>LPF</sub>); SNR₁, SNR₂ and the figure of merit γ.', go: [3, 0],
   a: () => { const s2 = NOISE_RMS['0'] ** 2, Wb = 3400, Bn = NOISE_BW, n1d = s2 * 2 * Wb / Bn, n1s = s2 * Wb / Bn, n2d = AC * AC * s2 * Wb / (2 * Bn), n2s = n2d / 2;
     return `Manual method: N = (A<sub>n</sub>²/2)·(BW/Δf) with A<sub>n</sub> the average noise line and Δf the line spacing. Equivalent closed form used here: N = σ²·(band / channel bandwidth), σ = 0.5 V, channel ≈ 46.2 kHz.<br>
     <table class="xt"><tr><th></th><th>DSB</th><th>SSB</th></tr>
     <tr><th>Modulated signal power</th><td>0.250 W</td><td>0.125 W</td></tr><tr><th>Demodulated signal power</th><td>0.500 W</td><td>0.125 W</td></tr>
     <tr><th>Modulated noise power (2W / W band)</th><td>${fx(n1d * 1000, 1)} mW</td><td>${fx(n1s * 1000, 1)} mW</td></tr><tr><th>Demodulated noise power</th><td>${fx(n2d * 1000, 1)} mW</td><td>${fx(n2s * 1000, 1)} mW</td></tr>
     <tr><th>SNR₁ = P<sub>mod</sub>/N</th><td>${fx(0.25 / n1d, 2)} (${fx(10 * Math.log10(0.25 / n1d), 1)} dB)</td><td>${fx(0.125 / n1s, 2)} (${fx(10 * Math.log10(0.125 / n1s), 1)} dB)</td></tr>
     <tr><th>SNR₂ = P<sub>DeM</sub>/N<sub>LPF</sub></th><td>${fx(0.5 / n2d, 2)} (${fx(10 * Math.log10(0.5 / n2d), 1)} dB)</td><td>${fx(0.125 / n2s, 2)} (${fx(10 * Math.log10(0.125 / n2s), 1)} dB)</td></tr>
     <tr><th>Figure of merit γ = SNR₂/SNR₁</th><td><b>2</b> (+3 dB)</td><td><b>1</b> (0 dB)</td></tr></table>
     <b>Compare DSB and SSB:</b> coherent DSB doubles the SNR because the two side bands add <i>coherently</i> (amplitudes) while the noise of the two bands adds only in power. SSB has no such gain but uses half the bandwidth and half the noise. For the same transmitted power and message bandwidth, both give the same output SNR.<br>
     <b>Ideal vs practical:</b> ideally γ<sub>DSB</sub> = 2, γ<sub>SSB</sub> = 1. In the lab the noise is random, so single FFT readings scatter by ±20–30 %; average several spectra and read the mean level of the carpet. Non-ideal filters (slopes instead of brick walls) also let a little extra noise through.`; } },
];

/* ================================ EXPERIMENT 4 ================================ */
SH['exp-4'] = [
 { h: 'Part 1 · Section 1 — FM in the time domain' },
 { r: '1.1', q: 'Sine 20 V<sub>ss</sub>, 1 kHz, carrier knob at minimum. Does the frequency change with the message amplitude? Explain.', go: [0],
   a: () => `Yes. With the knob at minimum f<sub>c</sub> ≈ ${kHz(fmFc({ p: { knob: 0 } }))}. The instantaneous frequency is f<sub>i</sub> = f<sub>c</sub> + k<sub>f</sub>m(t): where m(t) is at +10 V the oscillations are <b>crowded</b> (${kHz(fmFc({ p: { knob: 0 } }) + 2000)}), where it is at −10 V they are <b>stretched</b> (${kHz(fmFc({ p: { knob: 0 } }) - 2000)}). The amplitude stays constant — the information is in the zero-crossing spacing.` },
 { h: 'Section 2 — Frequency domain' },
 { r: '2.1', q: 'Message V<sub>ss</sub> = 0: why is s(t) the carrier alone? Prove by equation, then tune the carrier to 20 kHz.', go: [1],
   a: 's(t) = A<sub>c</sub> cos(2πf<sub>c</sub>t + 2πk<sub>f</sub>∫m(τ)dτ). With m = 0 the integral is 0 → <b>s(t) = A<sub>c</sub> cos 2πf<sub>c</sub>t</b>, a single line at f<sub>c</sub>. Turn the carrier knob until that line sits exactly on 20.00 kHz (the step checks it for you).' },
 { r: '2.2', q: 'What happens if the message is constant? Fill the k<sub>f</sub> table (DC −10 … +10 V).', go: [2, 0],
   t: { cols: ['Message (V)', 'f<sub>c</sub> theory (kHz)', 'f<sub>c</sub> bench (kHz)'],
     rows: [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10].map((v, i) => [String(v), fx(20 + KF * v / 1000, 3), () => { B.go(2, { v: i }); return fx(B.pf('a', 10, 30), 3); }]),
     fit: r => { const xs = [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10], ys = r.map(x => +x); const [k] = linfit(xs, ys); return `Straight-line fit: <b>k<sub>f</sub> = ${fx(k * 1000, 1)} Hz/V</b> (theory ${KF} Hz/V). Frequency deviation for 10 V: Δf = k<sub>f</sub>·A<sub>m</sub> = <b>${fx(k * 10000, 0)} Hz</b>.`; },
     note: 'A constant message simply <b>moves the carrier</b> to f<sub>c</sub> + k<sub>f</sub>·V: a single line at a shifted frequency (no side lines). That is how the table is measured.' } },
 { r: '2.3.1', q: 'Spectrum for a sine message 20 V<sub>ss</sub> at 3000 Hz and at 200 Hz. Compare.', go: [3, 0],
   a: () => { const b1 = KF * 10 / 3000, b2 = KF * 10 / 200; return `<b>3000 Hz:</b> β = Δf/f<sub>m</sub> = 2000/3000 = ${f2(b1, 3)} (narrow-band FM). Lines spaced 3 kHz: carrier ${f2(AC * Math.abs(besselJ(0, b1)), 3)} V, first pair ${f2(AC * Math.abs(besselJ(1, b1)), 3)} V, second pair ${f2(AC * Math.abs(besselJ(2, b1)), 3)} V. Carson B = 2(Δf + f<sub>m</sub>) = 10 kHz.<br>
     <b>200 Hz:</b> β = 10 (wide-band FM). Many lines spaced only 200 Hz, filling ≈ 18–22 kHz; the carrier line is small (${f2(AC * Math.abs(besselJ(0, b2)), 3)} V). Carson B = 2(2000 + 200) = 4.4 kHz.<br>Lower f<sub>m</sub> → larger β → more, denser lines but a bandwidth that tends to 2Δf.`; } },
 { r: '2.3.2', q: 'Square message 20 V<sub>ss</sub>, 50 %, 200 Hz. Compare with the sine.', go: [4],
   a: 'The square wave keeps the frequency at only two values for half the time each: <b>18 kHz and 22 kHz</b>. The spectrum therefore shows <b>two clusters</b> around 18 and 22 kHz (lines spaced 200 Hz), with little in between — like FSK. The sine message spreads the lines more evenly across 18–22 kHz with peaks near the edges (where the sine spends most time).' },
 { r: '2.4.1', q: 'f<sub>m</sub> = 100 Hz: amplitudes that zero the carrier (β = 2.4048, 5.5201, 8.6537). Measure the 1st carrier decay.', go: [5, 0],
   t: { cols: ['β', 'A<sub>m</sub> = β·f<sub>m</sub>/k<sub>f</sub> (V)', 'V<sub>ss</sub> to set', 'Carrier line on the bench'],
     rows: [2.4048, 5.5201, 8.6537].map((b, i) => [String(b), fx(b * 100 / KF, 3), fx(2 * b * 100 / KF, 3) + ' V', () => { B.go(5, { v: i }); return fx(B.peak('a', 20, 0.02) * 1000, 1) + ' mV (≈ 0)'; }]),
     note: 'At these amplitudes the carrier line disappears (J₀(β) = 0) while the side lines remain. The measured first decay agrees with theory: the zeros of J₀ are a fixed property of the Bessel function, so the measurement also checks k<sub>f</sub>.' } },
 { r: '2.4.2', q: 'A<sub>m</sub> = 10 V: frequencies that zero the carrier. Measure the 1st decay.', go: [6, 0],
   t: { cols: ['β', 'f<sub>m</sub> = k<sub>f</sub>A<sub>m</sub>/β (Hz)', 'Carrier line on the bench'],
     rows: [2.4048, 5.5201, 8.6537].map((b, i) => [String(b), fx(KF * 10 / b, 1), () => { B.go(6, { v: i }); return fx(B.peak('a', 20, 0.02) * 1000, 1) + ' mV (≈ 0)'; }]),
     note: 'Reducing f<sub>m</sub> slowly from 1 kHz, the carrier first vanishes at ≈ 832 Hz, then at 362 Hz and 231 Hz. Conclusion: β = Δf/f<sub>m</sub> can be changed with either the amplitude or the frequency — the carrier nulls depend only on β.' } },
 { h: 'Part 2 — FM demodulation' },
 { r: 'S1', q: 'Sine 10 V<sub>ss</sub>, 500 Hz, loop filter τ2. Does the PLL demodulator work for FM?', go: [7],
   a: 'Yes. The PLL tracks the instantaneous frequency; its control voltage is (f<sub>i</sub> − f<sub>c</sub>)/k<sub>f</sub> = m(t). The output is the 500 Hz sine again (with a small loop-filter delay), and the <b>LOCK LED</b> on the demodulator is lit.' },
 { r: '2.1', q: 'Loop filters τ1 and τ2 WITHOUT pre-emphasis: A<sub>d</sub> for 500 … 4000 Hz (V<sub>ss</sub> = 4 V).', go: [8, 0],
   t: { cols: ['f<sub>m</sub> (Hz)', 'τ1 theory (V)', 'τ1 bench (V)', 'τ2 theory (V)', 'τ2 bench (V)'],
     rows: [500, 1000, 1500, 2000, 3000, 4000].map((f, i) => [String(f), fx(loopTh(f, 't1', 2), 3), () => { B.go(8, { v: 2 * i }); return fx(B.peak('b', f / 1000, 0.05), 3); }, fx(loopTh(f, 't2', 2), 3), () => { B.go(8, { v: 2 * i + 1 }); return fx(B.peak('b', f / 1000, 0.05), 3); }]),
     chart: { x: [500, 1000, 1500, 2000, 3000, 4000], series: [[1, 'τ1'], [3, 'τ2']], div: 2, y: 'A<sub>d</sub>/A<sub>m</sub>' } } },
 { r: '2.2', q: 'Loop filters τ1 and τ2 WITH pre-emphasis.', go: [9, 0],
   t: { cols: ['f<sub>m</sub> (Hz)', 'τ1 theory (V)', 'τ1 bench (V)', 'τ2 theory (V)', 'τ2 bench (V)'],
     rows: [500, 1000, 1500, 2000, 3000, 4000].map((f, i) => [String(f), fx(loopTh(f, 't1', 2, true), 3), () => { B.go(9, { v: 2 * i }); return fx(B.peak('b', f / 1000, 0.05), 3); }, fx(loopTh(f, 't2', 2, true), 3), () => { B.go(9, { v: 2 * i + 1 }); return fx(B.peak('b', f / 1000, 0.05), 3); }]),
     chart: { x: [500, 1000, 1500, 2000, 3000, 4000], series: [[1, 'τ1'], [3, 'τ2']], div: 2, y: 'A<sub>d</sub>/A<sub>m</sub>' } } },
 { r: 'Q', q: 'Different characteristics of the two loop filters? How does pre-emphasis affect them?',
   a: '<b>τ1</b> is a narrow loop filter (≈ 1.2 kHz) with a resonance peak: A<sub>d</sub> rises a little near 1 kHz, then falls fast — good noise rejection but limited message bandwidth. <b>τ2</b> is wide (≈ 3.5 kHz) and flat: it passes the whole 0.3–3.4 kHz speech band almost unchanged. <b>Pre-emphasis</b> boosts the high message frequencies before the modulator (a shelf: ≈ ×1 at low f, rising above ≈ 1 kHz), so the demodulated curve <b>rises</b> with f<sub>m</sub> instead of staying flat; in a real link a matching <b>de-emphasis</b> after the demodulator restores a flat response and cuts the high-frequency noise, which in FM grows with frequency.' },
];

/* ================================ EXPERIMENT 5 ================================ */
SH['exp-5'] = [
 { h: 'Part 1 · Section 1 — PM in the time domain' },
 { r: '1.1', q: 'Sine 2 V<sub>ss</sub>, 1 kHz, carrier ≈ 20 kHz. Does the phase change with the message amplitude? Explain.', go: [0],
   a: () => `Yes. s(t) = A<sub>c</sub> cos(2πf<sub>c</sub>t + k<sub>p</sub>m(t)): the phase is shifted in proportion to m(t), up to ±k<sub>p</sub>A<sub>m</sub> = ±${f2(KP * 180 / Math.PI, 0)}° here. The oscillations are pushed ahead where m(t) > 0 and held back where m(t) < 0. Because the phase changes fastest at the zero crossings of m(t), that is where the frequency deviates most (f<sub>i</sub> = f<sub>c</sub> + (k<sub>p</sub>/2π)·dm/dt).` },
 { h: 'Section 2 — Frequency domain' },
 { r: '2.1', q: 'Modulator characteristic k<sub>p</sub>: DC from −1 to +1 V, time shift Δt between the FM and PM outputs.', go: [1, 0],
   t: { cols: ['DC (V)', 'Δt theory (µs)', 'Δt bench (µs)'],
     rows: [-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1].map((v, i) => [String(v), fx(KP * v / (TAU * FC) * 1e6, 2), () => { B.go(1, { v: i, cas: { T: 2, dt: 2.5 } }); return fx(-B.shift(FC), 2); }]),
     fit: r => { const xs = [-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1], [k] = linfit(xs, r.map(Number)); return `Fit: Δt/V = ${fx(k, 2)} µs/V → Δθ = Δt·f<sub>c</sub>·360° → <b>k<sub>p</sub> = ${fx(k * 1e-6 * FC * 360, 1)} °/V</b> (theory ${f2(KP * 180 / Math.PI, 0)} °/V).`; },
     note: 'The FM output is the unmodulated reference here (no FM input). A DC voltage on the PM input shifts the PM carrier by a constant time Δt; Δθ = 360°·Δt/T<sub>c</sub>.' } },
 { r: '2.2', q: 'Spectrum for 2 V<sub>ss</sub> at 3000 Hz and 200 Hz. Compare; how does it differ from FM?', go: [2, 0],
   a: () => { const b = KP; return `In PM, β = k<sub>p</sub>A<sub>m</sub> = ${f2(b, 3)} rad <b>for both frequencies</b> — it does not depend on f<sub>m</sub>. So both spectra have the <b>same line heights</b> (carrier ${f2(AC * Math.abs(besselJ(0, b)), 3)} V, first pair ${f2(AC * Math.abs(besselJ(1, b)), 3)} V, second pair ${f2(AC * Math.abs(besselJ(2, b)), 3)} V); only the spacing changes (3 kHz vs 200 Hz) and with it the bandwidth (Carson 2(β+1)f<sub>m</sub> = ${f2(2 * (b + 1) * 3, 1)} kHz vs ${f2(2 * (b + 1) * 0.2, 2)} kHz).<br><b>FM differs:</b> there β = Δf/f<sub>m</sub>, so lowering f<sub>m</sub> raises β, multiplies the number of lines and keeps the bandwidth near 2Δf. In PM the bandwidth shrinks proportionally with f<sub>m</sub>.`; } },
 { h: 'Part 2 — PM demodulation' },
 { r: 'S1', q: 'Sine 2 V<sub>ss</sub>, 500 Hz, τ2. Does the PLL demodulator work for PM?', go: [3],
   a: () => `It recovers a signal, but the PLL measures <b>frequency</b>, and the frequency of a PM wave is (k<sub>p</sub>/2π)·dm/dt. The output is therefore the <b>derivative</b> of m(t): a cosine instead of a sine (90° ahead) whose amplitude grows with f<sub>m</sub>: A<sub>d</sub> = A<sub>m</sub>·k<sub>p</sub>·f<sub>m</sub>/k<sub>f</sub> = ${f2(1 * KP * 500 / KF, 2)} V at 500 Hz. Following it with an integrator would give m(t) back exactly.` },
 { r: '2.1', q: 'Loop filters τ1 and τ2 (V<sub>ss</sub> = 2 V): A<sub>d</sub> for 500 … 4000 Hz. Differences between the filters?', go: [4, 0],
   t: { cols: ['f<sub>m</sub> (Hz)', 'τ1 theory (V)', 'τ1 bench (V)', 'τ2 theory (V)', 'τ2 bench (V)'],
     rows: [500, 1000, 1500, 2000, 3000, 4000].map((f, i) => [String(f), fx(loopTh(f, 't1', 1, false, true), 3), () => { B.go(4, { v: 2 * i }); return fx(B.peak('b', f / 1000, 0.05), 3); }, fx(loopTh(f, 't2', 1, false, true), 3), () => { B.go(4, { v: 2 * i + 1 }); return fx(B.peak('b', f / 1000, 0.05), 3); }]),
     chart: { x: [500, 1000, 1500, 2000, 3000, 4000], series: [[1, 'τ1'], [3, 'τ2']], div: 1, y: 'A<sub>d</sub>/A<sub>m</sub>' },
     note: 'A<sub>d</sub> <b>rises with f<sub>m</sub></b> (the derivative effect), shaped by the loop filter: τ1 peaks and then rolls off above ≈ 1.2 kHz, τ2 keeps rising up to its ≈ 3.5 kHz corner. Above ≈ 1.4 kHz (τ2) the linear theory exceeds the ±12 V output rail, so the output <b>clips</b> — the table then gives the fundamental of the clipped wave, exactly as a real demodulator saturates.' } },
];

/* ================================ EXPERIMENT 6 ================================ */
SH['exp-6'] = [
 { h: 'Part 1 — Pulse train in time and frequency' },
 { r: '1–4', q: 'Pulse train 1 kHz, 10 V, 10 %: time and spectrum. Where are the zero crossings of the envelope?', go: [0, 1],
   a: 'Lines at every multiple of f<sub>0</sub> = 1 kHz; DC = A·d = 1 V; line n has height 2Ad·|sinc(nd)|. The envelope is a sinc whose zeros fall at <b>f = k/τ = k·f<sub>0</sub>/d</b>: for 10 % at <b>10, 20, 30 kHz…</b>' },
 { r: 'Table', q: 'Zero crossing for duty 20, 30, 40, 50, 90 %.', go: [0, 3],
   t: { cols: ['Duty', 'First zero 1/τ (kHz)', 'Line there on the bench', 'Line at f<sub>0</sub> theory / bench (V)'],
     rows: [[20, 3], [30, 4], [40, 5], [50, 6], [90, 7]].map(([d, vi]) => [`${d} %`, fx(100 / d, 3), () => { B.go(0, { v: vi }); const z = 100 / d; return Math.abs(z - Math.round(z)) < 1e-6 ? fx(B.peak('a', z, 0.03), 3) + ' V (zero)' : 'between lines (no line exactly there)'; }, () => { B.go(0, { v: vi }); const t = 20 * d / 100 * Math.abs(Math.sin(Math.PI * d / 100) / (Math.PI * d / 100)); return `${fx(t, 3)} / ${fx(B.peak('a', 1, 0.05), 3)}`; }]),
     note: 'Example to talk about: 20 % → τ = 0.2 ms → zeros at 5, 10, 15 kHz; the 5th, 10th… harmonics vanish. 50 % → zeros at 2, 4, 6 kHz: all even harmonics vanish (square wave). 90 % → first zero at 1.11 kHz, between lines; the spectrum is the 10 % one mirrored (only DC differs).' } },
 { r: '5–6', q: 'Why do pulse trains need large bandwidth? Structure of the spectrum and its envelope?',
   a: 'A pulse train has sharp edges; short pulses (small τ) put energy up to ≈ 1/τ and beyond, so the needed bandwidth is of the order of <b>1/τ</b> — much larger than the repetition rate. Structure: discrete lines at n·f<sub>0</sub> (because the signal is periodic), with amplitudes following the <b>sinc envelope</b> 2Ad·sinc(nfτ) — the Fourier transform of a single pulse. Narrower pulses → wider sinc, more lines needed.' },
 { h: 'Part 2 — PAM characteristics' },
 { r: '1–9', q: 'Adjust the sampling clock to 5 kHz (FFT of the clock: fundamental at 5 kHz, 3rd at 15 kHz).', go: [1],
   a: 'Turn f<sub>P</sub> down from maximum until the fundamental line is on 5.00 kHz. With the duty at maximum (50 %) only odd harmonics appear (5, 15, 25 kHz) — a quick check that both settings are right.' },
 { r: 'Filter', q: 'Channel filter CH1 at 500 Hz, 10 V<sub>ss</sub>: what is its gain?', go: [2],
   t: { cols: ['Quantity', 'Bench'], rows: [['Input V<sub>ss</sub>', () => { B.go(2); return fx(B.vss('a'), 2) + ' V'; }], ['Output V<sub>ss</sub>', () => { B.go(2); return fx(B.vss('b'), 2) + ' V'; }], ['Gain', () => { B.go(2); return fx(B.vss('b') / B.vss('a'), 3) + ` (${fx(20 * Math.log10(B.vss('b') / B.vss('a')), 2)} dB)`; }]],
     note: '500 Hz is deep inside the 3.4 kHz pass band: the gain is ≈ 1 (0 dB) with only a small phase lag.' } },
 { r: 'PAM1', q: 'PAM1 (natural sampling) in time: duty max, then min. Spectrum; f<sub>m</sub> 1 / 2 kHz; duty 10 / 30 %.', go: [3, 0],
   a: 'Time: the PAM1 output is the message “cut into slices” — during each clock pulse it <b>follows</b> the message (natural sampling, tops are curved), between pulses it is 0. Min duty → thin needles. Spectrum: the message line at f<sub>m</sub> (height d·A<sub>m</sub>), plus copies of the message around every clock harmonic: f<sub>P</sub> ± f<sub>m</sub>, 2f<sub>P</sub> ± f<sub>m</sub>…, weighted by the sinc of the duty cycle. Raising f<sub>m</sub> to 1 / 2 kHz moves the side lines away from n·f<sub>P</sub>. Lower duty → all lines shrink (less energy) but the sinc envelope widens.' },
 { r: 'PAM2', q: 'PAM2 (flat-top / sample-and-hold) in time and spectrum.', go: [4, 0],
   a: 'PAM2 holds the sampled value <b>flat</b> during the pulse (flat-top sampling). The spectrum looks like PAM1 but every line is additionally multiplied by sinc(fτ) — the <b>aperture effect</b>: higher message frequencies are slightly attenuated. With short pulses the difference from PAM1 is very small.' },
 { h: 'Part 3 — PAM demodulation' },
 { r: '1–7', q: 'Message and demodulated output (PAM1 → demodulator filter CH1); duty 10 and 30 %.', go: [5, 0],
   t: { cols: ['Duty', '2·d·A<sub>m</sub> theory (V)', 'Line at f<sub>m</sub> on the bench (V)'],
     rows: [[50, 0], [30, 1], [10, 2]].map(([d, vi]) => [`${d} %`, fx(2 * d / 100 * 5, 2), () => { B.go(5, { v: vi }); return fx(B.peak('b', P('fg1.f') / 1000, 0.05), 3); }]),
     note: 'The reconstruction low-pass filter keeps only the baseband part of the PAM signal, d·m(t), and the receiver filter has gain 2 → amplitude 2·d·A<sub>m</sub>. The shape is the message; only the amplitude scales with the duty. For an exact copy the filter gain would have to be 1/d.' } },
 { h: 'Part 4 — Aliasing' },
 { r: '1–9', q: 'f<sub>P</sub> = 5 kHz, 50 %, message 3 kHz 5 V<sub>ss</sub>: PAM1 and demodulated output in time and frequency.', go: [6, 2],
   a: 'Nyquist requires f<sub>P</sub> ≥ 2f<sub>m</sub> = 6 kHz; 5 kHz is too low. The lower side line of the first clock harmonic falls at f<sub>P</sub> − f<sub>m</sub> = <b>2 kHz</b>, inside the 3.4 kHz reconstruction filter. The output therefore contains the 3 kHz message <b>plus a 2 kHz alias</b>; in time the wave beats and looks distorted, and the alias cannot be removed afterwards.' },
 { h: 'Part 5 — PAM time multiplex' },
 { r: '1–10', q: 'Triangle 200 Hz 5 V<sub>ss</sub> on CH1, sine 300 Hz 10 V<sub>ss</sub> on CH2; line signal and both outputs.', go: [7, 0],
   a: 'The line carries interleaved samples: pulses from CH1 and CH2 alternate in time, each channel in its own slot. The demodulator re-distributes them with the same clock; each filter recovers its own message (triangle on output 1, sine on output 2).' },
 { r: 'Δt', q: 'Cross-talk as the time shift Δt changes (then the triangle at 10 V<sub>ss</sub>).', go: [7, 3],
   a: 'With Δt correct each output samples only its own slot. As Δt shifts, part of the other channel’s pulses fall into the window: output 1 shows a little 300 Hz sine, output 2 a little 200 Hz triangle — <b>cross-talk</b>, visible as extra lines in the spectrum. At half a slot both channels mix equally; at a full slot the channels are swapped.' },
];

/* ================================ EXPERIMENT 7 ================================ */
SH['exp-7'] = [
 { h: 'Part One — Linear quantization (L = 2⁸)' },
 { r: '1–7', q: 'Linear/linear, all 8 bits, DC swept −10 → +10 V. Characteristic curve.', go: [0],
   a: 'A <b>uniform staircase</b>: 256 levels over 20 V, step Δ = 20/256 = <b>78.1 mV</b>. Each output level is the middle of its interval (mid-rise), so the error stays within ±Δ/2 = ±39 mV. At this zoom the staircase looks like a straight 45° line.' },
 { h: 'Part Two — Non-linear quantization' },
 { r: '1–3', q: 'Non-linear/non-linear: characteristic.', go: [1],
   a: 'Overall still a straight line (compressor followed by the matching expander), but the steps are <b>fine near 0 V and coarse near ±10 V</b> (μ-law companding, μ = 255). Small signals get better resolution, large signals worse — the relative (percentage) error stays roughly constant.' },
 { h: 'Part Three — Compressor / Expander' },
 { r: '1–4', q: 'Compressor: modulator non-linear, demodulator linear. Expander: modulator linear, demodulator non-linear.', go: [2, 0],
   a: 'Compressor: a <b>logarithmic-like curve</b> — steep around 0 V, flattening towards ±10 V: y = sgn(x)·ln(1 + μ|x|)/ln(1 + μ). Expander: the <b>inverse</b> — flat around 0 V and steep at the ends (exponential). Cascading both gives the straight line of Part Two.' },
 { h: 'Part Four — Resolution 8 → 5 bits' },
 { r: '1–9', q: 'Switch off the 3 LSBs. Linear–linear, NL–NL, linear–NL, NL–linear. Discuss 8 vs 5 bits.', go: [3, 0],
   a: '5 bits = sign + 4 magnitude bits → 32 levels, step Δ = 8 × 78.1 = <b>625 mV</b> (linear): a clearly visible coarse staircase, error up to ±312 mV. Non-linear 5 bits: big steps at the ends, small near zero. Mixed cases show the compressor or expander curve as a coarse staircase. More bits → smaller steps → less quantization error (each extra bit halves Δ, +6 dB SQNR).' },
 { h: 'Part Five — Encoding' },
 { r: '1–7', q: 'Linear, 8 bits, CH2 shown on the demodulator LEDs. Fill the table (input, output, bit pattern).', go: [4, 0],
   t: { cols: ['Input UA1', 'Output theory', 'Output bench', 'Bit pattern S·MSB…LSB'],
     rows: [-9, -7, -5, -3, -1, 0, 1, 3, 5, 7, 9].map((v, i) => { const D = 10 / 128, n = Math.min(127, Math.floor(Math.abs(v) / D)), out = (v >= 0 ? 1 : -1) * (n + 0.5) * D; return [`${v} V`, fx(out, 3) + ' V', () => { B.go(4, { v: i }); return fx(B.mean('b'), 3) + ' V'; }, () => { B.go(4, { v: i }); const o = B.mean('b'); return `<code>${bitsOf(o)}</code>`; }]; }),
     note: 'Bit pattern from the bench output level. Encoding: <b>sign–magnitude (folded binary)</b>. The first bit is the polarity: 1 for positive, 0 for negative. The remaining 7 bits give the magnitude |v|/Δ, so +V and −V have the same 7 low bits and differ only in the sign bit. Example: +5 V → 1 1000000, −5 V → 0 1000000.' } },
];

/* ================================ EXPERIMENT 8 ================================ */
SH['exp-8'] = [
 { h: 'Part One — PCM transmission with TDM' },
 { r: '1–13', q: 'Sine 300 Hz 10 V<sub>ss</sub> on CH1, triangle 200 Hz 5 V<sub>ss</sub> on CH2: input vs PAM demodulator output for each channel. Is communication still proper?', go: [0, 0],
   t: { cols: ['Channel', 'Input V<sub>ss</sub>', 'Recovered V<sub>ss</sub> (bench)'], rows: [['CH1 sine 300 Hz', '10 V', () => { B.go(0, { v: 0 }); return fx(B.vss('b'), 2) + ' V'; }], ['CH2 triangle 200 Hz', '5 V', () => { B.go(0, { v: 1 }); return fx(B.vss('b'), 2) + ' V'; }]],
     note: '<b>Yes</b> — both messages come back with the right shape, frequency and amplitude (within ≈ 2 %: small hold steps and filter ripple). Sampling (TDM), quantization to 8 bits and serial binary transmission over one line do not destroy the messages as long as the sampling rate is above Nyquist and the resolution is high enough.' } },
 { h: 'Part Two — Quantization noise' },
 { r: '2.1', q: 'Triangle 30 Hz 12 V<sub>ss</sub> on both channels, linear, 8 bits; then 5 bits; then 5 bits at 300 Hz. Interpret the three plots.', go: [1, 0],
   a: 'The three plots are input, output and their <b>difference</b> (CASSY computes UA1 − UB1). With 8 bits the difference is a fine <b>sawtooth</b> within ±Δ/2 = ±39 mV — the quantization noise, rms Δ/√12 ≈ 23 mV. With 5 bits Δ = 625 mV: the staircase is visible and the sawtooth grows 8× (rms ≈ 180 mV). At 300 Hz the triangle changes faster, so there are fewer samples per step and the error becomes irregular and larger (sampling/hold error adds to the quantization error). Both channels share the same signal so the output has no gaps; with one input removed, the output shows gaps in the other slot.' },
 { r: '2.2', q: 'Sine 30 Hz 12 V<sub>ss</sub>, non-linear; 8 bits, 5 bits, 5 bits at 300 Hz.', go: [2, 0],
   a: 'With non-linear (μ-law) quantization the error is <b>not uniform</b>: small near the zero crossings (fine steps) and large near the peaks (coarse steps), so the error plot grows with the signal level — a more complicated pattern than the triangle’s sawtooth. 5 bits magnifies it; 300 Hz adds the sampling error.' },
 { h: 'Part Three — DPCM' },
 { r: '1–10', q: 'Switch-on sequence, then probe: predictor (mod.), DPCM output, demod. input, predictor (demod.), PAM output. Then 4, 3, 2 bits.', go: [3, 0],
   a: 'The modulator transmits only the <b>difference</b> between the sample and the predictor’s estimate; the demodulator adds the received differences to the same predictor and rebuilds the signal. Both predictors must start from the same value — hence the switch-on sequence (0 V input while switching both to DPCM). The predictor outputs follow the message as a staircase; the output matches the input. With fewer bits the largest difference that can be sent shrinks: the predictor <b>cannot follow fast changes (slope overload)</b> and the output becomes distorted — at 2 bits strongly. Fewer bits = lower bit rate but worse detection resolution.' },
];

/* ================================ EXPERIMENT 9 ================================ */
const amaxTh = (f, dcdm) => 2 * DM_S * (dcdm ? 6 : 1) / (TAU * f);
SH['exp-9'] = [
 { h: 'Parts 1–2 — Prediction signal X(t)' },
 { r: 'P1', q: 'LDM, sine 100 Hz 1 V<sub>ss</sub>: X(t) at f<sub>CL</sub> = 100 kHz, then 10 kHz.', go: [0, 0],
   a: () => `X(t) is a staircase that follows the message with a fixed step δ = S/f<sub>CL</sub>: <b>${f2(DM_S / 100000 * 1000, 0)} mV at 100 kHz</b> (almost a smooth copy) and <b>${f2(DM_S / 10000 * 1000, 0)} mV at 10 kHz</b> (coarse steps, visible lag on the slopes).` },
 { r: 'P2', q: 'DCDM: same measurements.', go: [1, 0],
   a: 'In DCDM the step size is <b>adapted</b>: when several equal bits follow each other (steep slope) the step grows (here up to 6×); on flat parts it falls back. X(t) follows steep parts better than LDM and stays fine on flat parts.' },
 { h: 'Parts 3–4 — Pulse height' },
 { r: 'P3', q: 'LDM pulse height at the input of ∫2, V<sub>ss</sub> 1 → 7 V. Consequence on the ∫2 input and on X(t)?', go: [2, 0],
   a: 'LDM: the pulses at the input of ∫2 have a <b>constant height</b> whatever V<sub>ss</sub> is (fixed δ). X(t) follows small amplitudes, but from ≈ 3.2 V<sub>ss</sub> at 100 Hz the fixed step can no longer follow the steepest part of the sine: X(t) turns into a triangle — slope overload.' },
 { r: 'P4', q: 'DCDM pulse height: dependent on Sm(t)? Relation with its amplitude?', go: [2, 4],
   a: 'DCDM: the pulse height is <b>dependent</b> on the signal — it grows with the amplitude (more precisely with the slope A·2πf) because runs of equal bits enlarge the step. So the step is roughly proportional to the signal slope, which is why DCDM tracks large signals without overload.' },
 { h: 'Part 5 — Output signals' },
 { r: 'P5', q: 'LDM at 10 kHz: the signal at the ∫2 input vs the DM output.', go: [3],
   a: 'The DM output is a <b>bipolar RZ</b> pulse train (±pulses returning to zero within each clock period) — this is the transmitted signal. The feedback signal at the input of ∫2 is <b>bipolar NRZ</b> (held for the whole clock period) so that the integrator adds exactly one step per clock.' },
 { h: 'Parts 6–7 — Granular noise' },
 { r: 'P6–7', q: 'Pulse train 200 Hz 2 V<sub>ss</sub>: LDM at 10 and 100 kHz, input grounded; then DCDM.', go: [4, 0],
   a: 'On the flat tops of the pulse train X(t) cannot stay still: it toggles one step up and down around the level — <b>granular (idle) noise</b>, amplitude ±δ: 100 mV at 10 kHz, 10 mV at 100 kHz. With the input grounded the same ±δ zig-zag appears at f<sub>CL</sub>/2. DCDM shows the same small granular noise on flat parts (minimum step) but jumps faster at the edges.' },
 { h: 'Parts 8–9 — Slope overload' },
 { r: 'P8–9', q: 'LDM 100 kHz: sine 100 Hz 4 V<sub>ss</sub>, pulse 100 Hz and 300 Hz; DCDM with 9 V<sub>ss</sub>.', go: [5, 0],
   a: () => `LDM can rise at most S = δ·f<sub>CL</sub> = ${DM_S} V/s. A 4 V<sub>ss</sub> 100 Hz sine needs up to 2π·100·2 = 1257 V/s → <b>slope overload</b>: X(t) becomes a triangle on the steep parts. The pulse edges are infinitely steep: X(t) ramps at 1000 V/s and needs 4 ms to cross 4 V — at 300 Hz (1.67 ms half-period) it never reaches the top. DCDM with 9 V<sub>ss</sub> follows because its step grows up to 6×.` },
 { h: 'Part 10 — Dynamic range' },
 { r: 'P10', q: 'A<sub>max</sub> for LDM at 100 … 2000 Hz, and D = 20 log(A<sub>max</sub>/A<sub>min</sub>), A<sub>min</sub> = 20 mV<sub>pp</sub>.', go: [6, 0],
   t: { cols: ['f<sub>m</sub> (Hz)', 'A<sub>max</sub> theory (V<sub>ss</sub>)', 'A<sub>max</sub> bench (V<sub>ss</sub>)', 'D (dB)'],
     rows: [100, 200, 300, 400, 500, 1000, 1500, 2000].map((f, i) => [String(f), fx(amaxTh(f), 3), () => amaxBench(6, f, 'ldm'), fx(20 * Math.log10(amaxTh(f) / 0.02), 1)]),
     chart: { x: [100, 200, 300, 400, 500, 1000, 1500, 2000], series: [[1, 'A<sub>max</sub>']], y: 'A<sub>max</sub> (V<sub>ss</sub>)', logx: true },
     note: 'Bench criterion: V<sub>ss</sub> is raised in 4 % steps until the tracking error |X(t) − S<sub>m</sub>(t)| clearly leaves its granular level — the same “beginning of slope overload” you judge by eye. Theory: A<sub>max</sub> = 2·δ·f<sub>CL</sub>/(2πf) with δ·f<sub>CL</sub> = 1000 V/s. The bench reads a little above theory, more at high f<sub>m</sub> where the onset is gradual; your lab values will scatter the same way. D uses the theory A<sub>max</sub> and A<sub>min</sub> = 20 mV<sub>pp</sub>.' } },
 { r: 'P10', q: 'A<sub>max</sub> for DCDM (plug in DCDM) and D.', go: [6, 0],
   t: { cols: ['f<sub>m</sub> (Hz)', 'A<sub>max</sub> theory (V<sub>ss</sub>)', 'A<sub>max</sub> bench (V<sub>ss</sub>)', 'D (dB)'],
     rows: [100, 200, 300, 400, 500, 1000, 1500, 2000].map(f => [String(f), fx(Math.min(20, amaxTh(f, true)), 3) + (amaxTh(f, true) > 20 ? ' (generator max 20)' : ''), () => amaxBench(6, f, 'dcdm'), fx(20 * Math.log10(Math.min(20, amaxTh(f, true)) / 0.02), 1)]),
     note: 'A<sub>max</sub> = 2S/(2πf) in V<sub>ss</sub>: it falls as 1/f (−20 dB/decade). DCDM handles ≈ 6× larger signals at every frequency (+15.6 dB of dynamic range) at the same clock and the same small granular noise. <b>Conclusion:</b> DCDM has a much better dynamic range; LDM is simpler but overloads early at high frequencies.' } },
 { h: 'Part 11 — Demodulation' },
 { r: 'P11', q: 'LDM and DCDM demodulation: sine 100 Hz 4 V<sub>ss</sub>, pulse 100 Hz and 300 Hz.', go: [7, 0],
   a: 'The demodulator rebuilds X(t) with the same integrator and smooths it with a low-pass filter. The output is the message, but every distortion of X(t) appears too: slope overload with the pulse trains (slow ramps instead of edges, worse at 300 Hz) and the small granular ripple. DCDM gives a visibly better copy of the steep parts.' },
];
/* onset of slope overload: raise V_ss in 4 % steps until the tracking error |X(t) − Sm(t)| clearly exceeds its small-signal (granular) level — the moment the eye sees X(t) turn into a ramp */
function amaxBench(step, f, plug) {
  const w = DMW(plug, 'x'), e = v => { B.go(step, { set: FGs({ wave: 'sine', f, vpp: v, off: 0 }), w, cas: { mode: 'time', T: Math.max(4, 4000 / f), dt: 2.5 } }); return B.err(); };
  if (plug === 'ldm') { const base = Math.max(e(0.05), e(0.08));
    for (let v = 0.08; v <= 20.5; v *= 1.04) { const x = e(Math.min(v, 20)); if (x > 1.8 * base + 0.006) return fx(v / 1.02, 2); if (v >= 20) break; } }
  else { let prev = e(0.05);   /* DCDM: its step grows with the signal by design, so look for the sudden jump of the error (or an error above 25 % of the amplitude) */
    for (let v = 0.053; v <= 20.5; v *= 1.04) { const vv = Math.min(v, 20), x = e(vv); if (x > 1.45 * prev + 0.004 || x > 0.25 * vv / 2 + 0.03) return fx(v / 1.02, 2); prev = Math.max(prev, x * 0.98); if (v >= 20) break; } }
  return '> 20 (no overload)';
}

/* ================================ EXPERIMENT 10 ================================ */
SH['exp-10'] = [
 { h: 'Part 1 — ASK modulation, time domain' },
 { r: '1–9', q: 'Square 1 kHz 10 V<sub>ss</sub>, A_11: message vs MOD IN, MOD IN vs TX OUT. Observations.', go: [0, 0],
   a: 'MOD IN is the message turned into a <b>unipolar</b> 0/5 V square by the input comparator. TX OUT is the 20 kHz carrier switched <b>on (2 V) for “1” and off for “0”</b> — on-off keying, m = 100 %.' },
 { r: '10–11', q: 'A_21 (hard, m = 50 %).', go: [0, 3],
   a: () => `For “0” the carrier is no longer off but reduced to A<sub>0</sub> = ${f2(AC / 3, 2)} V: m = (A<sub>1</sub> − A<sub>0</sub>)/(A<sub>1</sub> + A<sub>0</sub>) = (2 − 0.67)/(2 + 0.67) = <b>0.5</b>.` },
 { r: 'Code', q: 'Coding method used?', a: '<b>Unipolar NRZ</b>: 0 V for “0”, +5 V for “1”, held for the whole bit time.' },
 { r: 'Soft', q: 'A_12 and A_22 (soft keying). Similarities with AM? Hard vs soft (bandwidth).', go: [0, 4],
   a: 'Soft keying shapes the transitions: the carrier amplitude rises and falls <b>gradually</b> instead of jumping. ASK <b>is</b> amplitude modulation with a digital (two-level) message: A_21 is normal AM with m = 50 %, A_11 is AM with m = 100 %.<br><table class="xt"><tr><th>Feature</th><th>Hard</th><th>Soft</th></tr><tr><th>Bandwidth</th><td>wide — side lines decay slowly (sinc)</td><td>narrow — higher side lines decay fast</td></tr><tr><th>Transitions</th><td>abrupt</td><td>smooth</td></tr><tr><th>Detection delay</th><td>shorter</td><td>longer</td></tr></table>' },
 { r: 'Thr.', q: 'Comparator thresholds: DC rising from 0 V (upper) and falling from 2.5 V (lower).', go: [1, 0],
   t: { cols: ['DC input', 'Carrier (theory)', 'Bench TX OUT V<sub>ss</sub>'],
     rows: [['0 → 0.8 V (rising)', 'off', () => { B.go(1, { v: 0 }); B.go(1, { v: 2 }); return fx(B.vss('b'), 2) + ' V'; }], ['1.2 → 1.6 V (rising)', 'ON above ≈ 1.2 V', () => { B.go(1, { v: 4 }); return fx(B.vss('b'), 2) + ' V'; }], ['2.5 → 0.6 V (falling)', 'still ON (hysteresis)', () => { B.go(1, { v: 5 }); B.go(1, { v: 7 }); return fx(B.vss('b'), 2) + ' V'; }], ['0.3 V (falling)', 'OFF below ≈ 0.4 V', () => { B.go(1, { v: 8 }); return fx(B.vss('b'), 2) + ' V'; }]],
     note: '<b>Upper threshold ≈ 1.2 V, lower threshold ≈ 0.4 V.</b> The input comparator is a Schmitt trigger: the two thresholds give hysteresis, so noise around a single threshold cannot make the output chatter.' } },
 { h: 'Part 2 — ASK spectrum' },
 { r: 'Hard', q: 'A_11 and A_21 spectra. Carrier, line spacing; side lines vs modulation index.', go: [2, 0],
   t: { cols: ['Mode', 'Carrier theory / bench (V)', '1st side lines theory / bench (V, mean of the pair)'],
     rows: [['A_11', 0], ['A_21', 1], ['A_12', 2], ['A_22', 3]].map(([l, vi]) => { const A0 = /A_2/.test(l) ? AC / 3 : 0; return [l, () => { B.go(2, { v: vi }); return `${fx(A0 + (AC - A0) / 2, 3)} / ${fx(B.peak('a', 20, 0.05), 3)}`; }, () => { B.go(2, { v: vi }); return `${fx((AC - A0) / Math.PI, 3)} / ${fx((B.peak('a', 19, 0.05) + B.peak('a', 21, 0.05)) / 2, 3)}`; }]; }),
     note: 'Carrier at 20 kHz with lines at 20 ± 1, ± 3, ± 5 kHz… (odd multiples of the 1 kHz data rate, because the data is a 50 % square). The side lines are proportional to A<sub>1</sub> − A<sub>0</sub>: halving m (A_21) shrinks them from 0.64 V to 0.42 V while the carrier grows. Soft keying keeps the first pair but kills the higher lines → narrower bandwidth.' } },
 { r: 'Amp./f/duty', q: 'Effect of message amplitude (3 V<sub>ss</sub>), frequency (500 Hz) and duty (10 … 90 %).', go: [2, 4],
   a: '<b>Amplitude:</b> no effect, as long as the square still crosses the comparator thresholds — the modulator only sees 0/1. <b>Frequency 500 Hz:</b> the lines come closer together (spacing 500 Hz), the bandwidth halves. <b>Duty:</b> the carrier line = A<sub>0</sub> + (A<sub>1</sub> − A<sub>0</sub>)·d grows with d; even multiples of the data rate appear (d ≠ 50 %); side lines follow (A<sub>1</sub> − A<sub>0</sub>)|sin πnd|/(nπ).' },
 { h: 'Part 3 — ASK demodulation' },
 { r: '1–4', q: 'A_11, A_21, A_12, A_22: does demodulation succeed?', go: [3, 0],
   a: '<b>Yes, in all four modes.</b> The envelope detector + comparator gives back a bipolar ±5 V square wave.' },
 { r: 'Q', q: 'Difference between message and output? Cause? Delay? Soft vs hard? Effect of m?',
   a: 'The output is the same square wave but <b>delayed</b> (and with slightly rounded/shifted edges before the comparator). The cause is the envelope detector’s low-pass filter and the comparator decision time — a small disadvantage (limits the bit rate) but not an error. Soft keying has the <b>larger delay</b> because its edges rise slowly and take longer to cross the decision threshold. The modulation index has almost <b>no effect</b> on the delay (the threshold sits between the two levels either way).' },
 { r: '500 Hz / duty', q: 'Message 500 Hz; duty 10 → 90 %. Best duty?', go: [3, 4],
   a: '500 Hz: recovered perfectly; the delay is the same in time but a smaller fraction of the (longer) bit. Duty: very short pulses (10 %) become narrower/shifted because the fixed delay eats a larger part of them; very long ones (90 %) likewise shorten the “0”. <b>50 %</b> is the best: equal time in both states, the delay affects both equally. Small duty mostly affects the high (“1”) state, large duty the low (“0”) state.' },
];

/* ================================ EXPERIMENT 11 ================================ */
SH['exp-11'] = [
 { h: 'Part 1 — FSK modulation, time domain' },
 { r: '1–9', q: 'Square 1 kHz, F_1 (hard): MOD IN and TX OUT. Observations.', go: [0, 0],
   a: '“0” → <b>15 kHz</b>, “1” → <b>25 kHz</b>, amplitude constant (2 V). The frequency jumps at each data edge.' },
 { r: '10–11', q: 'F_2 (soft). Similarity with ASK hard/soft?', go: [0, 1],
   a: 'Soft FSK glides between 15 and 25 kHz instead of jumping (continuous phase, gradual frequency change). Same idea as ASK: hard = abrupt change → wide spectrum, soft = smooth change → narrow spectrum. In ASK the amplitude is keyed, here the frequency.' },
 { h: 'Part 2 — FSK spectrum' },
 { r: '1–2', q: 'F_1 and F_2 spectra; amplitude 4 V<sub>ss</sub>; 500 Hz; duty 10 … 90 %.', go: [1, 0],
   t: { cols: ['Variant', 'Line at 15 kHz (bench, V)', 'Line at 25 kHz (bench, V)'],
     rows: [['F_1, 50 %', 0], ['F_2, 50 %', 1], ['duty 10 %', 4], ['duty 90 %', 7]].map(([l, vi]) => [l, () => { B.go(1, { v: vi }); return fx(B.peak('a', 15, 0.05), 3); }, () => { B.go(1, { v: vi }); return fx(B.peak('a', 25, 0.05), 3); }]),
     note: 'Two groups of lines around 15 and 25 kHz, spaced by the data rate — FSK is like two ASK signals interleaved. Soft keying: narrower groups. <b>Amplitude</b>: no effect (comparator). <b>500 Hz</b>: lines twice as dense. <b>Duty</b>: more time at “1” → the 25 kHz group grows and the 15 kHz group shrinks (10 %: mostly 15 kHz; 90 %: mostly 25 kHz).' } },
 { h: 'Part 3 — FSK demodulation' },
 { r: '1–5', q: 'Demodulation type F: hard, soft, 500 Hz. Success?', go: [2, 0],
   a: '<b>Yes</b> for F_1 and F_2 and at 500 Hz: the square wave comes back with a small delay (frequency discriminator + filter + comparator). With the wrong type (A) nothing is detected: FSK has a constant envelope, so an ASK envelope detector sees no change.' },
 { h: 'Part 4 — PSK modulation, time domain' },
 { r: '1–5', q: 'P_1 (hard) and P_2 (soft). Similarity with ASK/FSK?', go: [3, 0],
   a: '“0” → cos ω<sub>c</sub>t, “1” → cos(ω<sub>c</sub>t + π): constant amplitude and frequency, the carrier <b>flips its phase by 180°</b> at each data edge (visible as a “kink” in the wave). Soft PSK rotates the phase gradually over ≈ 0.3 ms. As with ASK/FSK, soft keying narrows the spectrum.' },
 { h: 'Part 5 — PSK spectrum' },
 { r: '4–7', q: 'P_1 and P_2 spectra; amplitude, 500 Hz, duty. Compare bandwidth, carrier and structure.', go: [4, 0],
   t: { cols: ['Variant', 'Carrier theory / bench (V)', '1st side lines theory / bench (V)'],
     rows: [['P_1, 50 %', 0, .5], ['P_1, duty 10 %', 4, .1], ['P_1, duty 30 %', 5, .3]].map(([l, vi, d]) => [l, () => { B.go(4, { v: 0 }); B.go(4, { v: vi }); return `${fx(AC * Math.abs(1 - 2 * d), 3)} / ${fx(B.peak('a', 20, 0.05), 3)}`; }, () => { B.go(4, { v: 0 }); B.go(4, { v: vi }); return `${fx(2 * AC / Math.PI * Math.abs(Math.sin(Math.PI * d)), 3)} / ${fx((B.peak('a', 19, 0.05) + B.peak('a', 21, 0.05)) / 2, 3)}`; }]),
     note: 'BPSK = the carrier multiplied by a <b>bipolar</b> ±1 data signal, so at 50 % duty the <b>carrier line vanishes</b> (equal time at +1 and −1) and the side lines are <b>twice the ASK height</b>. Carrier = A<sub>c</sub>|1 − 2d|, so it reappears for d ≠ 50 %. Soft P_2: narrower spectrum and a small residual carrier (the phase passes through intermediate values during the transitions). Amplitude: no effect; 500 Hz: lines twice as dense.' } },
 { h: 'Part 6 — PSK demodulation' },
 { r: '1–5', q: 'Demodulation type P: hard, soft, 500 Hz. Success?', go: [5, 0],
   a: '<b>Yes.</b> The demodulator recovers the carrier, multiplies coherently and the comparator rebuilds the square wave with a small delay. PSK needs a synchronous carrier (coherent detection), unlike ASK.' },
];
