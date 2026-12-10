/* ===================== KIT MODULES ===================== */
const PH = 470;                    // panel height (svg units)
const AC = 2;                      // carrier amplitude (V)
const K_AM = 0.25;                 // AM modulator sensitivity (1/V)
const KF = 200;                    // FM sensitivity Hz/V
const KP = 100 * Math.PI / 180;    // PM sensitivity rad/V (100 deg/V)
const FC = 20000;                  // FM/PM and ASK/FSK/PSK centre carrier
const cfFc = m => (m && m.p.ver === 20 ? 20000 : 16000);          // CF kits: 16 kHz (lab photos) or 20 kHz (manual)
const CFC = () => cfFc(S.mods.cftx || S.mods.cfrx);
const SSB_G = (f, fc) => 1 / (1 + Math.pow((f - (fc - 2000)) / 1680, 8));
const ASK_MODES = ['A_11', 'A_12', 'A_21', 'A_22', 'F_1', 'F_2', 'P_1', 'P_2'];
const MODE_NAMES = { A_11: 'ASK hard, m = 100%', A_12: 'ASK soft, m = 100%', A_21: 'ASK hard, m = 50%', A_22: 'ASK soft, m = 50%', F_1: 'FSK hard', F_2: 'FSK soft', P_1: 'PSK hard', P_2: 'PSK soft' };

const Z = ctx => new Float64Array(ctx.N);
const map = (ctx, fn) => { const y = new Float64Array(ctx.N), t = ctx.t; for (let i = 0; i < ctx.N; i++) y[i] = fn(t[i], i); return y; };
const frac = v => v - Math.floor(v);

/* ---------- drawing DSL ---------- */
const til = (cx, cy, s) => `M${cx - s},${cy} q${s / 2},${-s * .9} ${s},0 t${s},0`;
const SYM = {
  lp: (cx, cy) => `<path d="${til(cx, cy - 8, 9)}"/><path d="M${cx - 4},${cy - 2} l8,-12"/><path d="${til(cx, cy + 8, 9)}"/>`,
  bp: (cx, cy) => `<path d="${til(cx, cy - 13, 9)}"/><path d="M${cx - 4},${cy - 7} l8,-12"/><path d="${til(cx, cy, 9)}"/><path d="${til(cx, cy + 13, 9)}"/><path d="M${cx - 4},${cy + 19} l8,-12"/>`,
  mod: (cx, cy) => `<path d="M${cx - 13},${cy + 12} V${cy - 12} M${cx - 13},${cy + 8} L${cx + 13},${cy - 8}"/>`,
  dem: (cx, cy) => `<path d="M${cx - 12},${cy + 11} V${cy - 11} L${cx + 12},${cy + 11} Z"/><path d="M${cx + 14},${cy - 11} v22"/>`,
  lim: (cx, cy) => `<path d="M${cx - 16},${cy + 10} h8 l16,-20 h8"/>`,
  sum: (cx, cy) => `<text x="${cx}" y="${cy + 9}" class="st" font-size="26" stroke="none" fill="#222">Σ</text>`,
  phi: (cx, cy) => `<text x="${cx}" y="${cy + 9}" class="st" font-size="24" font-style="italic" stroke="none" fill="#222">φ</text><path d="M${cx - 12},${cy + 10} l22,-22 m-6,0 h6 v6"/>`,
  div: (cx, cy, l) => `<text x="${cx}" y="${cy - 4}" class="st" font-size="13" stroke="none" fill="#222">f₀</text><path d="M${cx - 10},${cy + 1} h20"/><text x="${cx}" y="${cy + 15}" class="st" font-size="13" stroke="none" fill="#222">${l || 10}</text>`,
  s2q: (cx, cy) => `<path d="M${cx - 16},${cy + 16} L${cx + 16},${cy - 16}"/><path d="M${cx - 15},${cy - 6} v-6 h4 v6 h4 v-6 h4 v6" stroke-width="1.2"/><path d="M${cx + 1},${cy + 13} v-6 h4 v6 h4 v-6 h4 v6" stroke-width="1.2"/>`,
  q2s: (cx, cy) => `<path d="M${cx - 16},${cy + 16} L${cx + 16},${cy - 16}"/><path d="M${cx - 15},${cy - 6} v-6 h4 v6 h4 v-6 h4 v6" stroke-width="1.2"/><path d="${til(cx + 8, cy + 10, 5)}" stroke-width="1.2"/>`,
  G: (cx, cy, l) => `<text x="${cx}" y="${cy - 6}" class="st" font-size="15" stroke="none" fill="#222">G</text><rect x="${cx - 13}" y="${cy}" width="26" height="9" fill="none"/>${l ? `<text x="${cx}" y="${cy + 24}" class="st" font-size="7" stroke="none" fill="#222">${l}</text>` : ''}`,
  Gp: (cx, cy) => `<text x="${cx}" y="${cy - 2}" class="st" font-size="15" stroke="none" fill="#222">G</text><path d="M${cx - 12},${cy + 12} h7 v-8 h10 v8 h7"/>`,
  ad: (cx, cy) => `<path d="M${cx - 18},${cy + 18} L${cx + 18},${cy - 18}"/><text x="${cx - 8}" y="${cy - 2}" class="st" font-size="12" stroke="none" fill="#222">A</text><text x="${cx + 8}" y="${cy + 14}" class="st" font-size="12" stroke="none" fill="#222">D</text>`,
  da: (cx, cy) => `<path d="M${cx - 18},${cy + 18} L${cx + 18},${cy - 18}"/><text x="${cx - 8}" y="${cy - 2}" class="st" font-size="12" stroke="none" fill="#222">D</text><text x="${cx + 8}" y="${cy + 14}" class="st" font-size="12" stroke="none" fill="#222">A</text>`,
  int: (cx, cy, l) => `<text x="${cx}" y="${cy + 10}" class="st" font-size="28" font-style="italic" stroke="none" fill="#222">∫</text>${l ? `<text x="${cx + 10}" y="${cy + 16}" class="st" font-size="10" stroke="none" fill="#222">${l}</text>` : ''}`,
  tx: (cx, cy, l) => `<text x="${cx}" y="${cy + 5}" class="st" font-size="12" stroke="none" fill="#222">${l}</text>`,
  tx2: (cx, cy, l) => { const [a, b] = l.split('|'); return `<text x="${cx}" y="${cy - 2}" class="st" font-size="10" stroke="none" fill="#222">${a}</text><text x="${cx}" y="${cy + 11}" class="st" font-size="10" stroke="none" fill="#222">${b}</text>`; },
  pre: (cx, cy) => `<path d="M${cx - 14},${cy + 6} h12 v-16 h14"/><text x="${cx}" y="${cy + 18}" class="st" font-size="6.5" stroke="none" fill="#222">PREEMPHASIS</text>`,
  dmux: (cx, cy) => `<path d="M${cx - 18},${cy} h12 l14,-9 M${cx + 8},${cy - 9} h10 M${cx + 8},${cy + 9} h10"/>`,
  dly: (cx, cy) => `<path d="M${cx - 16},${cy + 8} h32 M${cx - 16},${cy + 3} v10 M${cx + 16},${cy + 3} v10 M${cx - 10},${cy + 8} l18,-16 m-5,0 h5 v5"/>`,
  q: (cx, cy) => `<path d="M${cx - 30},${cy} h60 M${cx},${cy - 30} v60" stroke-dasharray="3 3" stroke-width="1"/><path d="M${cx - 30},${cy + 24} C${cx - 10},${cy + 22} ${cx - 8},${cy - 22} ${cx + 30},${cy - 24}"/>`,
  cmp: (cx, cy) => `<path d="M${cx - 16},${cy + 12} h9 l14,-24 h9"/>`,
  osc: (cx, cy) => `<path d="${til(cx, cy - 5, 9)}"/><path d="${til(cx, cy + 6, 9)}"/>`,
  sam: (cx, cy) => `<path d="M${cx - 14},${cy + 12} L${cx + 14},${cy - 12}"/><path d="M${cx + 2},${cy + 10} v-8 h5 v8" stroke-width="1.2"/><path d="${til(cx - 7, cy - 6, 4)}" stroke-width="1.2"/>`,
};
const D = {
  B: (x, y, w, h, s, l) => ({ k: 'B', x, y, w, h, s, l }),
  L: (pts, arrow) => ({ k: 'L', pts, arrow }),
  T: (x, y, s, size = 11, a = 'middle', cls = '') => ({ k: 'T', x, y, s, size, a, cls }),
  R: (x, y, w, h, l, dash) => ({ k: 'R', x, y, w, h, l, dash }),
  C: (x, y) => ({ k: 'C', x, y }),            // decorative socket (test point, not used in the manual)
  N: (x, y) => ({ k: 'N', x, y }),            // junction dot
};
const sk = (id, x, y, l, d = 'out', lp = 'b') => ({ id, x, y, l, d, lp });
const knob = (m, k, x, y, r = 16, light) => `<g class="ctl knob" data-m="${m.id}" data-knob="${k}"><circle cx="${x}" cy="${y}" r="${r + 4}" fill="none" stroke="#bbb" stroke-dasharray="2 3"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(${light ? '#knobg' : '#knobd'})" stroke="${light ? '#999' : '#000'}"/><line x1="${x}" y1="${y}" x2="${x + (r - 3) * Math.sin(kang(m, k))}" y2="${y - (r - 3) * Math.cos(kang(m, k))}" stroke="${light ? '#444' : '#eee'}" stroke-width="2.5" stroke-linecap="round"/></g>`;
const lockLed = (m, x, y, on, t = 'LOCK') => `<g><title>${t}: ${on ? 'lit — PLL is locked' : 'dark — PLL not locked'}</title><circle cx="${x}" cy="${y}" r="4.5" fill="${on ? '#2bff7a' : '#16361f'}" stroke="#111" ${on ? 'filter="url(#glow)"' : ''}/><text x="${x + 8}" y="${y + 3}" font-size="7.5" fill="#222">${t}</text></g>`;
const MODS = {};

MODS.psu = {
  name: 'DC Power Supply ±15 V / 3 A', no: '726 86', w: 130,
  params: [{ k: 'on', label: 'Mains switch T1', type: 'toggle' }],
  def: { on: true },
  draw: [D.B(22, 90, 86, 150, ''), D.T(65, 270, 'T1', 11)],
  extraSvg: m => `<path d="M26,236 L104,94" stroke="#333" stroke-width="2"/><text x="44" y="140" class="st" font-size="24">~</text><text x="88" y="214" class="st" font-size="24">=</text>
   <g class="ctl" data-m="${m.id}" data-tog="on"><rect x="35" y="295" width="34" height="44" rx="5" fill="${m.p.on ? '#ff3b1f' : '#7a1d10'}" stroke="#222" stroke-width="2"/>${m.p.on ? '<rect x="35" y="295" width="34" height="44" rx="5" fill="#ff6a3d" filter="url(#glow)" opacity=".6"/>' : ''}<text x="52" y="356" text-anchor="middle" font-size="8">${m.p.on ? 'ON' : 'OFF'}</text></g><circle cx="90" cy="317" r="9" fill="#111"/>`,
  sockets: [], out: {},
};

MODS.fg = {
  name: 'Function Generator 200 kHz', no: '726 961', w: 190,
  params: [
    { k: 'wave', label: 'Waveform', type: 'select', opts: [['sine', 'Sine'], ['tri', 'Triangle'], ['square', 'Square'], ['pulse', 'Pulse train (unipolar)'], ['dc', 'DC']] },
    { k: 'f', label: 'Frequency', type: 'num', min: 1, max: 200000, step: 1, unit: 'Hz' },
    { k: 'vpp', label: 'Amplitude Vss (peak-to-peak)', type: 'num', min: 0, max: 20, step: 0.1, unit: 'V' },
    { k: 'off', label: 'DC offset / DC level', type: 'num', min: -10, max: 10, step: 0.1, unit: 'V' },
    { k: 'duty', label: 'Duty cycle', type: 'num', min: 1, max: 99, step: 1, unit: '%' },
    { k: 'att', label: 'Output attenuator', type: 'select', opts: [['0', '0 dB'], ['20', '−20 dB (÷10)'], ['40', '−40 dB (÷100)']] },
  ],
  def: { wave: 'sine', f: 2000, vpp: 4, off: 0, duty: 50, disp: 'f', att: '0' },
  draw: [D.R(14, 58, 162, 150, ''), D.R(14, 226, 118, 66, ''), D.R(138, 192, 38, 90, ''), D.R(14, 302, 162, 96, ''), D.T(157, 203, 'OUT', 9), D.T(157, 276, 'SYNC', 8)],
  extraSvg: m => {
    const p = m.p, on = isOn(m), sel = p.wave === 'dc' && p.disp !== 'f' ? 'off' : (p.disp || 'f');
    const val = { f: p.f >= 1000 ? (p.f / 1000).toFixed(p.f >= 100000 ? 1 : p.f >= 10000 ? 2 : 3) : String(Math.round(p.f)), vpp: p.vpp.toFixed(p.vpp >= 10 ? 1 : 2), duty: String(Math.round(p.duty)), off: (p.off >= 0 ? '' : '−') + Math.abs(p.off).toFixed(2) };
    const unit = { f: p.f >= 1000 ? 'kHz' : 'Hz', vpp: 'Vss', duty: '%', off: 'V=' }[sel];
    const disp = !on ? '' : p.wave === 'dc' && sel === 'f' ? fmtV(p.off) : val[sel];
    const waves = ['sine', 'tri', 'square', 'pulse', 'dc'], glyph = ['∿', '⋀', '⊓⊔', '⊓_', 'DC'], led = c => `fill="${on && c ? '#ff2a1a' : '#5b1a14'}" ${on && c ? 'filter="url(#glow)"' : ''}`;
    const btn = (x, y, k, t, tip) => `<g class="ctl push" data-m="${m.id}" data-tog="${k}"><title>${tip}</title><circle cx="${x}" cy="${y}" r="10" fill="#2a2a2a" stroke="#000"/><circle cx="${x}" cy="${y}" r="7" fill="url(#knobd)"/></g><text x="${x}" y="${y + 20}" text-anchor="middle" font-size="7">${t}</text>`;
    return `<rect x="46" y="68" width="98" height="38" rx="3" fill="#160707"/><text x="138" y="97" text-anchor="end" font-family="'Share Tech Mono',monospace" font-size="24" fill="#ff2a1a" ${on ? 'filter="url(#glow)"' : ''}>${disp}</text>
      ${waves.map((w, i) => `<circle cx="24" cy="${74 + i * 13}" r="3" ${led(p.wave === w)}/><text x="31" y="${77 + i * 13}" font-size="8" fill="#333">${glyph[i]}</text>`).join('')}
      ${['Hz', 'kHz', 'Vss', 'V=', '%'].map((u, i) => `<circle cx="154" cy="${74 + i * 13}" r="3" ${led(unit === u)}/><text x="160" y="${77 + i * 13}" font-size="7.5" fill="#333">${u}</text>`).join('')}
      <text x="95" y="141" text-anchor="middle" font-size="7.5" fill="#444">${p.wave === 'dc' ? `DC ${fmtV(p.off)}` : `${p.f >= 1000 ? +(p.f / 1000).toFixed(3) + ' kHz' : Math.round(p.f) + ' Hz'} · ${p.vpp} Vss · ${p.duty} % · ${p.off} V`}${+p.att ? ` · −${p.att} dB` : ''}</text>
      ${btn(40, 156, 'fn', 'FUNCTION', 'FUNCTION — next waveform')}${btn(140, 156, 'disp', 'MODE', 'MODE — choose what the display and the knob set: f, Vss, duty, offset')}
      ${['0 dB', '−20 dB', '−40 dB'].map((t, i) => `<circle cx="70" cy="${240 + i * 14}" r="3" ${led((+p.att || 0) === i * 20)}/><text x="78" y="${243 + i * 14}" font-size="8">${t}</text>`).join('')}
      <g class="ctl push" data-m="${m.id}" data-tog="att"><title>Output attenuator 0 / −20 / −40 dB</title><circle cx="34" cy="254" r="9" fill="#2a2a2a" stroke="#000"/><circle cx="34" cy="254" r="6" fill="url(#knobd)"/></g><text x="74" y="286" text-anchor="middle" font-size="7">EXT. POWER</text>
      <text x="95" y="314" text-anchor="middle" font-size="7.5" fill="#555">knob sets: ${{ f: 'FREQUENCY', vpp: 'AMPLITUDE Vss', duty: 'DUTY CYCLE', off: 'OFFSET' }[sel]}</text>
      ${knob(m, sel, 95, 350, 26, true)}`;
  },
  sockets: [sk('out', 157, 215, '', 'out', 'n'), sk('sync', 157, 255, '', 'out', 'n')],
  out: {
    out: (ctx, m) => { const y = fgSig(ctx, m.p), g = Math.pow(10, -(+m.p.att || 0) / 20); if (g !== 1) for (let i = 0; i < y.length; i++) y[i] *= g; return y; },   // 0 / −20 / −40 dB attenuator
    sync: (ctx, m) => map(ctx, t => frac(m.p.f * t) < 0.5 ? 5 : 0),
  },
};
function fgSig(ctx, p) {
  const A = p.vpp / 2, d = p.duty / 100, f = p.f;
  switch (p.wave) {
    case 'sine': return map(ctx, t => A * Math.sin(TAU * f * t) + p.off);
    case 'tri': return map(ctx, t => { const u = frac(f * t + d / 2); return A * (u < d ? 2 * u / d - 1 : 1 - 2 * (u - d) / (1 - d)) + p.off; });   // duty = symmetry: 50 % triangle, other values ramp/sawtooth
    case 'square': return map(ctx, t => (frac(f * t + 1e-7) < d ? A : -A) + p.off);
    case 'pulse': return map(ctx, t => (frac(f * t + 1e-7) < d ? p.vpp : 0) + p.off);   // +1e-7: no extra sample from rounding at the edge
    case 'dc': return map(ctx, () => p.off);
  }
  return Z(ctx);
}

/* ---- CF transmitter (layout from the 736 211 photo / 736 201 manual figure) ---- */
const cfVer = { k: 'ver', label: 'Kit version', type: 'select', opts: [[16, '16 kHz kit — 736 211/231 (your lab photos)'], [20, '20 kHz kit — 736 201/221 (manual figures)']] };
MODS.cftx = {
  name: 'CF Transmitter', no: '736 211', w: 420,
  params: [
    { k: 'carrier', label: 'CARRIER toggle (M1)', type: 'toggle', on: 'ON', off: 'OFF' },
    { k: 'phi', label: 'Phase shifter φ', type: 'range', min: 0, max: 180, step: 1, unit: '°' }, cfVer,
  ],
  def: { carrier: true, phi: 0, ver: 16 },
  label: m => `CF TRANSMITTER ${m.p.ver} kHz`, num: m => m.p.ver === 20 ? '736 201' : '736 211',
  draw: [
    D.L([[30, 205], [30, 122], [48, 122], [48, 96], [58, 96]], 1), D.B(58, 72, 50, 48, 'lp'), D.T(83, 134, '0…3.4 kHz', 8), D.L([[108, 96], [116, 96]]),
    D.L([[152, 96], [168, 96]], 1), D.B(168, 70, 50, 52, 'mod'), D.L([[218, 96], [238, 96]]), D.L([[250, 108], [250, 133]]),
    D.L([[203, 157], [203, 140], [193, 140], [193, 122]], 1),
    D.L([[302, 96], [312, 96]], 1), D.B(312, 66, 42, 62, 'bp'), D.L([[354, 96], [366, 96], [366, 140], [357, 140]], 1),
    D.L([[298, 157], [298, 228], [318, 228]], 1),
    D.R(36, 150, 236, 140, '<CARRIER'),
    D.B(52, 168, 40, 46, ''), D.L([[92, 191], [100, 191], [100, 182], [110, 182]], 1), D.L([[100, 191], [100, 262], [110, 262]], 1),
    D.B(110, 160, 44, 44, 's2q'), D.L([[154, 182], [160, 182]]),
    D.B(110, 240, 44, 44, 'q2s'), D.L([[154, 262], [160, 262]]), D.L([[182, 262], [196, 262]], 1),
    D.B(196, 240, 44, 44, 'phi'), D.L([[240, 262], [258, 262], [258, 182]]),
    D.R(36, 296, 236, 98, 'PILOT TONE'),
    D.B(44, 312, 48, 68, 'G', 'f₀=160 kHz'), D.L([[72, 312], [72, 274]], 1), D.L([[92, 346], [112, 346]], 1),
    D.B(112, 324, 44, 44, 'q2s'), D.L([[156, 346], [186, 346]]), D.B(186, 324, 46, 44, 'tx', '−30 dB'), D.L([[232, 346], [243, 346]]),
    D.L([[298, 330], [298, 262], [318, 262]], 1), D.B(318, 212, 46, 66, 'sum'), D.L([[364, 245], [378, 245]]),
  ],
  extraSvg: m => `<text x="193" y="64" text-anchor="middle" font-size="10" fill="#222">M1</text><text x="333" y="60" text-anchor="middle" font-size="9" fill="#222">${m.p.ver === 20 ? 'CH2' : 'CH1'}</text><text x="333" y="140" text-anchor="middle" font-size="7" fill="#222">LSB</text>
     <text x="250" y="52" text-anchor="middle" font-size="7.5">CARRIER</text><text x="224" y="63" font-size="7">ON</text><text x="260" y="63" font-size="7">OFF</text>
     <g class="ctl" data-m="${m.id}" data-tog="carrier"><rect x="238" y="54" width="18" height="11" rx="5.5" fill="#ccc" stroke="#555"/><circle cx="${m.p.carrier ? 243 : 251}" cy="59.5" r="4.5" fill="#666"/><line x1="247" y1="59.5" x2="${m.p.carrier ? 238 : 256}" y2="56" stroke="#777" stroke-width="4" stroke-linecap="round"/></g>
     <text x="72" y="194" text-anchor="middle" font-size="13">f₀</text><text x="72" y="208" text-anchor="middle" font-size="12">${m.p.ver === 20 ? 8 : 10}</text>${knob(m, 'phi', 218, 210, 13)}`,
  sockets: [
    sk('lpf_in', 30, 215, '', 'in', 'n'), sk('lpf_out', 128, 96, '', 'out', 'b'), sk('m1_in', 152, 96, '', 'in', 'b'),
    sk('m1_out', 250, 96, '', 'out', 'n'), sk('m1_tap', 250, 145, 's(t)', 'node', 'b'), sk('ch1_in', 290, 96, '', 'in', 'b'), sk('ch1_out', 345, 145, '', 'out', 'b'),
    sk('f0_in', 72, 226, '', 'in', 'r'), sk('g_out', 72, 262, '', 'out', 'r'),
    sk('car_sq', 170, 182, '⊓', 'out', 'b'), sk('m1_car', 203, 168, '', 'in', 'b'), sk('car_phi', 258, 168, '', 'out', 'b'), sk('car_sin', 170, 262, '∿', 'out', 'b'),
    sk('pilot_out', 255, 346, '', 'out', 'b'), sk('sum_a', 298, 145, '', 'in', 'b'), sk('sum_b', 298, 346, '', 'in', 'b'), sk('sum_out', 390, 245, 'Σ', 'out', 'b'),
  ],
  links: [['m1_out', 'm1_tap']],
  out: {
    g_out: ctx => map(ctx, t => frac(160000 * t) < .5 ? 5 : 0),
    car_sin: (ctx, m) => cfCar(ctx, m, t => AC * Math.cos(TAU * cfFc(m) * t)),
    car_sq: (ctx, m) => cfCar(ctx, m, t => AC * sq(TAU * cfFc(m) * t)),
    car_phi: (ctx, m) => cfCar(ctx, m, t => AC * Math.cos(TAU * cfFc(m) * t - m.p.phi * Math.PI / 180)),
    lpf_out: (ctx, m) => butter(ctx.I(m, 'lpf_in'), 3400, 4),
    m1_out: (ctx, m) => {
      if (!ctx.C(m, 'm1_car')) return Z(ctx);
      const c = ctx.I(m, 'm1_car'), x = ctx.I(m, 'm1_in'), on = m.p.carrier ? 1 : 0, y = new Float64Array(ctx.N);
      for (let i = 0; i < ctx.N; i++) y[i] = c[i] * (on + K_AM * x[i]);
      return y;
    },
    ch1_out: (ctx, m) => fftShape(ctx.I(m, 'ch1_in'), f => SSB_G(f, cfFc(m))),
    pilot_out: (ctx, m) => map(ctx, t => 0.063 * Math.cos(TAU * cfFc(m) * t)),
    sum_out: (ctx, m) => { const a = ctx.I(m, 'sum_a'), b = ctx.I(m, 'sum_b'); return a.map((v, i) => v + b[i]); },
  },
};
/* the carrier block only runs when G (160 kHz) is bridged into the f0 divider */
const sq = ph => Math.tanh(9 * Math.cos(ph));   // square wave with finite rise time (like the real kit)
const cfCar = (ctx, m, fn) => ctx.C(m, 'f0_in') ? map(ctx, fn) : Z(ctx);

MODS.cfrx = {
  name: 'CF Receiver', no: '736 231', w: 400,
  params: [cfVer], def: { ver: 16 },
  label: m => `CF RECEIVER ${m.p.ver} kHz`, num: m => m.p.ver === 20 ? '736 221' : '736 231',
  draw: [
    D.L([[30, 230], [30, 106], [48, 106]], 1), D.B(48, 76, 42, 62, 'bp'), D.L([[90, 106], [100, 106]]),
    D.L([[162, 106], [176, 106]], 1), D.B(176, 80, 46, 52, 'dem'), D.L([[222, 106], [238, 106]]),
    D.L([[262, 106], [276, 106]], 1), D.B(276, 80, 46, 52, 'lp'), D.T(299, 146, '0…3.4 kHz', 8), D.L([[322, 106], [358, 106]]),
    D.L([[162, 175], [199, 175], [199, 132]], 1),
    D.R(40, 198, 330, 196, '^CARRIER RECOVERY', 1),
    D.L([[30, 250], [30, 352], [50, 352]], 1), D.B(50, 326, 42, 52, 'bp'), D.T(71, 388, 'f₀=160 kHz', 7), D.L([[92, 352], [106, 352]], 1), D.B(106, 330, 44, 44, 'lim'), D.L([[150, 352], [160, 352]]),
    D.R(176, 214, 186, 172, 'PLL'), D.B(192, 328, 54, 48, 'tx2', 'PHASE|COMP.'), D.L([[172, 352], [192, 352]], 1),
    D.B(268, 328, 46, 48, 'lp'), D.L([[246, 352], [268, 352]], 1), D.L([[314, 352], [336, 352], [336, 318]]), D.L([[336, 286], [336, 262], [322, 262]], 1),
    D.B(268, 238, 54, 46, 'tx', 'VCO'), D.L([[268, 262], [182, 262]]), D.L([[219, 262], [219, 328]], 1), D.L([[158, 262], [136, 262]], 1),
    D.B(92, 238, 44, 46, ''), D.L([[92, 262], [70, 262], [70, 175], [98, 175]], 1), D.N(219, 262),
    D.C(170, 262), D.C(166, 352), D.C(336, 302), D.T(286, 304, 'PILOT TONE', 7), D.T(286, 314, 'DETECTION', 7),
  ],
  extraSvg: m => `${lockLed(m, 330, 228, isOn(m) && !!m.locked)}<text x="69" y="70" text-anchor="middle" font-size="9">${m.p.ver === 20 ? 'CH2' : 'CH1'}</text><text x="69" y="146" text-anchor="middle" font-size="7">LSB</text><text x="199" y="72" text-anchor="middle" font-size="10">${m.p.ver === 20 ? 'D2' : 'D1'}</text><text x="114" y="258" text-anchor="middle" font-size="13">f₀</text><path d="M104,262 h20" stroke="#222"/><text x="114" y="276" text-anchor="middle" font-size="12">${m.p.ver === 20 ? 8 : 10}</text>`,
  sockets: [
    sk('rx_in', 30, 240, 'IN', 'in', 'l'), sk('rx_ch1_out', 112, 106, '', 'out', 'b'), sk('d1_in', 150, 106, '', 'in', 'b'), sk('d1_car', 150, 175, '', 'in', 'b'),
    sk('d1_out', 250, 106, '', 'out', 'b'), sk('lpf_out', 370, 106, 'OUT', 'out', 'b'), sk('cr_out', 112, 175, '', 'out', 'b'),
  ],
  out: {
    rx_ch1_out: (ctx, m) => fftShape(ctx.I(m, 'rx_in'), f => SSB_G(f, cfFc(m))),
    d1_out: (ctx, m) => { if (!ctx.C(m, 'd1_car')) return Z(ctx); const a = ctx.I(m, 'd1_in'), c = ctx.I(m, 'd1_car'); return a.map((v, i) => v * c[i]); },
    lpf_out: (ctx, m) => butter(ctx.out(m.id, 'd1_out'), 3400, 4),
    cr_out: (ctx, m) => {
      const x = ctx.I(m, 'rx_in'), t = ctx.t, fc = cfFc(m); let I = 0, Q = 0;
      for (let i = 0; i < ctx.N; i++) { I += x[i] * Math.cos(TAU * fc * t[i]); Q += x[i] * Math.sin(TAU * fc * t[i]); }
      const amp = 2 * Math.hypot(I, Q) / ctx.N, th = Math.atan2(Q, I);
      m.locked = amp > 0.02;
      if (m.locked) return map(ctx, tt => AC * sq(TAU * fc * tt - th));
      return map(ctx, tt => AC * sq(TAU * (fc - 380) * tt));   // free-running VCO, not locked
    },
  },
};

/* ---- FM/PM modulator 736 271 and PLL demodulator 736 28 (manual figure) ---- */
MODS.fmmod = {
  name: 'FM/PM Modulator', no: '736 271', w: 300,
  params: [{ k: 'knob', label: 'Carrier knob (fc)', type: 'range', min: 0, max: 1, step: 0.001, unit: '' }],
  def: { knob: 0 },
  draw: [
    D.L([[40, 120], [72, 120]], 1), D.B(72, 98, 62, 46, 'pre'), D.L([[134, 120], [146, 120], [146, 215]], 1),
    D.L([[40, 215], [164, 215]], 1), D.N(146, 215), D.B(164, 190, 56, 50, 'mod'), D.T(192, 254, 'FM', 11, 'middle', 'b'),
    D.L([[220, 215], [260, 215]], 1), D.N(236, 215), D.L([[236, 215], [236, 276]], 1), D.T(252, 202, 'FM', 10),
    D.L([[40, 300], [208, 300]], 1), D.B(208, 276, 56, 50, 'mod'), D.T(236, 340, 'PM', 11, 'middle', 'b'), D.L([[264, 300], [260, 300]]),
  ],
  extraSvg: m => `${knob(m, 'knob', 192, 156, 14)}<path d="M192,172 v18" stroke="#222" stroke-dasharray="2 2"/>`,
  sockets: [sk('pre_in', 30, 120, '', 'in', 'b'), sk('fm_in', 30, 215, '', 'in', 'n'), sk('pm_in', 30, 300, '', 'in', 'b'), sk('fm_out', 270, 215, '', 'out', 'n'), sk('pm_out', 270, 300, '', 'out', 'b')],
  out: {
    fm_out: (ctx, m) => { const ph = fmPhase(ctx, m); return ph.map(v => AC * Math.cos(v)); },
    pm_out: (ctx, m) => { const ph = fmPhase(ctx, m), x = ctx.I(m, 'pm_in'); return ph.map((v, i) => AC * Math.cos(v + KP * x[i])); },
  },
};
const fmFc = m => 15000 + 10000 * m.p.knob;
function fmPhase(ctx, m) {
  return ctx.memo(m.id + ':ph', () => {
    let x = ctx.I(m, 'fm_in');
    if (ctx.C(m, 'pre_in')) { const p = shelf(ctx.I(m, 'pre_in'), 150e-6, 15e-6); x = x.map((v, i) => v + p[i]); }
    const fc = fmFc(m), ph = new Float64Array(ctx.N); let a = TAU * fc * ctx.t[0];
    for (let i = 0; i < ctx.N; i++) { a += TAU * (fc + KF * x[i]) / FS; ph[i] = a; }
    return ph;
  });
}
const DEM_RAIL = 12;
const LOOP = { t1: [1200, 1.1], t2: [3500, 0.75] };
MODS.fmdem = {
  name: 'FM/PM Demodulator', no: '736 28', w: 300,
  params: [{ k: 'tau', label: 'Loop filter', type: 'select', opts: [['t1', 'τ1'], ['t2', 'τ2']] }],
  def: { tau: 't2' },
  draw: [
    D.L([[40, 215], [50, 215]], 1), D.B(50, 190, 44, 50, 'lim'), D.L([[94, 215], [100, 215]]),
    D.L([[124, 215], [130, 215]], 1), D.B(130, 190, 46, 50, 'dem'), D.L([[176, 215], [184, 215]]), D.L([[206, 215], [214, 215]], 1),
    D.B(214, 190, 42, 50, 'lp'), D.L([[256, 215], [260, 215]]),
    D.B(130, 300, 46, 44, 'tx', 'VCO'), D.L([[153, 300], [153, 284]]), D.L([[153, 260], [153, 240]], 1),
    D.L([[195, 226], [195, 248], [272, 248], [272, 356], [258, 356]], 1), D.B(214, 334, 44, 44, 'lp'), D.L([[214, 356], [195, 356], [195, 334]]), D.L([[195, 310], [195, 322], [176, 322]], 1),
    D.T(195, 296, 'PLL', 11, 'middle', 'b'),
  ],
  extraSvg: m => `${lockLed(m, 232, 250, isOn(m) && m.locked !== false && !!m.hasIn)}<g class="ctl" data-m="${m.id}" data-tog="tau"><text x="232" y="286" font-size="11" fill="#222">τ₁</text><text x="232" y="316" font-size="11" fill="#222">τ₂</text><rect x="250" y="282" width="10" height="26" rx="4" fill="#ccc" stroke="#555"/><circle cx="255" cy="${m.p.tau === 't1' ? 288 : 302}" r="5" fill="#666"/></g>`,
  sockets: [sk('dem_in', 30, 215, '', 'in', 'n'), sk('lim_out', 112, 215, '', 'out', 'b'), sk('pd_out', 195, 215, '', 'out', 't'), sk('dem_out', 270, 215, 'OUT', 'out', 'b'), sk('vco_out', 153, 272, '', 'out', 'l'), sk('pll_tp', 195, 298, '', 'out', 'n')],
  out: {
    lim_out: (ctx, m) => ctx.I(m, 'dem_in').map(v => v > 0.02 ? AC : v < -0.02 ? -AC : 0),
    pll_tp: (ctx, m) => fmLoop(ctx, m),
    pd_out: (ctx, m) => { const l = fmLoop(ctx, m), t = ctx.t; return l.map((v, i) => v + 1.2 * Math.cos(2 * TAU * FC * t[i])); },
    dem_out: (ctx, m) => { const y = butter(fmLoop(ctx, m), 6000, 2); let c = 0; for (let i = 0; i < y.length; i++) { if (Math.abs(y[i]) > DEM_RAIL) { c++; y[i] = Math.sign(y[i]) * DEM_RAIL; } } m.locked = c < 0.02 * y.length; m.hasIn = ctx.C(m, 'dem_in'); return y; },   // output stage saturates at the ±12 V rails
    vco_out: (ctx, m) => { const l = fmLoop(ctx, m); let a = 0; return l.map(v => { a += TAU * (FC + KF * v) / FS; return AC * Math.sign(Math.cos(a)); }); },
  },
};
function fmLoop(ctx, m) {
  return ctx.memo(m.id + ':loop', () => {
    if (!ctx.C(m, 'dem_in')) return Z(ctx);
    const x = ctx.I(m, 'dem_in'), { env, f } = analytic(x);
    const dev = f.map((v, i) => env[i] < 0.05 ? 0 : Math.max(-40, Math.min(40, (v - FC) / KF)));
    const [fc, q] = LOOP[m.p.tau]; return biq(dev, fc, q);
  });
}

/* ---- PAM modulator 736 061 / demodulator 736 071 (photos + manual figure) ---- */
MODS.pammod = {
  name: 'PAM Modulator', no: '736 061', w: 360,
  params: [
    { k: 'fp', label: 'Sampling frequency knob fp', type: 'range', min: 0, max: 1, step: 0.001 },
    { k: 'dk', label: 'Duty cycle knob τ/Tp', type: 'range', min: 0, max: 1, step: 0.001 },
  ],
  def: { fp: 1, dk: 1 },
  draw: [
    D.L([[30, 140], [30, 110], [56, 110]], 1), D.L([[30, 290], [30, 340], [56, 340]], 1), D.L([[30, 175], [30, 255]]),
    D.R(46, 62, 252, 108, '<CH1'), D.B(56, 88, 52, 44, 'lp'), D.T(82, 145, '3.4 kHz', 8), D.L([[108, 110], [126, 110]]),
    D.L([[190, 110], [204, 110], [204, 88], [214, 88]], 1), D.L([[204, 110], [204, 136], [214, 136]], 1), D.B(214, 70, 44, 36, 'sam'), D.B(214, 118, 44, 36, 'sam'),
    D.T(272, 82, '⊓ nat.', 8), D.T(272, 130, '▭ flat', 8),
    D.L([[258, 88], [318, 88], [318, 228], [330, 228]]), D.L([[258, 136], [306, 136], [306, 180], [318, 180]]),
    D.B(176, 200, 56, 56, 'Gp'), D.L([[204, 200], [204, 188]], 1), D.L([[204, 256], [204, 268]], 1), D.L([[232, 228], [262, 228], [262, 318], [318, 318]], 1),
    D.T(126, 196, 'fp = 1/Tp', 9), D.T(126, 262, 'τ / Tp', 9),
    D.R(46, 296, 252, 98, '<CH2'), D.B(56, 318, 52, 44, 'lp'), D.T(82, 374, '3.4 kHz', 8), D.L([[108, 340], [126, 340]]),
    D.L([[190, 340], [204, 340], [204, 318], [214, 318]], 1), D.L([[204, 340], [204, 366], [214, 366]], 1), D.B(214, 300, 44, 36, 'sam'), D.B(214, 348, 44, 36, 'sam'),
    D.L([[258, 318], [258, 318]]), D.L([[258, 366], [306, 366], [306, 180]]), D.L([[258, 320], [282, 320], [282, 240], [318, 240], [318, 228]]),
  ],
  extraSvg: m => knob(m, 'fp', 100, 222, 16) + knob(m, 'dk', 100, 288, 16),
  sockets: [
    sk('ch1_in', 30, 150, '', 'in', 'r'), sk('busa', 30, 185, '', 'node', 'n'), sk('busb', 30, 215, '', 'node', 'n'), sk('busc', 30, 245, '', 'node', 'n'), sk('ch2_in', 30, 280, '', 'in', 'r'),
    sk('ch1_f', 140, 110, '', 'out', 'b'), sk('ch1_s', 176, 110, '', 'in', 'b'), sk('ch2_f', 140, 340, '', 'out', 'b'), sk('ch2_s', 176, 340, '', 'in', 'b'),
    sk('clk_a', 204, 176, '', 'out', 'r'), sk('clk_b', 204, 280, '', 'out', 'r'),
    sk('pam2', 296, 180, 'PAM₂', 'out', 't'), sk('pam', 330, 215, 'PAM', 'node', 'b'), sk('pam1', 296, 250, 'PAM₁', 'out', 'b'), sk('sync', 330, 300, 'SYNC', 'in', 't'), sk('clock', 330, 340, 'CLOCK', 'out', 'b'),
  ],
  links: [['busa', 'busb', 'busc']],
  out: {
    ch1_f: (ctx, m) => butter(ctx.I(m, 'ch1_in'), 3400, 4),
    ch2_f: (ctx, m) => butter(ctx.I(m, 'ch2_in'), 3400, 4),
    clk_a: (ctx, m) => pamClk(ctx, m, 0),
    clk_b: (ctx, m) => pamClk(ctx, m, .5),
    clock: (ctx, m) => pamClk(ctx, m, 0),
    pam1: (ctx, m) => { const a = pamClk(ctx, m, 0), b = pamClk(ctx, m, .5), s1 = ctx.I(m, 'ch1_s'), s2 = ctx.I(m, 'ch2_s'); return a.map((v, i) => v / 5 * s1[i] + b[i] / 5 * s2[i]); },
    pam2: (ctx, m) => { const a = pamClk(ctx, m, 0), b = pamClk(ctx, m, .5), s1 = ctx.I(m, 'ch1_s'), s2 = ctx.I(m, 'ch2_s'), y = Z(ctx); let h1 = 0, h2 = 0;
      for (let i = 0; i < ctx.N; i++) { if (a[i] > 2.5 && !(a[i - 1] > 2.5)) h1 = s1[i]; if (b[i] > 2.5 && !(b[i - 1] > 2.5)) h2 = s2[i]; y[i] = a[i] / 5 * h1 + b[i] / 5 * h2; } return y; },
  },
};
const pamFp = m => 2000 + 8000 * m.p.fp, pamDuty = m => 0.05 + 0.45 * m.p.dk;
function pamClk(ctx, m, sh) {
  return ctx.memo(m.id + ':clk' + sh, () => { const fp = pamFp(m), d = pamDuty(m), du = fp / FS, y = map(ctx, t => { const u = frac(fp * t - sh); return 5 * (Math.max(0, Math.min(u + du, d) - u) + Math.max(0, Math.min(u + du, 1 + d) - Math.max(u, 1))) / du; })   /* edge samples carry the fraction of the sample period that is high, like a continuous pulse */; y.meta = { fp, d }; return y; });
}
MODS.pamdem = {
  name: 'PAM Demodulator', no: '736 071', w: 360,
  params: [{ k: 'dt', label: 'Time shift Δt knob', type: 'range', min: 0, max: 1, step: 0.001 }, { k: 'th', label: 'Hold time knob T_H', type: 'range', min: 0, max: 1, step: 0.001 }],
  def: { dt: 0, th: 0.5 },
  draw: [
    D.L([[40, 215], [82, 215]], 1), D.B(82, 194, 56, 42, 'dmux'), D.T(110, 188, 'DMUX', 9),
    D.L([[138, 206], [160, 206], [160, 110], [188, 110]], 1), D.L([[138, 224], [160, 224], [160, 345], [188, 345]], 1),
    D.L([[248, 110], [262, 110]], 1), D.B(262, 90, 46, 40, 'lp'), D.T(285, 84, 'CH1  3.4 kHz', 8), D.L([[308, 110], [318, 110]]),
    D.L([[248, 345], [262, 345]], 1), D.B(262, 325, 46, 40, 'lp'), D.T(285, 319, 'CH2  3.4 kHz', 8), D.L([[308, 345], [318, 345]]),
    D.L([[40, 345], [110, 345], [110, 312]], 1), D.B(86, 270, 48, 42, 'dly'), D.T(110, 264, 'Δt', 10), D.L([[110, 270], [110, 256], [110, 236]], 1),
    D.L([[160, 280], [196, 280]], 1), D.B(196, 262, 46, 36, 'tx', 'S & H'), D.L([[242, 280], [252, 280]]), D.L([[110, 330], [219, 330], [219, 298]], 1),
  ],
  extraSvg: m => knob(m, 'dt', 60, 290, 15) + knob(m, 'th', 219, 228, 13) + `<text x="219" y="208" text-anchor="middle" font-size="8">T<tspan font-size="6" dy="2">H</tspan></text>`,
  sockets: [sk('pam_in', 30, 215, 'PAM', 'in', 'b'), sk('clock_in', 30, 345, 'CLOCK', 'in', 'b'), sk('dm1', 200, 110, '', 'out', 'b'), sk('f1_in', 236, 110, '', 'in', 'b'), sk('f1_out', 330, 110, 'OUT', 'out', 'b'),
    sk('dm2', 200, 345, '', 'out', 'b'), sk('f2_in', 236, 345, '', 'in', 'b'), sk('f2_out', 330, 345, 'OUT', 'out', 'b'), sk('sh_out', 264, 280, '', 'out', 'b')],
  out: {
    dm1: (ctx, m) => pamGate(ctx, m, 0), dm2: (ctx, m) => pamGate(ctx, m, .5),
    f1_out: (ctx, m) => butter(ctx.I(m, 'f1_in'), 3400, 4, 2),
    f2_out: (ctx, m) => butter(ctx.I(m, 'f2_in'), 3400, 4, 2),
    sh_out: (ctx, m) => { if (!ctx.C(m, 'clock_in')) return Z(ctx); const c = ctx.I(m, 'clock_in'), x = ctx.I(m, 'pam_in'), mt = c.meta || { fp: 5000 }, H = Math.max(1, Math.round((0.05 + 0.95 * m.p.th) * FS / mt.fp)), y = Z(ctx); let h = 0, k = 1e9; for (let i = 1; i < ctx.N; i++) { if (c[i] > 2.5 && c[i - 1] <= 2.5) { h = x[i]; k = 0; } y[i] = k++ < H ? h : 0; } return y; },   // T_H: hold time of the S&H
  },
};
function pamGate(ctx, m, sh) {
  if (!ctx.C(m, 'clock_in')) return Z(ctx);
  const c = ctx.I(m, 'clock_in'), x = ctx.I(m, 'pam_in'), meta = c.meta || { fp: 5000 };
  const Tp = 1 / meta.fp, P = Math.round(Tp * FS), n = Math.round((m.p.dt * Tp / 2 + sh * Tp) * FS), y = Z(ctx);
  for (let i = 0; i < ctx.N; i++) { let j = i - n; while (j < 0) j += P; y[i] = x[i] * Math.min(1, Math.max(0, c[j] / 5)); }
  return y;
}

/* ---- ASK/FSK/PSK modulator 736 331 / demodulator 736 341 (photos) ---- */
const modeCtl = (m, x) => `<rect x="${x}" y="262" width="146" height="140" rx="8" fill="#b9bec5"/><text x="${x + 73}" y="280" text-anchor="middle" font-size="11" fill="#222">SET MODE</text>
  <rect x="${x + 14}" y="288" width="118" height="32" rx="3" fill="#1b0606"/><text x="${x + 73}" y="312" text-anchor="middle" font-family="'Share Tech Mono',monospace" font-size="21" fill="#ff2a1a" ${isOn(m) ? 'filter="url(#glow)"' : ''}>${isOn(m) ? (m.p.ana ? 'ANA ' + m.p.mode[0] : m.p.mode) : ''}</text>
  <g class="ctl" data-m="${m.id}" data-tog="ana"><circle cx="${x + 28}" cy="334" r="4" fill="${isOn(m) && m.p.ana ? '#ffd23f' : '#666'}"/><text x="${x + 38}" y="338" font-size="10">ANA</text><circle cx="${x + 28}" cy="350" r="4" fill="${isOn(m) && !m.p.ana ? '#ffd23f' : '#666'}"/><text x="${x + 38}" y="354" font-size="10">DIG</text><circle cx="${x + 110}" cy="342" r="12" fill="#1a1a1a"/></g>
  ${knob(m, 'mode', x + 73, 380, 15, true)}`;
MODS.askmod = {
  name: 'ASK/FSK/PSK Modulator', no: '736 331', w: 200,
  params: [{ k: 'ana', label: 'ANA / DIG', type: 'toggle', on: 'ANA', off: 'DIG' }, { k: 'mode', label: 'Mode', type: 'select', opts: ASK_MODES.map(c => [c, c + ' — ' + MODE_NAMES[c]]) }],
  def: { ana: false, mode: 'A_11' },
  draw: [D.L([[36, 215], [44, 215]]), D.B(44, 192, 46, 46, 'ad'), D.L([[30, 203], [30, 170], [104, 170], [104, 203]]), D.L([[90, 215], [92, 215]]),
    D.L([[116, 215], [124, 215]]), D.B(124, 192, 40, 46, 'mod'), D.B(124, 104, 40, 40, 'osc'), D.L([[144, 144], [144, 192]], 1), D.T(156, 172, 'fc', 9), D.L([[164, 215], [168, 215]])],
  extraSvg: m => modeCtl(m, 26),
  sockets: [sk('tx_in', 24, 215, 'TX IN', 'in', 'b'), sk('mod_in', 104, 215, 'MOD IN', 'out', 'b'), sk('tx_out', 176, 215, 'TX OUT', 'out', 'b')],
  out: {
    mod_in: (ctx, m) => askBits(ctx, m).map(v => v * 5),
    tx_out: (ctx, m) => {
      const x = ctx.I(m, 'tx_in'), t = ctx.t, md = m.p.mode;
      if (m.p.ana) {
        if (md[0] === 'A') return x.map((v, i) => AC * (1 + 0.2 * v) * Math.cos(TAU * FC * t[i]));
        if (md[0] === 'P') return x.map((v, i) => AC * Math.cos(TAU * FC * t[i] + 0.3 * v));
        let a = 0; return x.map(v => { a += TAU * (FC + 500 * v) / FS; return AC * Math.cos(a); });
      }
      const d = askBits(ctx, m), soft = /_2$|_12|_22/.test(md) ? smooth(smooth(d, 60), 60) : d;
      if (md[0] === 'A') { const lo = md.startsWith('A_2') ? AC / 3 : 0; return soft.map((v, i) => (lo + (AC - lo) * v) * Math.cos(TAU * FC * t[i])); }
      if (md[0] === 'P') return soft.map((v, i) => AC * Math.cos(TAU * FC * t[i] + Math.PI * v));
      let a = TAU * 15000 * t[0]; return soft.map(v => { a += TAU * (15000 + 10000 * v) / FS; return AC * Math.cos(a); });
    },
  },
};
function askBits(ctx, m) {
  return ctx.memo(m.id + ':bits', () => { const x = ctx.I(m, 'tx_in'), y = Z(ctx); let s = m.hyst ?? 0; for (let i = 0; i < ctx.N; i++) { if (x[i] > 1.2) s = 1; else if (x[i] < 0.4) s = 0; y[i] = s; } m.hyst = s; return y; });
}
MODS.askdem = {
  name: 'ASK/FSK/PSK Demodulator', no: '736 341', w: 200,
  params: [{ k: 'ana', label: 'ANA / DIG', type: 'toggle', on: 'ANA', off: 'DIG' }, { k: 'mode', label: 'Demodulation type', type: 'select', opts: ASK_MODES.map(c => [c, c + ' (type ' + c[0] + ')']) }],
  def: { ana: false, mode: 'A_11' },
  draw: [D.L([[36, 215], [40, 215]]), D.B(40, 192, 42, 46, 'dem'), D.B(40, 104, 42, 40, 'osc'), D.L([[61, 144], [61, 192]], 1), D.T(73, 172, 'fc', 9), D.L([[82, 215], [92, 215]]),
    D.L([[116, 215], [124, 215]]), D.B(124, 192, 44, 46, 'da'), D.L([[104, 203], [104, 170], [176, 170], [176, 203]])],
  extraSvg: m => modeCtl(m, 26),
  sockets: [sk('rx_in', 24, 215, 'RX IN', 'in', 'b'), sk('d_out', 104, 215, 'D OUT', 'out', 'b'), sk('rx_out', 176, 215, 'RX OUT', 'out', 'b')],
  out: {
    d_out: (ctx, m) => askDemod(ctx, m).map(v => v * 5),
    rx_out: (ctx, m) => m.p.ana ? askAna(ctx, m) : askDemod(ctx, m).map(v => v ? 5 : -5),   // ANA: the analog demodulated signal (before the comparator)
  },
};
/* analog demodulation for the modulator's ANA modes: AM envelope, FM discriminator, PM phase detector — scaled back to the message volts */
function askAna(ctx, m) {
  return ctx.memo(m.id + ':ana', () => {
    const x = ctx.I(m, 'rx_in'), ty = m.p.mode[0], i0 = ctx.i0; let y;
    if (ty === 'A') { const env = butter(x.map(Math.abs), 3000, 2); y = env.map(v => (v * Math.PI / 2 / AC - 1) / 0.2); }
    else if (ty === 'F') { const { f } = analytic(x); y = butter(f.map(v => (Math.max(5000, Math.min(35000, v)) - FC) / 500), 3000, 2); }
    else { const t = ctx.t, I = butter(x.map((v, i) => v * Math.cos(TAU * FC * t[i])), 3000, 2), Q = butter(x.map((v, i) => -v * Math.sin(TAU * FC * t[i])), 3000, 2); y = I.map((v, i) => Math.atan2(Q[i], v) / 0.3); }
    let mu = 0; for (let i = i0; i < ctx.N; i++) mu += y[i]; mu /= (ctx.N - i0); if (ty !== 'P') for (let i = 0; i < ctx.N; i++) y[i] -= mu;
    return y.map(v => Math.max(-12, Math.min(12, v)));
  });
}
function askDemod(ctx, m) {
  return ctx.memo(m.id + ':dem', () => {
    const x = ctx.I(m, 'rx_in'), t = ctx.t, ty = m.p.mode[0]; let y;
    if (ty === 'A') y = butter(x.map(Math.abs), 2500, 2);
    else if (ty === 'F') { const { f } = analytic(x); y = butter(f.map(v => Math.max(5000, Math.min(35000, v))), 2500, 2).map(v => v - 20000); }
    else y = butter(x.map((v, i) => -v * Math.cos(TAU * FC * t[i])), 2500, 2);
    const i0 = ctx.i0; let mn = Infinity, mx = -Infinity; for (let i = i0; i < ctx.N; i++) { if (y[i] < mn) mn = y[i]; if (y[i] > mx) mx = y[i]; }
    const thr = ty === 'A' ? (mn + mx) / 2 : 0, hy = (mx - mn) * 0.08, ok = (mx - mn) > (ty === 'F' ? 1500 : 0.15);
    const d = Z(ctx); let s = 0;
    for (let i = 0; i < ctx.N; i++) { if (ok) { if (y[i] > thr + hy) s = 1; else if (y[i] < thr - hy) s = 0; } d[i] = s; }
    return d;
  });
}

/* ---- PCM modulator 736 101 / demodulator 736 111 (manual figure + photo) ---- */
const MU = 255, compand = x => Math.sign(x) * 10 * Math.log(1 + MU * Math.min(1, Math.abs(x) / 10)) / Math.log(1 + MU), expand = y => Math.sign(y) * 10 * (Math.pow(1 + MU, Math.min(1, Math.abs(y) / 10)) - 1) / MU;
const PCM_FS = 16000;
const qCurve = (x, y, nl) => `<rect x="${x}" y="${y}" width="86" height="80" fill="#f4f5f6" stroke="#222" stroke-width="1.6"/><path d="M${x + 6},${y + 40} h74 M${x + 43},${y + 6} v68" stroke="#888" stroke-dasharray="3 3"/><path d="${nl ? `M${x + 8},${y + 72} C${x + 30},${y + 70} ${x + 34},${y + 10} ${x + 78},${y + 8}` : `M${x + 8},${y + 72} L${x + 78},${y + 8}`}" fill="none" stroke="#222" stroke-width="1.8"/>`;
MODS.pcmmod = {
  name: 'PCM Modulator', no: '736 101', w: 330,
  params: [{ k: 'dc', label: 'DC source −10…+10 V (potentiometer)', type: 'range', min: -10, max: 10, step: 0.05 }, { k: 'sweep', label: 'Turn the potentiometer slowly from −10 V to +10 V during the measurement', type: 'toggle', on: 'Sweep', off: 'Fixed' },
    { k: 'nl', label: 'MODE', type: 'select', opts: [['lin', 'PCM — linear'], ['nl', 'PCM — non-linear (compressor)'], ['dpcm', 'DPCM (difference + predictor)']] }, { k: 'mask', label: 'Active bits — SELECT moves the cursor, ON/OFF switches that bit', type: 'bits' }],
  def: { dc: -10, sweep: false, nl: 'lin', mask: 127, sel: 0 },
  draw: [D.L([[40, 240], [64, 240], [64, 140], [100, 140]], 1), D.N(64, 240), D.L([[64, 240], [64, 300], [92, 300]], 1),
    D.B(50, 292, 36, 62, 'tx2', '−10V|+10V'),
    D.L([[186, 140], [204, 140]], 1), D.R(92, 270, 98, 80, ''), D.B(110, 316, 64, 26, 'tx', 'PREDICTOR'), D.L([[142, 316], [142, 308]], 1), D.L([[142, 288], [142, 230]], 1),
    D.B(214, 96, 26, 196, ''), D.B(256, 96, 26, 196, ''), D.T(227, 110, 'A', 10), D.T(227, 284, 'D', 10), D.T(269, 110, 'P', 10), D.T(269, 284, 'S', 10),
    D.L([[282, 194], [290, 194]]), D.T(248, 312, 'ACTIVE BITS', 8), D.L([[40, 345], [44, 345], [44, 398], [300, 398], [300, 300], [269, 300], [269, 292]]),
  ],
  extraSvg: m => `${qCurve(100, 100, m.p.nl === 'nl')}${pcmLeds(m, 248, 106)}
    <g class="ctl" data-m="${m.id}" data-tog="nl"><circle cx="160" cy="72" r="7" fill="${isOn(m) ? '#ff2a1a' : '#5b1a14'}" ${isOn(m) ? 'filter="url(#glow)"' : ''}/><text x="172" y="76" font-size="8">MODE</text></g>
    <circle cx="110" cy="96" r="3" fill="${isOn(m) && m.p.nl !== 'dpcm' ? '#ff2a1a' : '#5b1a14'}"/><text x="116" y="99" font-size="7">PCM ${m.p.nl === 'nl' ? 'non-lin' : m.p.nl === 'lin' ? 'linear' : ''}</text><circle cx="110" cy="262" r="3" fill="${isOn(m) && m.p.nl === 'dpcm' ? '#ff2a1a' : '#5b1a14'}"/><text x="116" y="265" font-size="7">DPCM</text>
    <g class="ctl" data-m="${m.id}" data-tog="sel"><circle cx="248" cy="62" r="7" fill="${isOn(m) ? '#ff2a1a' : '#5b1a14'}"/><text x="258" y="66" font-size="8">SELECT</text></g><g class="ctl" data-m="${m.id}" data-tog="onoff"><circle cx="248" cy="82" r="7" fill="${isOn(m) ? '#ff2a1a' : '#5b1a14'}"/><text x="258" y="86" font-size="8">ON/OFF</text></g>
    ${knob(m, 'dc', 68, 374, 11)}`,
  sockets: [sk('pam_in', 30, 240, 'PAM', 'in', 'l'), sk('dc_out', 30, 290, '', 'out', 'n'), sk('pcm_out', 300, 194, 'PCM', 'out', 'b'), sk('clk_in', 30, 345, 'CLOCK', 'in', 'l'), sk('pred', 142, 298, '', 'out', 'r')],
  out: {
    dc_out: (ctx, m) => m.p.sweep ? map(ctx, t => Math.max(-10, Math.min(10, -10 + 20 * (t - ctx.t0) / (ctx.t1 - ctx.t0)))) : map(ctx, () => m.p.dc),
    pcm_out: (ctx, m) => pcmEnc(ctx, m), pred: (ctx, m) => { pcmEnc(ctx, m); return m.predArr || Z(ctx); },
  },
};
function pcmLeds(m, cx, y0) {
  const c = m.code ?? 0; let s = '';
  for (let b = 7; b >= 0; b--) { const yy = y0 + (7 - b) * 22 + 12, on = isOn(m) && (c >> b) & 1, act = b === 7 || ((m.p.mask ?? 127) >> b) & 1;
    if (m.type === 'pcmmod' && b < 7 && m.p.sel === b) s += `<circle cx="${cx}" cy="${yy}" r="8.5" fill="none" stroke="#f59e0b" stroke-width="2"/>`; s += `<circle cx="${cx}" cy="${yy}" r="5" fill="${on ? (m.type === 'pcmmod' ? '#ff3a2a' : '#29e36a') : act ? (m.type === 'pcmmod' ? '#5b1a14' : '#1d4a2b') : '#9aa0a8'}" ${on ? 'filter="url(#glow)"' : ''}/>${b === 0 ? `<text x="${cx}" y="${yy + 16}" text-anchor="middle" font-size="7">LSB</text>` : ''}`; }
  return s;
}
/* PCM / DPCM encoder. Samples at its own 16 kHz clock, or — when CLOCK is bridged from the PAM modulator —
   in the middle of every PAM pulse (CH1 and CH2 slots), so the frames carry the TDM channels. */
const pcmQ = (v, mask) => { const q = Math.min(127, Math.floor(Math.abs(v) / (10 / 128))) & mask; return (v >= 0 ? 128 : 0) | q; };
const pcmV = c => (c & 128 ? 1 : -1) * ((c & 127) + .5) * (10 / 128);
function pcmFrames(ctx, m) {
  if (!ctx.C(m, 'clk_in')) { const spf = FS / PCM_FS, f = []; for (let k = 0; ; k++) { const i = Math.round(k * spf); if (i >= ctx.N) break; f.push({ i, ch: k % 2 ? 2 : 1 }); } return { f, clk: null }; }   // internal clock: frames alternate CH1 / CH2 slots
  const c = ctx.I(m, 'clk_in'), meta = c.meta || { fp: 5000, d: .5 }, Tp = FS / meta.fp, mid = Math.round(meta.d * Tp / 2), f = [];
  for (let i = 1; i < ctx.N; i++) if (c[i] > 2.5 && c[i - 1] <= 2.5) { f.push({ i: i + mid, ch: 1 }); f.push({ i: Math.round(i + Tp / 2 + mid), ch: 2 }); }
  return { f: f.filter(x => x.i < ctx.N).sort((a, b) => a.i - b.i), clk: c };
}
function pcmEnc(ctx, m) {
  return ctx.memo(m.id + ':enc', () => {
    const x = ctx.I(m, 'pam_in'), y = Z(ctx), pr = Z(ctx), codes = [], mask = m.p.mask & 127, { f, clk } = pcmFrames(ctx, m);
    let xh = 0;
    f.forEach((fr, k) => {
      const i = fr.i; let v = x[i], c;
      if (m.p.nl === 'dpcm') { c = pcmQ(v - xh, mask); xh = Math.max(-10, Math.min(10, xh + pcmV(c))); }
      else { if (m.p.nl === 'nl') v = compand(v); c = pcmQ(v, mask); }
      codes.push({ i, c, ch: fr.ch });
      const e = k + 1 < f.length ? f[k + 1].i : Math.min(ctx.N, i + FS / PCM_FS);
      for (let b = 0; b < 8; b++) { const a0 = i + Math.round(b * (e - i) / 8), a1 = i + Math.round((b + 1) * (e - i) / 8); for (let j = a0; j < a1 && j < ctx.N; j++) y[j] = (c >> (7 - b)) & 1 ? 5 : 0; }
      for (let j = i; j < e && j < ctx.N; j++) pr[j] = xh;
    });
    m.code = codes.length ? codes[codes.length - 1].c : 0; m.predArr = pr; y.meta = { codes, clk }; return y;
  });
}
MODS.pcmdem = {
  name: 'PCM Demodulator', no: '736 111', w: 330,
  params: [{ k: 'nl', label: 'MODE', type: 'select', opts: [['lin', 'PCM — linear'], ['nl', 'PCM — non-linear (expander)'], ['dpcm', 'DPCM (predictor)']] }, { k: 'ch', label: 'LED display', type: 'toggle', on: 'CH2', off: 'CH1' }],
  def: { nl: 'lin', ch: false },
  draw: [D.L([[40, 194], [50, 194]], 1), D.B(50, 96, 26, 196, ''), D.B(92, 96, 26, 196, ''), D.T(63, 110, 'S', 10), D.T(63, 284, 'P', 10), D.T(105, 110, 'D', 10), D.T(105, 284, 'A', 10), D.T(84, 312, 'HIGH BITS', 8),
    D.L([[118, 194], [140, 194]]), D.L([[164, 194], [180, 194], [180, 140], [196, 140]], 1), D.L([[282, 140], [300, 140], [300, 182]]),
    D.R(186, 270, 98, 80, ''), D.B(203, 316, 64, 26, 'tx', 'PREDICTOR'), D.L([[235, 316], [235, 308]], 1), D.L([[235, 288], [235, 230]], 1), D.L([[60, 350], [288, 350]]), D.T(84, 66, 'CH1   CH2', 8)],
  extraSvg: m => `${qCurve(196, 100, m.p.nl === 'nl')}${pcmLeds(m, 84, 106)}<g class="ctl" data-m="${m.id}" data-tog="nl"><circle cx="246" cy="72" r="7" fill="${isOn(m) ? '#ff2a1a' : '#5b1a14'}" ${isOn(m) ? 'filter="url(#glow)"' : ''}/><text x="258" y="76" font-size="8">MODE</text></g>
    <circle cx="206" cy="96" r="3" fill="${isOn(m) && m.p.nl !== 'dpcm' ? '#ff2a1a' : '#5b1a14'}"/><text x="212" y="99" font-size="7">PCM ${m.p.nl === 'nl' ? 'non-lin' : m.p.nl === 'lin' ? 'linear' : ''}</text><circle cx="206" cy="262" r="3" fill="${isOn(m) && m.p.nl === 'dpcm' ? '#ff2a1a' : '#5b1a14'}"/><text x="212" y="265" font-size="7">DPCM</text>${[[66, false], [102, true]].map(([x, c]) => `<circle cx="${x}" cy="58" r="3.5" fill="${isOn(m) && !!m.p.ch === c ? '#29e36a' : '#1d4a2b'}" ${isOn(m) && !!m.p.ch === c ? 'filter="url(#glow)"' : ''}><title>LED display shows the ${c ? 'CH2' : 'CH1'} time slot</title></circle>`).join('')}<g class="ctl" data-m="${m.id}" data-tog="ch"><title>CH1 / CH2 — choose which time slot the bit LEDs display</title><circle cx="84" cy="80" r="6" fill="#ccc" stroke="#555"/><line x1="84" y1="80" x2="${m.p.ch ? 92 : 76}" y2="70" stroke="#888" stroke-width="3" stroke-linecap="round"/></g>`,
  sockets: [sk('pcm_in', 30, 194, 'PCM', 'in', 'b'), sk('pam_out', 300, 194, 'PAM', 'out', 'b'), sk('mid', 152, 194, '', 'node', 'n'), sk('clock', 300, 350, 'CLOCK', 'out', 'b'), sk('pred', 235, 298, '', 'out', 'r')],
  out: {
    pam_out: (ctx, m) => pcmDec(ctx, m).y,
    pred: (ctx, m) => pcmDec(ctx, m).pr,
    clock: (ctx, m) => { const x = ctx.I(m, 'pcm_in'); if (!(x.meta && x.meta.clk)) return Z(ctx); const c = x.meta.clk, mt = c.meta || { fp: 5000, d: .5 }, D = Math.round(mt.d * FS / mt.fp / 2) + 8, y = Z(ctx); for (let i = D; i < ctx.N; i++) y[i] = c[i - D]; y.meta = mt; return y; },   // clock re-timed by the decoding delay
  },
};
/* decoder: the output holds every decoded frame (CH1 and CH2 slots alternate when TDM is used) */
function pcmDec(ctx, m) {
  return ctx.memo(m.id + ':dec', () => {
    const x = ctx.I(m, 'pcm_in'), y = Z(ctx), pr = Z(ctx), codes = x.meta && x.meta.codes; m.code = 0; if (!codes) return { y, pr };
    let ci = 0, v = 0, xh = 0, want = m.p.ch ? 2 : 1;
    for (let i = 0; i < ctx.N; i++) {
      while (ci < codes.length && codes[ci].i + 8 <= i) { const { c, ch } = codes[ci++];
        if (m.p.nl === 'dpcm') { xh = Math.max(-10, Math.min(10, xh + pcmV(c))); v = xh; } else { v = pcmV(c); if (m.p.nl === 'nl') v = expand(v); }
        if (ch === want || !codes.some(q => q.ch === 2)) m.code = c; }
      y[i] = v; pr[i] = xh;
    }
    return { y, pr };
  });
}

/* ---- Noise generator: a transmission channel that adds band-limited white noise (Exp 3) ---- */
const NOISE_RMS = { off: 0, '-30': 0.5 * Math.pow(10, -30 / 20), '-12': 0.5 * Math.pow(10, -12 / 20), '0': 0.5 };
const NOISE_BW = 46200;    // equivalent noise bandwidth of the 45 kHz, 4th-order band limit
const NLV = ['off', '-30', '-12', '0'];
MODS.noise = {
  name: 'Noise Generator', no: 'channel', w: 210,
  params: [{ k: 'lvl', label: 'Noise level', type: 'select', opts: [['off', 'OFF'], ['-30', '−30 dB'], ['-12', '−12 dB'], ['0', '0 dB']] }],
  def: { lvl: 'off' },
  draw: [D.L([[36, 215], [74, 215]], 1), D.B(74, 190, 50, 50, 'sum'), D.L([[124, 215], [174, 215]]), D.B(74, 300, 50, 50, ''), D.L([[99, 300], [99, 240]], 1), D.T(99, 366, 'white noise', 8), D.T(105, 170, 'CHANNEL', 9)],
  extraSvg: m => { const i = NLV.indexOf(m.p.lvl), a = (-120 + 80 * i) * Math.PI / 180, n = []; for (let k = 0; k < 40; k++) n.push(`${78 + k},${325 + 14 * Math.sin(k * 7.3) * Math.cos(k * 2.1)}`);
    return `<polyline points="${n.join(' ')}" fill="none" stroke="#222" stroke-width="1"/>
    <g class="ctl" data-m="${m.id}" data-tog="lvl"><circle cx="160" cy="320" r="17" fill="url(#knobd)" stroke="#000"/><line x1="160" y1="320" x2="${160 + 13 * Math.sin(a)}" y2="${320 - 13 * Math.cos(a)}" stroke="#eee" stroke-width="2.5"/>
    ${NLV.map((l, k) => { const b = (-120 + 80 * k) * Math.PI / 180; return `<text x="${160 + 30 * Math.sin(b)}" y="${323 - 30 * Math.cos(b)}" text-anchor="middle" font-size="7.5" font-weight="${k === i ? 700 : 400}" fill="${k === i ? '#e0115f' : '#333'}">${l === 'off' ? 'OFF' : l + ' dB'}</text>`; }).join('')}</g>`; },
  sockets: [sk('n_in', 26, 215, 'IN', 'in', 'b'), sk('n_out', 184, 215, 'OUT', 'out', 'b'), sk('noise', 99, 386, '', 'out', 'r')],
  out: {
    noise: (ctx, m) => noiseSig(ctx, m),
    n_out: (ctx, m) => { const a = ctx.I(m, 'n_in'), n = noiseSig(ctx, m); return a.map((v, i) => v + n[i]); },
  },
};
function noiseSig(ctx, m) {
  return ctx.memo(m.id + ':n', () => { const s = NOISE_RMS[m.p.lvl]; if (!s) return Z(ctx); let seed = 12345;
    const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, g = new Float64Array(ctx.N);
    for (let i = 0; i < ctx.N; i++) g[i] = Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(TAU * r());
    const b = butter(g, 45000, 4); let p = 0; for (let i = ctx.i0; i < ctx.N; i++) p += b[i] * b[i]; const k = s / Math.sqrt(p / (ctx.N - ctx.i0));
    return b.map(v => v * k); });
}

/* ---- Delta modulator 736 041 (photo) / demodulator ---- */
const DM_S = 1000;   // slope capability of LDM (V/s)
const dmPlug = (m, a) => S.wires.some(w => (w.a === m.id + '.' + a && w.b === m.id + '.int_in') || (w.b === m.id + '.' + a && w.a === m.id + '.int_in'));
const dmMode = m => dmPlug(m, 'ldm') ? 'L' : dmPlug(m, 'dcdm') ? 'D' : 'O';
function dmRun(ctx, m, bitsIn) {
  return ctx.memo(m.id + ':dm', () => {
    const fclk = bitsIn ? bitsIn.fclk : 10000 + 90000 * m.p.ck, mode = dmMode(m), sm = bitsIn ? null : ctx.I(m, 'sm_in'), N = ctx.N, t = ctx.t;
    const r = { x: Z(ctx), ldm: Z(ctx), dcdm: Z(ctx), rz: Z(ctx), cmp: Z(ctx), clk: Z(ctx), bits: [], fclk };
    let x = 0, v1 = 0, last = [], b = 1, tick = -1, step = 0, nh = Math.max(1, Math.round(FS / fclk / 2)), k = 0, c = 0;
    for (let i = 0; i < N; i++) {
      const tk = Math.floor((t[i] - t[0]) * fclk);
      if (tk !== tick) {
        tick = tk; b = bitsIn ? (bitsIn.bits[k++] ?? 1) : (sm[i] >= x ? 1 : -1); if (!bitsIn) r.bits.push(b);
        last.push(b); if (last.length > 3) last.shift();
        const eq = last.length === 3 && last[0] === last[1] && last[1] === last[2];
        v1 = Math.max(0, Math.min(1, v1 + (eq ? 0.12 : -0.04)));
        step = DM_S / fclk * (mode === 'D' ? 1 + 5 * v1 : 1); nh = Math.max(1, Math.round(FS / fclk / 2)); c = 0;
      }
      const inP = (c++) < nh;
      r.ldm[i] = inP ? b * 1.5 : 0; r.dcdm[i] = inP ? b * 1.5 * (1 + 5 * v1) : 0; r.rz[i] = inP ? b * 5 : 0; r.cmp[i] = b * 5; r.clk[i] = inP ? 5 : 0;
      if (mode !== 'O' && inP) x += b * step / nh;
      r.x[i] = x;
    }
    return r;
  });
}
MODS.dmod = {
  name: 'Delta Modulator', no: '736 041', w: 380,
  params: [{ k: 'ck', label: 'Clock frequency knob fCL', type: 'range', min: 0, max: 1, step: 0.001 }],
  def: { ck: 1 },
  draw: [D.L([[40, 215], [64, 215], [64, 160], [80, 160]]), D.L([[102, 160], [126, 160]], 1), D.B(126, 136, 52, 48, 'cmp'), D.T(118, 154, '+', 10), D.T(118, 182, '−', 12), D.L([[178, 160], [196, 160]]),
    D.L([[208, 160], [232, 160], [232, 200]], 1), D.B(206, 200, 40, 42, 'tx', 'C'), D.B(246, 200, 40, 42, 'tx', 'D'), D.B(286, 200, 22, 42, ''), D.B(308, 200, 22, 42, ''),
    D.B(276, 86, 50, 50, 'Gp'), D.L([[301, 136], [301, 150], [226, 150], [226, 200]], 1),
    D.L([[266, 242], [266, 256], [336, 256], [336, 124], [342, 124]], 1), D.T(352, 108, 'bipolar RZ', 8, 'end'),
    D.B(246, 268, 94, 34, 'tx', 'COMPRESSOR'), D.L([[296, 242], [296, 268]], 1), D.L([[318, 242], [318, 268]], 1), D.L([[293, 302], [293, 330]], 1),
    D.B(156, 268, 56, 44, 'tx', 'RZ/NRZ'), D.L([[266, 256], [184, 256], [184, 268]], 1), D.L([[184, 312], [184, 350]], 1),
    D.B(166, 350, 50, 42, ''), D.L([[166, 390], [216, 352]]), D.T(205, 388, '≈', 12), D.B(236, 350, 48, 42, 'int', '1'), D.L([[284, 371], [293, 371], [293, 352]]), D.L([[236, 371], [216, 371]], 1),
    D.L([[166, 371], [60, 371], [60, 342]], 1), D.L([[150, 320], [184, 320]]),
    D.B(84, 228, 50, 48, 'int', '2'), D.L([[109, 310], [109, 276]], 1), D.L([[109, 228], [109, 212]]), D.L([[109, 192], [109, 176], [126, 176]], 1),
  ],
  extraSvg: m => `${knob(m, 'ck', 182, 90, 17)}<text x="182" y="126" text-anchor="middle" font-size="9">f CL</text>`,
  sockets: [sk('sm_in', 30, 215, '', 'in', 'n'), sk('sm', 90, 160, 'S<tspan font-size="7" dy="2">M</tspan>', 'node', 't'), sk('x', 109, 202, 'X', 'out', 'l'), sk('cmp', 202, 160, '', 'out', 't'), sk('rz', 354, 124, '', 'out', 'b'), sk('clk', 301, 72, '', 'out', 't'),
    sk('dcdm', 60, 330, 'DCDM', 'out', 'b'), sk('int_in', 109, 320, '∫₂', 'in', 'b'), sk('ldm', 150, 320, 'LDM', 'out', 'b')],
  links: [['sm_in', 'sm']],
  out: {
    x: (ctx, m) => dmRun(ctx, m).x, ldm: (ctx, m) => dmRun(ctx, m).ldm, dcdm: (ctx, m) => dmRun(ctx, m).dcdm, cmp: (ctx, m) => dmRun(ctx, m).cmp, clk: (ctx, m) => dmRun(ctx, m).clk,
    rz: (ctx, m) => { const r = dmRun(ctx, m), y = r.rz.slice(); y.meta = { bits: r.bits, fclk: r.fclk }; return y; },
  },
};
MODS.ddem = {
  name: 'Delta Demodulator', no: '736 051', w: 290,
  params: [], def: {},
  draw: [D.L([[40, 215], [70, 215]], 1), D.B(70, 190, 56, 50, 'tx', 'DECODE'), D.L([[126, 215], [140, 215], [140, 250]], 1), D.B(115, 250, 50, 46, 'int', ''), D.L([[140, 320], [140, 296]], 1),
    D.L([[165, 273], [184, 273]]), D.L([[208, 273], [214, 273]], 1), D.B(214, 250, 44, 46, 'lp'), D.T(236, 310, '3.4 kHz', 8), D.L([[258, 273], [262, 273], [262, 227]])],
  sockets: [sk('rz_in', 30, 215, 'RZ IN', 'in', 'b'), sk('dcdm', 92, 330, 'DCDM', 'out', 'b'), sk('int_in', 140, 330, '∫', 'in', 'b'), sk('ldm', 188, 330, 'LDM', 'out', 'b'), sk('x', 196, 273, '', 'out', 't'), sk('out', 262, 215, 'OUT', 'out', 't')],
  out: {
    x: (ctx, m) => ddRun(ctx, m).x, ldm: (ctx, m) => ddRun(ctx, m).ldm, dcdm: (ctx, m) => ddRun(ctx, m).dcdm,
    out: (ctx, m) => butter(ddRun(ctx, m).x, 3400, 2),
  },
};
function ddRun(ctx, m) { const r = ctx.I(m, 'rz_in'); if (!r.meta) return { x: Z(ctx), ldm: Z(ctx), dcdm: Z(ctx) }; return dmRun(ctx, m, r.meta); }

/* ---- Sensor-CASSY 2 (524 013): U inputs and their COM (earth) sockets ---- */
MODS.cassy = {
  name: 'Sensor-CASSY 2', no: '524 013', w: 170, cassy: true,
  params: [], def: {},
  draw: [],
  extraSvg: m => {
    const a = S.wires.some(w => w.a === 'cassy.ua1' || w.b === 'cassy.ua1'), b = S.wires.some(w => w.a === 'cassy.ub1' || w.b === 'cassy.ub1');
    const led = (y, on) => `<rect x="150" y="${y}" width="8" height="70" rx="4" fill="${on && S.power ? '#2bff7a' : '#1d5a34'}" ${on && S.power ? 'filter="url(#glow)"' : ''}/>`;
    return `<rect x="6" y="10" width="158" height="${PH - 20}" rx="10" fill="url(#cassyg)" stroke="#9aa1aa"/>${led(60, a)}${led(250, b)}
    ${[[34, 'INPUT A'], [224, 'INPUT B']].map(([y, l]) => `<rect x="18" y="${y}" width="124" height="176" rx="6" fill="#dfe3e8" stroke="#aab"/><text x="28" y="${y + 20}" font-size="11" font-weight="700" fill="#333">${l}</text><rect x="96" y="${y + 8}" width="40" height="16" rx="2" fill="#c5cad1"/><circle cx="110" cy="${y + 50}" r="7" fill="#7a1010"/><text x="124" y="${y + 54}" font-size="10" font-style="italic">I</text>`).join('')}
    <text x="126" y="134" font-size="11" font-style="italic">U</text><text x="126" y="324" font-size="11" font-style="italic">U</text><text x="28" y="134" font-size="8" fill="#555">±250 V</text><text x="28" y="324" font-size="8" fill="#555">±250 V</text>
    <text x="28" y="173" font-size="8" fill="#333">COM ⏚</text><text x="28" y="363" font-size="8" fill="#333">COM ⏚</text>
    <rect x="18" y="408" width="124" height="44" rx="6" fill="#dfe3e8" stroke="#aab"/><text x="80" y="434" text-anchor="middle" font-size="10" fill="#333">SENSOR-CASSY 2</text>`;
  },
  sockets: [sk('ua1', 110, 130, '', 'in', 'n'), sk('ga', 110, 170, '', 'gnd', 'n'), sk('ub1', 110, 320, '', 'in', 'n'), sk('gb', 110, 360, '', 'gnd', 'n')],
  out: {},
};

/* knob angle */
function kang(m, k) {
  const pd = MODS[m.type].params.find(p => p.k === k), v = m.p[k];
  if (k === 'mode') return (-135 + 270 * ASK_MODES.indexOf(v) / 7) * Math.PI / 180;
  if (k === 'f') return (-135 + 270 * Math.log10(Math.max(1, v)) / Math.log10(200000)) * Math.PI / 180;
  return (-135 + 270 * (v - pd.min) / (pd.max - pd.min)) * Math.PI / 180;
}
function fmtV(v) { return (v >= 0 ? ' ' : '') + v.toFixed(2); }

/* power rails: every panel has +15 V, +5 V, 0 V and -15 V rail sockets at both ends */
const RAILS = [['p15', 22], ['p5', 40], ['gnd', PH - 58], ['m15', PH - 38]];
for (const d of Object.values(MODS)) { if (d.cassy) continue; for (const [r, y] of RAILS) d.sockets.push({ id: r + 'a', x: 14, y, l: '', d: 'rail', lp: 'n', rail: r }, { id: r + 'b', x: d.w - 14, y, l: '', d: 'rail', lp: 'n', rail: r }); }
