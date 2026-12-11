/* ===================== ENGINE ===================== */
const S = { tool: 'wire', mods: {}, order: [], wires: [], hist: [], sel: null, selWire: -1, exp: null, step: 0, active: {}, color: 0, zoom: 0, pend: null,
  cas: { mode: 'time', T: 2.5, dt: 2.5, fmin: 0, fmax: 50, off: 0, run: true, a: true, b: true }, shots: [] };
Object.defineProperty(S, 'power', { get() { return !S.mods.psu || S.mods.psu.p.on; } });
const typeOf = id => id.replace(/\d+$/, '');
const sockDef = key => { const [m, s] = key.split('.'), mod = S.mods[m]; return mod && MODS[mod.type].sockets.find(x => x.id === s); };

function buildUF() {
  const par = {}, f = k => { if (!(k in par)) par[k] = k; while (par[k] !== k) k = par[k] = par[par[k]]; return k; }, un = (a, b) => { par[f(a)] = f(b); };
  for (const id of S.order) { const m = S.mods[id]; if (!m) continue; const d = MODS[m.type];
    if (!d.cassy) for (const [r] of RAILS) un(id + '.' + r + 'a', id + '.' + r + 'b');
    for (const L of d.links || []) for (let i = 1; i < L.length; i++) un(id + '.' + L[0], id + '.' + L[i]); }
  for (const w of S.wires) un(w.a, w.b);
  const mem = {}; for (const k in par) (mem[f(k)] ||= []).push(k);
  return { f, has: k => k in par, mem };
}
function powerState() {
  const U = buildUF(), panels = S.order.filter(id => id !== 'cassy' && S.mods[id]);
  const typ = {}; let short = false;
  for (const id of panels) for (const [r] of RAILS) { const k = U.f(id + '.' + r + 'a'); if (typ[k] && typ[k] !== r) short = true; typ[k] = r; }
  const pw = new Set();
  if (S.mods.psu && !short) for (const id of panels) if (id !== 'psu' && ['p15', 'gnd', 'm15'].every(r => U.f(id + '.' + r + 'a') === U.f('psu.' + r + 'a'))) pw.add(id);
  const earth = k => !short && !!S.mods.psu && U.f(k) === U.f('psu.gnda');
  return { pw, short, earth };
}
function isOn(m) { if (!S.power) return false; if (m.type === 'cassy') return true; const ps = powerState(); return !ps.short && (m.type === 'psu' || ps.pw.has(m.id)); }
const unpowered = () => { const ps = powerState(); return S.order.filter(id => id !== 'psu' && id !== 'cassy' && (ps.short || !ps.pw.has(id))); };
function netRoots() { const U = buildUF(); return { root: k => (U.has(k) ? U.f(k) : null), mem: U.mem }; }
function simulate(Tms) {
  const T = Tms / 1000, pre = 0.008, post = 0.002, N = Math.round((pre + T + post) * FS), t = new Float64Array(N), sh = S.tShift || 0;   /* sh: running time of a continuous measurement */
  for (let i = 0; i < N; i++) t[i] = i / FS - pre + sh;
  const nr = netRoots(), cache = new Map(), stack = new Set(), ps = powerState();
  const ctx = {
    t, N, i0: Math.round(pre * FS), t0: 0, t1: T,
    memo(k, fn) { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); },
    drv(m, sid) { const key = m.id + '.' + sid, r = nr.root(key); if (!r) return null; for (const k of nr.mem[r]) if (k !== key && sockDef(k)?.d === 'out') return k; return null; },
    C(m, sid) { return !!this.drv(m, sid); },
    I(m, sid) { const k = this.drv(m, sid); if (!k) return new Float64Array(N); const [a, b] = k.split('.'); return this.out(a, b); },
    out(mid, sid) {
      const key = mid + '.' + sid; if (cache.has(key)) return cache.get(key);
      let v; const m = S.mods[mid];
      if (!S.power || ps.short || !m || (m.type !== 'cassy' && m.type !== 'psu' && !ps.pw.has(mid)) || stack.has(key) || !MODS[m.type].out[sid]) v = new Float64Array(N);
      else { stack.add(key); v = MODS[m.type].out[sid](ctx, m); stack.delete(key); }
      cache.set(key, v); return v;
    },
  };
  return ctx;
}

/* ===================== UI ===================== */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLORS = ['#e01b3c', '#1f6fe5', '#1d1d1d', '#f2b705', '#1e9e5a', '#8b5cf6'];
const PHOTO = { cftx: 'cf-transmitter', cfrx: 'cf-receiver', fmmod: 'fmpm-modulator', fmdem: 'fmpm-demodulator', pammod: 'pam-modulator', pamdem: 'pam-demodulator', askmod: 'ask-fsk-psk-modulator', askdem: 'ask-fsk-psk-demodulator', pcmdem: 'pcm-demodulator', pcmmod: 'full-rack-pcm', dmod: 'delta-modulator', fg: 'full-rack-pcm', psu: 'full-rack-pcm' };
const GALLERY = [['full-rack-pcm', 'The rack', 'Power supply, two function generators, PCM modulator/demodulator and Sensor-CASSY 2 wired for a PCM session.'], ['cf-transmitter', 'CF Transmitter', 'M1 modulator, CARRIER ON/OFF, CH1 LSB filter, carrier/phase shifter and pilot tone with Σ (Exp 1–3).'], ['cf-receiver', 'CF Receiver', 'CH1 filter, D1 demodulator, 0…3.4 kHz filter and PLL carrier recovery (Exp 1–3).'], ['fmpm-modulator', 'FM/PM Modulator', 'Pre-emphasis, FM and PM modulators with the carrier knob (Exp 4–5).'], ['fmpm-demodulator', 'FM/PM Demodulator', 'Limiter, phase detector, VCO and the τ1/τ2 loop filter switch (Exp 4–5).'], ['pam-modulator', 'PAM Modulator', 'CH1/CH2 3.4 kHz filters, natural & flat-top samplers, clock G with fp and τ/Tp knobs (Exp 6, 8).'], ['pam-modulator-top', 'PAM Modulator (top view)', 'Note the PAM₁ and PAM sockets used as the TDM line.'], ['pam-demodulator', 'PAM Demodulator', 'DMUX with Δt shift, sample & hold, CH1/CH2 reconstruction filters.'], ['pcm-demodulator', 'PCM Demodulator', 'Serial-to-parallel decoder with bit LEDs, expander and DPCM predictor (Exp 7–8).'], ['delta-modulator', 'Delta Modulator', 'Comparator, flip-flops, compressor, ∫1/∫2 integrators and the LDM/DCDM bridging plug (Exp 9).'], ['ask-fsk-psk-modulator', 'ASK/FSK/PSK Modulator', 'TX IN → A/D comparator → MOD IN → modulator → TX OUT, SET MODE display (Exp 10–11).'], ['ask-modulator-side', 'ASK/FSK/PSK Modulator (side)', 'The SET MODE knob selects A_11 … P_2.'], ['ask-fsk-psk-demodulator', 'ASK/FSK/PSK Demodulator', 'RX IN → demodulator → D OUT → D/A → RX OUT.'], ['demodulator-pam', 'Demodulator next to PAM kit', 'Typical bench layout before wiring.']];
const SN = { out: 'OUT', sync: 'SYNC', lpf_in: 'LPF input', lpf_out: 'LPF output', m1_in: 'M1 message input', m1_car: 'M1 carrier input', m1_out: 'M1 output s(t)', ch1_in: 'CH1 filter input', ch1_out: 'CH1 filter output', car_sq: 'square carrier', car_sin: 'sine carrier (before φ)', car_phi: 'carrier after φ', pilot_out: 'pilot tone', sum_a: 'Σ input 1', sum_b: 'Σ input 2', sum_out: 'Σ output', rx_in: 'receiver input', rx_ch1_out: 'CH1 filter output', d1_in: 'D1 input', d1_car: 'D1 carrier input', d1_out: 'D1 output (before filter)', cr_out: 'recovered carrier', pre_in: 'PREEMPHASIS input', fm_in: 'FM input', pm_in: 'PM input', fm_out: 'FM output', pm_out: 'PM output', dem_in: 'input', lim_out: 'limiter output', pd_out: 'phase detector output', dem_out: 'demodulator OUT', vco_out: 'VCO', pll_tp: 'PLL loop voltage', ch1_f: 'CH1 filter output', ch1_s: 'CH1 sampler input', ch2_in: 'CH2 input', ch2_f: 'CH2 filter output', ch2_s: 'CH2 sampler input', clk_a: 'clock G', clk_b: 'clock G (shifted)', pam1: 'PAM₁', pam2: 'PAM₂', clock: 'CLOCK', pam_in: 'PAM input', clock_in: 'CLOCK input', dm1: 'DMUX CH1', dm2: 'DMUX CH2', f1_in: 'CH1 filter input', f1_out: 'CH1 OUT', f2_in: 'CH2 filter input', f2_out: 'CH2 OUT', tx_in: 'TX IN', mod_in: 'MOD IN', tx_out: 'TX OUT', d_out: 'D OUT', rx_out: 'RX OUT', pcm_out: 'PCM output', pcm_in: 'PCM input', pam_out: 'PAM output', sm_in: 'Sm input', x: 'prediction X(t)', cmp: 'comparator', rz: 'bipolar RZ', clk: 'clock', ldm: 'LDM socket', dcdm: 'DCDM socket', int_in: '∫ input', rz_in: 'RZ input', ua1: 'UA1', ub1: 'UB1', ga: 'COM ⏚ (input A)', gb: 'COM ⏚ (input B)', m1_tap: 'M1 output s(t) (lower socket)', f0_in: 'f₀ divider input', g_out: 'G 160 kHz output', busa: 'input bus', busb: 'input bus', busc: 'input bus', pam: 'PAM line output', sh_out: 'S & H output', dc_out: 'DC source output', sm: 'Sm', mid: 'decoder output', clk_in: 'CLOCK input', pred: 'predictor output', n_in: 'channel input', n_out: 'channel output', noise: 'noise only', p15a: '+15 V rail (left)', p15b: '+15 V rail (right)', p5a: '+5 V rail (left)', p5b: '+5 V rail (right)', gnda: '0 V rail (left)', gndb: '0 V rail (right)', m15a: '−15 V rail (left)', m15b: '−15 V rail (right)' };
const MSHORT = { noise: 'Noise channel', psu: 'Power supply', fg1: 'Function generator 1', fg2: 'Function generator 2', cftx: 'CF Transmitter', cfrx: 'CF Receiver', fmmod: 'FM/PM Modulator', fmdem: 'FM/PM Demodulator', pammod: 'PAM Modulator', pamdem: 'PAM Demodulator', askmod: 'ASK/FSK/PSK Mod.', askdem: 'ASK/FSK/PSK Demod.', pcmmod: 'PCM Modulator', pcmdem: 'PCM Demodulator', dmod: 'Delta Modulator', ddem: 'Delta Demodulator', cassy: 'CASSY' };
const sName = k => { const [m, s] = k.split('.'); return `${MSHORT[m] || m} · ${SN[s] || s}`; };
let store = {}; try { store = JSON.parse(localStorage.getItem('commlab:v1') || '{}'); } catch (e) { store = {}; }
const save = () => { try { localStorage.setItem('commlab:v1', JSON.stringify({ exp: S.exp && S.exp.id, step: S.step, free: store.free })); } catch (e) {} };

function mount(list) {
  const old = S.mods; S.mods = {}; S.order = list;
  list.forEach(id => { const ty = typeOf(id); S.mods[id] = old[id] && old[id].type === ty ? old[id] : { id, type: ty, p: structuredClone(MODS[ty].def) }; });
  S.wires = S.wires.filter(w => sockDef(w.a) && sockDef(w.b)); S.sel = null; S.selWire = -1;
}

/* ---------- rack rendering ---------- */
let layout = {};
function panelSvg(m, x) {
  const d = MODS[m.type], w = d.w;
  let s = `<g class="panel${S.sel === m.id ? ' sel' : ''}" data-mod="${m.id}" transform="translate(${x},14)">`;
  if (!d.cassy) {
    s += `<rect class="face" x="0" y="0" width="${w}" height="${PH}" rx="3" fill="url(#face)" stroke="#9aa1aa"/>`;
    const rail = (y, c) => `<line x1="22" y1="${y}" x2="${w - 22}" y2="${y}" stroke="${c}" stroke-width="3.5"/>`;
    s += rail(22, '#d8253b') + rail(40, '#7d8189') + rail(PH - 58, '#141414') + rail(PH - 38, '#1d7fc4');
    s += `<text x="${w / 2}" y="17" font-size="8" fill="#a33" text-anchor="middle">+15 V</text><text x="${w / 2}" y="${PH - 62}" font-size="8" text-anchor="middle">0 V</text><text x="${w / 2}" y="${PH - 42}" font-size="8" text-anchor="middle" fill="#1d5f94">−15 V</text>`;
    s += `<text x="12" y="${PH - 10}" font-family="Red Hat Display" font-weight="700" font-size="${w < 240 ? 10 : 13}" fill="#222">LEYBOLD<tspan font-size="7" dy="-5">®</tspan></text><text x="${w - 10}" y="${w < 240 ? PH - 9 : PH - 19}" text-anchor="end" font-size="7.5" fill="#333">${esc(d.num ? d.num(m) : d.no)}</text>${w < 240 ? '' : `<text x="${w - 10}" y="${PH - 9}" text-anchor="end" font-size="7.5" fill="#333">${esc(d.label ? d.label(m) : d.name.toUpperCase())}</text>`}`;
    for (const e of d.draw) {
      if (e.k === 'R') s += `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="8" fill="${e.dash ? 'none' : '#e3e6ea'}" stroke="${e.dash ? '#444' : 'none'}" stroke-dasharray="${e.dash ? '6 4' : ''}"/>${e.l ? (e.l[0] === '<' ? `<text x="${e.x + 8}" y="${e.y + e.h - 7}" font-size="9" fill="#555" font-weight="700">${e.l.slice(1)}</text>` : e.l[0] === '^' ? `<text x="${e.x + e.w / 2}" y="${e.y + 12}" font-size="9" text-anchor="middle" fill="#555" font-weight="700">${e.l.slice(1)}</text>` : `<text x="${e.x + e.w - 8}" y="${e.y + e.h - 7}" font-size="9" text-anchor="end" fill="#555" font-weight="700">${e.l}</text>`) : ''}`;
      else if (e.k === 'B') s += `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" fill="#c9cdd3" stroke="#222" stroke-width="1.6"/><g fill="none" stroke="#222" stroke-width="1.6">${e.s && SYM[e.s] ? SYM[e.s](e.x + e.w / 2, e.y + e.h / 2, e.l) : ''}</g>`;
      else if (e.k === 'L') { const p = e.pts, last = p[p.length - 1], prev = p[p.length - 2], a = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
        s += `<polyline points="${p.map(q => q.join(',')).join(' ')}" fill="none" stroke="#222" stroke-width="1.6"/>${e.arrow ? `<path d="M${last[0]},${last[1]} l${-9 * Math.cos(a - .4)},${-9 * Math.sin(a - .4)} l${9 * Math.cos(a - .4) - 9 * Math.cos(a + .4)},${9 * Math.sin(a - .4) - 9 * Math.sin(a + .4)} z" fill="#222"/>` : ''}`; }
      else if (e.k === 'C') s += `<circle cx="${e.x}" cy="${e.y}" r="10" fill="#1b1b1b"/><circle cx="${e.x}" cy="${e.y}" r="5.5" fill="#4a4a4a"/>`;
      else if (e.k === 'N') s += `<circle cx="${e.x}" cy="${e.y}" r="3" fill="#222"/>`;
      else if (e.k === 'T') s += `<text x="${e.x}" y="${e.y}" font-size="${e.size}" text-anchor="${e.a}" fill="#222" ${e.cls === 'b' ? 'font-weight="700"' : ''}>${e.s}</text>`;
    }
  }
  if (d.extraSvg) s += d.extraSvg(m);
  for (const k of d.sockets) {
    const key = m.id + '.' + k.id, lx = { b: 0, t: 0, l: -15, r: 15, n: 0 }[k.lp], ly = { b: 24, t: -16, l: 3, r: 3, n: 0 }[k.lp], an = { b: 'middle', t: 'middle', l: 'end', r: 'start', n: 'middle' }[k.lp];
    s += `<g class="sock${k.d === 'rail' ? ' rail' : ''}${k.d === 'gnd' ? ' gnd' : ''}${S.pend === key ? ' pend' : ''}" data-k="${key}" transform="translate(${k.x},${k.y})"><circle class="o" r="${k.d === 'rail' ? 8.5 : 10.5}"/><circle class="i" r="6"/><circle r="3" fill="#0a0a0a"/>${k.l && k.lp !== 'n' ? `<text class="lab" x="${lx}" y="${ly}" text-anchor="${an}">${k.l}</text>` : ''}</g>`;
    layout[key] = [x + k.x, 14 + k.y];
  }
  return s + '</g>';
}
function wirePath(a, b) { const [x1, y1] = a, [x2, y2] = b, d = Math.hypot(x2 - x1, y2 - y1), sag = Math.min(170, 26 + d * .32); return `M${x1},${y1} C${x1},${y1 + sag} ${x2},${y2 + sag} ${x2},${y2}`; }
function renderRack() {
  layout = {}; let x = 18, body = '';
  const rackMods = S.order.filter(id => id !== 'cassy');
  const RW = rackMods.reduce((a, id) => a + MODS[S.mods[id].type].w + 4, 0) + 32;
  body += `<rect x="0" y="0" width="${RW}" height="${PH + 28}" fill="#c3c9d1"/><rect x="0" y="0" width="${RW}" height="12" fill="url(#alu)"/><rect x="0" y="${PH + 16}" width="${RW}" height="12" fill="url(#alu)"/><rect x="0" y="0" width="12" height="${PH + 28}" fill="#e0115f"/><rect x="${RW - 12}" y="0" width="12" height="${PH + 28}" fill="#e0115f"/>`;
  for (const id of rackMods) { body += panelSvg(S.mods[id], x); x += MODS[S.mods[id].type].w + 4; }
  x = RW + 26; if (S.mods.cassy) { body += panelSvg(S.mods.cassy, x); x += MODS.cassy.w; }
  const W = x + 20, H = PH + 30;
  let wires = ''; const cnt = {};
  S.wires.forEach((w, i) => { const a = layout[w.a], b = layout[w.b]; if (!a || !b) return;
    const ia = cnt[w.a] = (cnt[w.a] ?? -1) + 1, ib = cnt[w.b] = (cnt[w.b] ?? -1) + 1;
    const A = [a[0] + ia * 5, a[1] - ia * 9], B = [b[0] + ib * 5, b[1] - ib * 9], col = w.j ? '#161616' : w.c;
    const head = (P, k) => `<g class="plug" data-k="${k}" data-i="${i}"><circle cx="${P[0]}" cy="${P[1]}" r="10" fill="${col}" stroke="#000" stroke-width="1.6"/><circle cx="${P[0]}" cy="${P[1]}" r="4.6" fill="#3a3a3a"/><circle cx="${P[0]}" cy="${P[1]}" r="2.2" fill="#000"/></g>`;
    if (w.j) wires += `<g class="wire jmp${S.selWire === i ? ' sel' : ''}" data-i="${i}"><line x1="${A[0] + 1.5}" y1="${A[1] + 3}" x2="${B[0] + 1.5}" y2="${B[1] + 3}" stroke="#0007" stroke-width="13" stroke-linecap="round"/><line class="w" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#161616" stroke-width="12" stroke-linecap="round"/><line x1="${A[0]}" y1="${A[1] - 3}" x2="${B[0]}" y2="${B[1] - 3}" stroke="#5a5a5a" stroke-width="2" stroke-linecap="round"/>${S.selWire === i ? `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#e0115f" stroke-width="16" stroke-linecap="round" fill="none" opacity=".35"/>` : ''}${head(A, w.a)}${head(B, w.b)}</g>`;
    else { const p = wirePath(A, B); wires += `<g class="wire${S.selWire === i ? ' sel' : ''}" data-i="${i}"><path d="${p}" stroke="#0006" stroke-width="7" fill="none" transform="translate(1.5,2.5)"/><path class="w" d="${p}" stroke="${col}" stroke-width="5" fill="none" stroke-linecap="round"/>${LIVE[i] && S.cas.run && S.flow !== false ? `<path class="flow${LIVE[i].rev ? ' rev' : ''}" d="${p}" style="animation-duration:${LIVE[i].dur}s"/>` : ''}<path class="hit" d="${p}"/>${head(A, w.a)}${head(B, w.b)}</g>`; }
  });
  const svg = $('#rack');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const wrapW = $('#rackwrap').clientWidth || 1000, fit = Math.max(wrapW / W, 0.8), sc = S.zoom ? fit * Math.pow(1.25, S.zoom) : fit;
  svg.style.width = W * sc + 'px'; svg.style.height = H * sc + 'px';
  svg.innerHTML = `<defs><linearGradient id="face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfbfa"/><stop offset="1" stop-color="#eceeef"/></linearGradient>
   <linearGradient id="alu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset=".5" stop-color="#a9b0b9"/><stop offset="1" stop-color="#dfe3e8"/></linearGradient>
   <linearGradient id="cassyg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#eef0f3"/><stop offset="1" stop-color="#cfd4da"/></linearGradient>
   <radialGradient id="knobd" cx=".35" cy=".3"><stop offset="0" stop-color="#555"/><stop offset="1" stop-color="#0d0d0d"/></radialGradient><radialGradient id="knobg" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#bbb"/></radialGradient>
   <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>${body}<g id="wires">${wires}</g><path id="tmpw" d="" stroke="${COLORS[S.color]}" stroke-width="5" fill="none" stroke-dasharray="6 5" pointer-events="none"/>`;
  $('#bDelWire').disabled = S.selWire < 0;
}

/* ---------- rack interaction ---------- */
function svgPt(e) { const svg = $('#rack'), p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
let drag = null;
function pushHist() { S.hist.push(JSON.stringify(S.wires)); if (S.hist.length > 60) S.hist.shift(); }
function addWire(a, b) {
  if (a === b) return; const da = sockDef(a), db = sockDef(b);
  if (S.wires.some(w => (w.a === a && w.b === b) || (w.a === b && w.b === a))) return;
  const j = S.tool === 'jumper';
  if (j && !(layout[a] && layout[b] && Math.hypot(layout[a][0] - layout[b][0], layout[a][1] - layout[b][1]) <= 70)) { flash('A jumper only bridges two neighbouring sockets — use a wire for longer connections'); return; }
  pushHist();
  const c = b.startsWith('cassy.ua1') || a.startsWith('cassy.ua1') ? COLORS[0] : b.startsWith('cassy.ub1') || a.startsWith('cassy.ub1') ? COLORS[1] : COLORS[S.color];
  S.wires.push({ a: da.d === 'out' ? a : b, b: da.d === 'out' ? b : a, c: j ? '#161616' : c, j }); S.selWire = -1; sfx('plug'); changed(true);
}
function setParam(mid, k, v) { S.mods[mid].p[k] = v; changed(true); }
function click(vol = 1) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime; o.type = 'square'; o.frequency.value = 2400; g.gain.setValueAtTime(0.05 * vol, t); g.gain.exponentialRampToValueAtTime(1e-4, t + 0.025); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.03); } catch (e) {} }
function toggleParam(mid, k) {
  const m = S.mods[mid], v = m.p[k];
  if (k === 'tau') m.p.tau = v === 't1' ? 't2' : 't1'; else if (k === 'sel') m.p.sel = ((m.p.sel ?? 0) + 1) % 7; else if (k === 'onoff') m.p.mask = (m.p.mask ?? 127) ^ (1 << (m.p.sel ?? 0)); else if (k === 'nl') m.p.nl = m.type.startsWith('pcm') ? { lin: 'nl', nl: 'dpcm', dpcm: 'lin' }[v] : v === 'lin' ? 'nl' : 'lin'; else if (k === 'lvl') m.p.lvl = NLV[(NLV.indexOf(v) + 1) % NLV.length]; else if (k === 'fn') { const W = ['sine', 'tri', 'square', 'pulse', 'dc']; m.p.wave = W[(W.indexOf(m.p.wave) + 1) % W.length]; } else if (k === 'disp') { const D = ['f', 'vpp', 'duty', 'off']; m.p.disp = D[(D.indexOf(m.p.disp || 'f') + 1) % D.length]; } else if (k === 'att') m.p.att = String(((+m.p.att || 0) + 20) % 60); else m.p[k] = !v;
  click();
  if (k === 'ch' && m.type === 'pcmdem') setTimeout(() => { const two = (S.mods.pcmmod && S.wires.some(w => [w.a, w.b].includes('pcmmod.clk_in'))); flash(`LED display → ${m.p.ch ? 'CH2' : 'CH1'} time slot${two ? '' : ' · with one DC input both slots carry the same sample, so the pattern stays — in Exp 8 the two channels differ'}`); }, 40);
  changed(true);
}
function initRack() {
  const svg = $('#rack'), tip = $('#tip');
  svg.addEventListener('pointerdown', e => { RACKDRAG = true;
    const so = e.target.closest('.sock') || e.target.closest('.plug'), kn = e.target.closest('.knob'), tg = e.target.closest('[data-tog]'), wi = e.target.closest('.wire'), pn = e.target.closest('.panel');
    if (so) { e.preventDefault(); const k = so.dataset.k, p = layout[k]; drag = { type: 'wire', from: k, p0: p, moved: false, plug: so.classList.contains('plug') ? +so.dataset.i : -1 }; svg.setPointerCapture(e.pointerId); return; }
    if (kn) { e.preventDefault(); const m = kn.dataset.m, k = kn.dataset.knob; drag = { type: 'knob', m, k, y0: e.clientY, v0: S.mods[m].p[k] }; svg.setPointerCapture(e.pointerId); select(m); return; }
    if (tg) { toggleParam(tg.dataset.m, tg.dataset.tog); select(tg.dataset.m); return; }
    if (wi) { S.selWire = +wi.dataset.i; renderRack(); return; }
    if (pn) { select(pn.dataset.mod); }
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) { const so = e.target.closest('.sock') || e.target.closest('.plug'), wi = e.target.closest('.wire'); if (!so && wi && S.wires[+wi.dataset.i]) { const w = S.wires[+wi.dataset.i], r = $('#rackwrap').getBoundingClientRect(); tip.hidden = false; tip.textContent = `${w.j ? 'Jumper' : 'Wire'}: ${sName(w.a)} ↔ ${sName(w.b)}`; tip.style.left = (e.clientX - r.left + $('#rackwrap').scrollLeft + 14) + 'px'; tip.style.top = (e.clientY - r.top + $('#rackwrap').scrollTop + 12) + 'px'; } else if (so) { const r = $('#rackwrap').getBoundingClientRect(); tip.hidden = false; const pk = so.dataset.k, ph = probeHtml(pk); tip.innerHTML = `<b>${esc(sName(pk))}</b>${so.classList.contains('plug') ? ' — drag to stack another plug on top' : ''}${ph ? '<div class="ptl">live probe</div>' + ph : ''}`; tip.style.left = (e.clientX - r.left + $('#rackwrap').scrollLeft + 14) + 'px'; tip.style.top = (e.clientY - r.top + $('#rackwrap').scrollTop + 12) + 'px'; } else tip.hidden = true; return; }
    if (drag.type === 'wire') { const p = svgPt(e); if (Math.hypot(p.x - drag.p0[0], p.y - drag.p0[1]) > 12) drag.moved = true; if (drag.moved) $('#tmpw').setAttribute('d', S.tool === 'jumper' ? `M${drag.p0[0]},${drag.p0[1]} L${p.x},${p.y}` : wirePath(drag.p0, [p.x, p.y])); }
    if (drag.type === 'knob') {
      const m = S.mods[drag.m], pd = MODS[m.type].params.find(p => p.k === drag.k), dy = drag.y0 - e.clientY, fine = e.shiftKey ? .2 : 1;
      if (drag.k === 'f') m.p.f = Math.round(Math.max(1, Math.min(200000, drag.v0 * Math.pow(10, dy * fine / 220))));
      else if (drag.k === 'mode') { const i = Math.max(0, Math.min(7, ASK_MODES.indexOf(drag.v0) + Math.round(dy / 26))); m.p.mode = ASK_MODES[i]; }
      else { let v = Math.max(pd.min, Math.min(pd.max, drag.v0 + dy * fine / 260 * (pd.max - pd.min))); if (pd.type === 'num' && pd.step) v = Math.round(v / pd.step) * pd.step; m.p[drag.k] = +v.toFixed(4); }
      if (Math.abs(dy - (drag.lastTick || 0)) > 9) { drag.lastTick = dy; click(.25); }
      changed(false);
    }
  });
  svg.addEventListener('pointerup', e => { RACKDRAG = false;
    if (!drag) return; const d = drag; drag = null;
    if (d.type === 'wire') {
      $('#tmpw').setAttribute('d', '');
      const el = document.elementFromPoint(e.clientX, e.clientY); let so = el && (el.closest('.sock') || el.closest('.plug'));
      if (!so && d.moved) { const p = svgPt(e); let best = null, bd = 26; for (const [k, q] of Object.entries(layout)) { const dd = Math.hypot(q[0] - p.x, q[1] - p.y); if (dd < bd) { bd = dd; best = k; } } if (best) so = { dataset: { k: best } }; }
      if (d.moved) { if (so && so.dataset.k !== d.from) addWire(d.from, so.dataset.k); S.pend = null; renderRack(); }
      else if (d.plug >= 0 && !S.pend) { S.selWire = d.plug; renderRack(); }
      else { if (S.pend && S.pend !== d.from) { addWire(S.pend, d.from); S.pend = null; } else S.pend = S.pend === d.from ? null : d.from; renderRack(); }
    } else if (d.type === 'knob') changed(true);
  });
  svg.addEventListener('dblclick', e => { const wi = e.target.closest('.wire'); if (wi) delWire(+wi.dataset.i); });
  svg.addEventListener('contextmenu', e => { const wi = e.target.closest('.wire'); if (wi) { e.preventDefault(); delWire(+wi.dataset.i); } });
  svg.addEventListener('wheel', e => { const kn = e.target.closest('.knob'); if (!kn) return; e.preventDefault(); const m = S.mods[kn.dataset.m], k = kn.dataset.knob, pd = MODS[m.type].params.find(p => p.k === k), s = e.deltaY < 0 ? 1 : -1;
    if (k === 'f') m.p.f = Math.round(Math.max(1, Math.min(200000, m.p.f * (s > 0 ? 1.05 : 1 / 1.05)))); else if (k === 'mode') m.p.mode = ASK_MODES[Math.max(0, Math.min(7, ASK_MODES.indexOf(m.p.mode) + s))]; else m.p[k] = Math.max(pd.min, Math.min(pd.max, m.p[k] + s * (pd.step || (pd.max - pd.min) / 200) * (e.shiftKey ? 1 : 5)));
    changed(true); }, { passive: false });
  document.addEventListener('keydown', e => {
    if (e.target.matches('input,select,textarea')) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && S.selWire >= 0) { e.preventDefault(); delWire(S.selWire); }
    if (e.key === 'F9') { e.preventDefault(); toggleRun(); }
    if (e.key === 'Escape') { S.pend = null; S.selWire = -1; renderRack(); }
  });
  $('#tool').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.tool = b.dataset.v; $$('#tool button').forEach(x => x.classList.toggle('on', x === b)); };
  $('#bRails').onclick = bridgeRails;
  $('#bDelWire').onclick = () => S.selWire >= 0 && delWire(S.selWire);
  $('#bUndo').onclick = () => { if (S.hist.length) { S.wires = JSON.parse(S.hist.pop()); S.selWire = -1; changed(true); } };
  $('#bClear').onclick = () => { pushHist(); S.wires = []; S.selWire = -1; changed(true); };
  $('#bZoomIn').onclick = () => { S.zoom++; renderRack(); }; $('#bZoomOut').onclick = () => { S.zoom--; renderRack(); }; $('#bZoomFit').onclick = () => { S.zoom = 0; renderRack(); };
  $('#swatches').innerHTML = COLORS.map((c, i) => `<button class="swatch${i === S.color ? ' on' : ''}" data-i="${i}" style="background:${c}" aria-label="Wire colour ${i + 1}"></button>`).join('');
  $('#swatches').onclick = e => { const b = e.target.closest('.swatch'); if (!b) return; S.color = +b.dataset.i; if (S.selWire >= 0) { S.wires[S.selWire].c = COLORS[S.color]; } $$('.swatch').forEach((x, i) => x.classList.toggle('on', i === S.color)); renderRack(); };
  let rkW = 0; new ResizeObserver(en => { const w = Math.round(en[0].contentRect.width); if (w === rkW) return; rkW = w; requestAnimationFrame(renderRack); }).observe($('#rackwrap'));
}
function flash(msg) { const t = $('#tip'); t.hidden = false; t.textContent = msg; t.style.left = ($('#rackwrap').scrollLeft + 16) + 'px'; t.style.top = ($('#rackwrap').scrollTop + 16) + 'px'; clearTimeout(flash.t); flash.t = setTimeout(() => t.hidden = true, 2600); }
function railJumpers() { const ids = S.order.filter(id => id !== 'cassy'), out = []; for (let i = 0; i + 1 < ids.length; i++) for (const r of ['p15', 'gnd', 'm15']) out.push([ids[i] + '.' + r + 'b', ids[i + 1] + '.' + r + 'a']); return out; }
function earthWires() { const ids = S.order.filter(id => id !== 'cassy'); return S.mods.cassy ? [[ids[ids.length - 1] + '.gndb', 'cassy.gb'], ['cassy.gb', 'cassy.ga']] : []; }
function bridgeRails() { pushHist(); for (const [a, b] of railJumpers()) if (!S.wires.some(w => (w.a === a && w.b === b) || (w.a === b && w.b === a))) S.wires.push({ a, b, c: '#161616', j: true }); changed(true); }
function delWire(i) { pushHist(); sfx('unplug'); S.wires.splice(i, 1); S.selWire = -1; changed(true); }

/* ---------- inspector ---------- */
function select(id) { S.sel = id; renderInsp(); renderRack(); }
function renderInsp() {
  const el = $('#insp'), m = S.mods[S.sel];
  if (!m) { el.innerHTML = `<h3>Inspector</h3><p style="margin:0;color:var(--mute);font-size:14px">Tap a kit panel to see its settings here. Knobs on the panels also turn by dragging up/down (hold Shift for fine steps) or with the mouse wheel.</p>${PHOTO.psu ? `<img src="kits/full-rack-pcm.jpg" alt="Leybold rack in the lab" loading="lazy">` : ''}`; return; }
  const d = MODS[m.type];
  const ctl = d.params.map(p => {
    const v = m.p[p.k], id = `ip-${m.id}-${p.k}`;
    if (p.type === 'toggle') return `<div><div style="font-size:14px;font-weight:600;margin-bottom:4px">${p.label}</div><div class="tog"><button data-k="${p.k}" data-v="1" class="${v ? 'on' : ''}">${p.on || 'ON'}</button><button data-k="${p.k}" data-v="0" class="${!v ? 'on' : ''}">${p.off || 'OFF'}</button></div></div>`;
    if (p.type === 'bits') return `<div><div style="font-size:14px;font-weight:600;margin-bottom:4px">${p.label}</div><div class="tog bits">${[6, 5, 4, 3, 2, 1, 0].map(b => `<button data-bit="${b}" class="${(v >> b) & 1 ? 'on' : ''}" title="bit ${b}">${b === 0 ? 'LSB' : 'b' + b}</button>`).join('')}</div><div style="font-size:12px;color:var(--mute);margin-top:4px">The sign bit is always active. Off = that bit is forced to 0.</div></div>`;
    if (p.type === 'select') return `<label class="f" for="${id}">${p.label}<select id="${id}" data-k="${p.k}">${p.opts.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${b}</option>`).join('')}</select></label>`;
    if (p.type === 'range') return `<label class="f" for="${id}">${p.label} <span style="font-weight:400;color:var(--mute)">${knobText(m, p.k)}</span><input type="range" id="${id}" data-k="${p.k}" min="${p.min}" max="${p.max}" step="${p.step}" value="${v}"></label>`;
    return `<label class="f" for="${id}">${p.label} (${p.unit})<input type="number" id="${id}" data-k="${p.k}" min="${p.min}" max="${p.max}" step="${p.step}" value="${v}"></label>`;
  }).join('');
  el.innerHTML = `<div><h3>${esc(MSHORT[m.id] || d.name)}</h3><div class="no">${esc(d.name)} · ${esc(d.no)}</div></div>${ctl || '<p style="margin:0;color:var(--mute);font-size:14px">No adjustable controls — just sockets.</p>'}${PHOTO[m.type] ? `<img src="kits/${PHOTO[m.type]}.jpg" alt="${esc(d.name)} photo" loading="lazy">` : ''}`;
  el.oninput = el.onchange = e => { const k = e.target.dataset.k; if (!k) return; const p = d.params.find(x => x.k === k); let v = e.target.value; if (p.type === 'num' || p.type === 'range') v = +v; if (k === 'nb' || k === 'ver') v = +v; if (k === 'ver') { ['cftx', 'cfrx'].forEach(id => S.mods[id] && (S.mods[id].p.ver = v)); } m.p[k] = v; changed(e.type === 'change'); if (p.type === 'range') { const s = e.target.previousElementSibling; if (s) s.textContent = knobText(m, k); } };
  el.onclick = e => { const b = e.target.closest('.tog button'); if (!b) return; if (b.dataset.bit !== undefined) { m.p.mask ^= 1 << +b.dataset.bit; m.p.sel = +b.dataset.bit; } else m.p[b.dataset.k] = b.dataset.v === '1'; changed(true); renderInsp(); };
}
function knobText(m, k) {
  if (m.type === 'fmmod') return `${f2(m.p.knob * 100, 1)} % → f<sub>c</sub> hidden (find it on the FFT)`.replace(/<[^>]+>/g, '');
  if (m.type === 'pammod' && k !== 'x') return k === 'fp' ? `${f2(m.p.fp * 100, 0)} %` : `${f2(m.p.dk * 100, 0)} %`;
  if (m.type === 'pamdem' && k === 'dt') return `${f2(m.p.dt * 100, 0)} %`;
  if (m.type === 'dmod') return `≈ ${f2((10000 + 90000 * m.p.ck) / 1000, 0)} kHz`;
  if (k === 'phi') return m.p.phi.toFixed(0) + '°';
  if (k === 'dc') return f2(m.p.dc, 2) + ' V';
  if (k === 'th') return f2(m.p.th * 100, 0) + ' %';
  return '';
}

/* ---------- CASSY Lab ---------- */
const DTS = [2.5, 5, 10, 20, 50, 100], TS = [0.1, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 50, 100, 200], FR = [[0, 10], [0, 30], [0, 50], [0, 120], [5, 35], [10, 30], [15, 25], [18, 22], [16, 24], [0, 6], [0, 25], [0, 40]];
let acq = null;
function acquire(live) {
  const c = S.cas, trig = c.trig && c.mode === 'time' && !S.benchMode, extra = trig ? Math.min(Math.max(c.T, 2), 25) : 0, ctx = simulate(c.T + extra), cas = S.mods.cassy; lastCtx = ctx;
  /* trigger: first rising crossing of UA1 through 0 V (or through its middle if it never crosses 0) — like CASSY Lab's trigger on U_A1 ↑ */
  let base = ctx.i0, frac = 0;
  if (trig && cas && ctx.C(cas, 'ua1')) { const x = ctx.I(cas, 'ua1'), n1 = Math.min(ctx.N - 2, ctx.i0 + Math.round(extra * 1e-3 * FS)); let lo = Infinity, hi = -Infinity; for (let i = ctx.i0; i <= n1; i++) { lo = Math.min(lo, x[i]); hi = Math.max(hi, x[i]); }
    const lev = lo < 0 && hi > 0 ? 0 : (lo + hi) / 2, hy = (hi - lo) * 0.02; let armed = false; for (let i = ctx.i0; i <= n1; i++) { if (x[i] < lev - hy) armed = true; else if (armed && x[i] >= lev) { const tc = (i - 1) + (lev - x[i - 1]) / ((x[i] - x[i - 1]) || 1); base = Math.floor(tc); frac = tc - base; break; } } }   /* sub-sample trigger time → a still picture */
  const st0 = Math.max(1, Math.round(c.dt * 1e-6 * FS)), st = Math.max(st0, Math.ceil(c.T * 1e-3 * FS / 16000 - 1e-9)), n = Math.floor(c.T * 1e-3 * FS / st);
  const ps = powerState(), seed = { s: 7 }, rnd = () => { seed.s = (seed.s * 16807) % 2147483647; return seed.s / 2147483647 - .5; };
  const grab = sid => { if (!cas || !ctx.C(cas, sid)) return null; const fl = !ps.earth('cassy.' + (sid === 'ua1' ? 'ga' : 'gb')), x = ctx.I(cas, sid), y = new Float64Array(n); let ov = false; for (let i = 0; i < n; i++) { const k = base + i * st; let v = frac ? x[k] * (1 - frac) + x[k + 1] * frac : x[k]; if (fl) v = 0.15 * v + 1.6 * Math.sin(TAU * 50 * i * st / FS) + 0.6 * rnd(); if (Math.abs(v) > 30) { v = Math.sign(v) * 30; ov = true; } y[i] = v; } y.ov = ov; y.fl = fl; return y; };
  acq = { a: grab('ua1'), b: grab('ub1'), dt: st / FS, n, dtEff: st !== st0 };
  if (!live || (S.liveFrame % 6 === 0 && !RACKDRAG)) { liveMap(); renderRackSoon(); }
  if (!live || S.liveFrame % 4 === 0) setTimeout(renderTable2, 0);
  if (S.order.includes('pcmmod') || S.order.includes('pcmdem') || S.order.includes('cfrx') || S.order.includes('fmdem')) renderRackSoon();
}
/* ---------- probe anywhere + live signal flow ---------- */
let lastCtx = null; const LIVE = {};
function sockSignal(k) {
  if (!lastCtx || !S.power) return null; const [id, sid] = k.split('.'), m = S.mods[id]; if (!m || m.type === 'cassy' || m.type === 'psu') return null;
  const d = MODS[m.type], sd = d.sockets.find(x => x.id === sid); if (!sd || sd.t === 'rail' || sd.t === 'gnd') return null;
  try { return d.out && d.out[sid] ? lastCtx.out(id, sid) : lastCtx.I(m, sid); } catch (e) { return null; }
}
function sigStats(x) { const i0 = lastCtx.i0, N = lastCtx.N; let lo = Infinity, hi = -Infinity, s = 0, s2 = 0; for (let i = i0; i < N; i++) { const v = x[i]; if (v < lo) lo = v; if (v > hi) hi = v; s += v; s2 += v * v; } const n = N - i0, mu = s / n;
  let zc = 0, last = 0; for (let i = i0 + 1; i < N; i++) { const a = x[i - 1] - mu, b = x[i] - mu; if (a < 0 && b >= 0) { zc++; last = i; } } const f = zc > 1 ? zc / (n / FS) : 0; return { pp: hi - lo, mu, rms: Math.sqrt(Math.max(0, s2 / n - mu * mu)), f, lo, hi }; }
function liveMap() { for (const k in LIVE) delete LIVE[k]; if (!lastCtx) return;
  S.wires.forEach((w, i) => { if (w.j) return; const da = sockDef(w.a), db = sockDef(w.b); if (!da || !db || da.t === 'rail' || da.t === 'gnd' || db.t === 'rail' || db.t === 'gnd') return;
    const src = da.t === 'out' ? w.a : db.t === 'out' ? w.b : w.a, x = sockSignal(src); if (!x) return; const st = sigStats(x); if (st.rms < 0.02 && st.pp < 0.05) return;
    LIVE[i] = { rev: src === w.b, dur: st.f > 15000 ? 0.45 : st.f > 3000 ? 0.7 : st.f > 400 ? 1.0 : 1.6 }; }); }
function probeHtml(k) {
  const x = sockSignal(k); if (!x) return '';
  const st = sigStats(x), i0 = lastCtx.i0, N = lastCtx.N, win = S.cas.mode === 'time' ? S.cas.T : 2, span = Math.min(N - i0, Math.max(200, Math.round(Math.min(win, 5) * 1e-3 * FS)));
  const W = 230, H = 74, pad = 6, lo = Math.min(st.lo, -0.05), hi = Math.max(st.hi, 0.05), Y = v => pad + (1 - (v - lo) / (hi - lo)) * (H - 2 * pad);
  let d = ''; const stepI = Math.max(1, Math.ceil(span / 2400)); for (let j = 0; j < span; j += stepI) d += (j ? 'L' : 'M') + (j / span * W).toFixed(1) + ',' + Y(x[i0 + j]).toFixed(1);   /* every sample: a dense trace shows the envelope of fast carriers */
  const fz = st.f > 0 ? (st.f >= 1000 ? f2(st.f / 1000, 2) + ' kHz' : f2(st.f, 0) + ' Hz') : 'DC';
  return `<svg width="${W}" height="${H}" class="probe"><rect width="${W}" height="${H}" rx="6" fill="#0b1220"/><line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#2a3754" stroke-dasharray="3 3"/><path d="${d}" fill="none" stroke="#38f9a0" stroke-width="${span > 600 ? 0.8 : 1.6}" stroke-linejoin="round"/></svg><div class="pst">V<sub>ss</sub> ${f2(st.pp, 2)} V · ${fz} · mean ${f2(st.mu, 2)} V</div>`;
}
/* ---------- continuous measurement (Start → the trace keeps running, Stop → it freezes) ---------- */
let liveTimer = 0, RACKDRAG = false; S.liveFrame = 0;
function liveTick() {
  clearTimeout(liveTimer);
  const bench = $('#v-bench'); if (!S.cas.run || !S.exp || !bench || bench.hidden || document.hidden || S.sheetBusy || S.cas.mode === 'meter' && false) { liveTimer = setTimeout(liveTick, 350); return; }
  const t0 = performance.now(); S.tShift = (t0 / 1000) % 600 + Math.random() * 0.01; S.liveFrame++;   /* an untriggered measurement starts at a random moment of the signal */
  try { acquire(true); drawScope(); readouts(); } catch (e) {}
  const dur = performance.now() - t0; const led = $('#cLive'); if (led) led.classList.toggle('blink', S.liveFrame % 2 === 0);
  liveTimer = setTimeout(liveTick, Math.max(160, dur * 2.2));
}
/* ---------- sounds (soft, synthesized) ---------- */
let SFXON = true; try { SFXON = localStorage.getItem('commlab:sfx') !== '0'; } catch (e) {}
function sfx(kind) {
  if (!SFXON) return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const t = actx.currentTime, out = actx.createGain(); out.gain.value = 0.9; out.connect(actx.destination);
    const tone = (f, t0, d, v = 0.06, type = 'sine', f2) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + t0 + d); g.gain.setValueAtTime(0.0001, t + t0); g.gain.exponentialRampToValueAtTime(v, t + t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + t0 + d); o.connect(g).connect(out); o.start(t + t0); o.stop(t + t0 + d + 0.02); };
    const noiseB = (t0, d, v, fc) => { const n = actx.sampleRate * d, b = actx.createBuffer(1, n, actx.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(); f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = 1.2; g.gain.value = v; src.buffer = b; src.connect(f).connect(g).connect(out); src.start(t + t0); };
    ({ plug: () => { noiseB(0, 0.05, 0.5, 2200); tone(180, 0, 0.09, 0.07, 'sine', 90); },
       unplug: () => { noiseB(0, 0.04, 0.35, 3200); tone(140, 0, 0.06, 0.05, 'sine', 220); },
       start: () => { tone(660, 0, 0.09, 0.05); tone(990, 0.08, 0.14, 0.05); },
       stop: () => { tone(880, 0, 0.09, 0.05); tone(587, 0.08, 0.16, 0.05); },
       blip: () => tone(1320, 0, 0.07, 0.035, 'triangle'),
       zoom: () => tone(420, 0, 0.16, 0.035, 'sine', 1260),
       undo: () => tone(900, 0, 0.12, 0.035, 'sine', 450),
       tick: () => tone(1800, 0, 0.03, 0.025, 'square'),
       ok: () => { tone(784, 0, 0.12, 0.045); tone(988, 0.09, 0.12, 0.045); tone(1319, 0.18, 0.22, 0.045); },
       bad: () => { tone(196, 0, 0.18, 0.05, 'sawtooth'); tone(185, 0.12, 0.2, 0.04, 'sawtooth'); },
       page: () => tone(520, 0, 0.12, 0.025, 'sine', 780) })[kind]?.();
  } catch (e) {}
}
let rrT = 0; function renderRackSoon() { clearTimeout(rrT); rrT = setTimeout(renderRack, 30); }
const niceStep = r => { const e = Math.pow(10, Math.floor(Math.log10(r))), m = r / e; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e; };
let hover = null;
/* ---------- CASSY Lab diagram evaluations (Set Marker, Zoom, Display Coordinates, Measure Difference, trace shift/scale) ---------- */
const EV = { tool: null, items: { time: [], fft: [], xy: [] }, zoom: {}, tr: { a: { g: 1, o: 0 }, b: { g: 1, o: 0 } }, disp: 'lines', style: 'cassy', pend: null, drag: null };
try { const sv = JSON.parse(localStorage.getItem('commlab:ev') || '{}'); if (sv.disp) EV.disp = sv.disp; if (sv.style) EV.style = sv.style; } catch (e) {}
const evSave = () => { try { localStorage.setItem('commlab:ev', JSON.stringify({ disp: EV.disp, style: EV.style })); } catch (e) {} };
const EVNAME = { coord: 'Display Coordinates', text: 'Set Marker → Text', vline: 'Set Marker → Vertical Line', hline: 'Set Marker → Horizontal Line', diff: 'Set Marker → Measure Difference', zoom: 'Zoom', shift: 'Shift trace' };
const EVHINT = { coord: 'move over a curve — click to pin the point', text: 'click where the text should go', vline: 'click to place a vertical line', hline: 'click to place a horizontal line (snaps to the curve near the pointer)', diff: 'click the first point, then the second', zoom: 'drag a rectangle', shift: 'drag a curve up or down' };
/* undo / redo history of everything done on the CASSY window */
const HIST = { u: [], r: [] };
const evSnap0 = () => JSON.stringify({ items: EV.items, zoom: EV.zoom, tr: EV.tr, disp: EV.disp, style: EV.style, cas: (({ mode, dt, T, fmin, fmax, db, a, b, diff, trig }) => ({ mode, dt, T, fmin, fmax, db, a, b, diff, trig }))(S.cas) });
function evPush(label) { const s0 = evSnap0(); if (HIST.u.length && HIST.u[HIST.u.length - 1].s === s0) return; HIST.u.push({ s: s0, label }); if (HIST.u.length > 80) HIST.u.shift(); HIST.r = []; evHistUI(); }
function evRestore(snap) { const o = JSON.parse(snap); EV.items = o.items; EV.zoom = o.zoom; EV.tr = o.tr; EV.disp = o.disp; EV.style = o.style; const modeCh = o.cas.mode !== S.cas.mode || o.cas.dt !== S.cas.dt || o.cas.T !== S.cas.T; Object.assign(S.cas, o.cas); EV.tool = null; EV.pend = null; evInputs(); casUI(); if (modeCh) update(true); else { drawScope(); readouts(); } }
function evUndo() { const h = HIST.u.pop(); if (!h) { flash('Nothing to undo'); return; } HIST.r.push({ s: evSnap0(), label: h.label }); evRestore(h.s); sfx('undo'); flash('Undone: ' + h.label); evHistUI(); }
function evRedo() { const h = HIST.r.pop(); if (!h) { flash('Nothing to redo'); return; } HIST.u.push({ s: evSnap0(), label: h.label }); evRestore(h.s); sfx('tick'); flash('Redone: ' + h.label); evHistUI(); }
function evHistUI() { const u = $('#evUndo'), r = $('#evRedo'); if (u) { u.disabled = !HIST.u.length; u.title = HIST.u.length ? `Undo: ${HIST.u[HIST.u.length - 1].label} (Ctrl+Z)` : 'Nothing to undo'; } if (r) { r.disabled = !HIST.r.length; r.title = HIST.r.length ? `Redo: ${HIST.r[HIST.r.length - 1].label} (Ctrl+Y)` : 'Nothing to redo'; } }
function evReset() { HIST.u = []; HIST.r = []; setTimeout(evHistUI, 0); EV.items = { time: [], fft: [], xy: [] }; EV.zoom = {}; EV.pend = null; EV.tr = { a: { g: 1, o: 0 }, b: { g: 1, o: 0 } }; evInputs(); }
function evInputs() { const st = (id, v) => { const el = $(id); if (el && document.activeElement !== el) el.value = v; }; st('#trAg', EV.tr.a.g); st('#trAo', EV.tr.a.o); st('#trBg', EV.tr.b.g); st('#trBo', EV.tr.b.o);
  $$('#evTools button').forEach(b => b.classList.toggle('on', b.dataset.t === EV.tool)); const d = $('#evDisp'); if (d) { if (![...d.options].some(o => o.value === 'sinc')) d.insertAdjacentHTML('beforeend', '<option value="sinc">sinc interpolation</option>'); d.value = EV.disp; } const y = $('#evStyle'); if (y) y.value = EV.style; }
const qName = (mode, axis) => mode === 'fft' ? (axis === 'x' ? 'f' : 'A') : mode === 'xy' ? (axis === 'x' ? 'U_A1' : 'U_B1') : (axis === 'x' ? 't' : 'U');
const qUnit = (mode, axis) => mode === 'fft' ? (axis === 'x' ? 'kHz' : 'V') : axis === 'x' && mode === 'time' ? 'ms' : 'V';
/* nearest curve point to the pointer (pixel distance), returns true (unshifted) values */
function evSnap(px, py, maxd = 14) {
  const M = drawScope.map; if (!M || !acq) return null; let best = null;
  if (M.mode === 'time') { const dtm = acq.dt * 1e3, ic = Math.round(M.ix(px) / dtm);
    for (const s of M.series) for (let i = Math.max(0, ic - 6); i <= Math.min(s.y.length - 1, ic + 6); i++) { const d = Math.hypot(M.X(i * dtm) - px, M.Y(s.y[i]) - py); if (d < maxd && (!best || d < best.d)) best = { d, x: i * dtm, y: s.y[i], v: s.raw[i], name: s.name, col: s.col }; } }
  else if (M.mode === 'fft') { for (const s of M.series) { const k0 = Math.round(M.ix(px) * 1e3 / s.sp.df); let kb = -1, ab = -1; for (let k = Math.max(1, k0 - 3); k <= Math.min(s.sp.A.length - 1, k0 + 3); k++) if (s.sp.A[k] > ab) { ab = s.sp.A[k]; kb = k; }
      if (kb < 0) continue; const yv = S.cas.db ? 20 * Math.log10(Math.max(ab, 1e-9)) : ab * (s.k || 1), d = Math.hypot(M.X(s.sp.F[kb] / 1e3) - px, M.Y(yv) - py); if (d < maxd * 2 && (!best || d < best.d)) best = { d, x: s.sp.F[kb] / 1e3, y: yv, v: ab, name: s.name, col: s.col }; } }
  return best;
}
const subLab = (g, txt, x, y, align = 'left') => {   /* draws "U_B1 = 3.38 V" with B1 as subscript, like CASSY */
  const parts = []; txt.replace(/([A-Za-zΔ]+)_([A-Za-z0-9]+)|([^_]+?)(?=[A-Za-zΔ]+_|$)/g, (m, a, b, c) => { if (a) parts.push([a, 0], [b, 1]); else parts.push([c, 0]); return m; });
  const f0 = g.font, sz = parseFloat(f0) || 12, fam = f0.replace(/^[^p]*px\s*/, ''); let w = 0; parts.forEach(([t, sub]) => { g.font = `${sub ? sz * 0.78 : sz}px ${fam}`; w += g.measureText(t).width; });
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; g.textAlign = 'left';
  parts.forEach(([t, sub]) => { g.font = `${sub ? sz * 0.78 : sz}px ${fam}`; g.fillText(t, cx, y + (sub ? sz * 0.3 : 0)); cx += g.measureText(t).width; }); g.font = f0; return w; };
const fmtq = (v, u) => `${Math.abs(v) >= 100 ? f2(v, 1) : Math.abs(v) >= 10 ? f2(v, 2) : f2(v, 3)} ${u}`;
function drawEv(g) {
  const M = drawScope.map; if (!M) return; const items = EV.items[M.mode] || [], CL = EV.style === 'cassy', ink = CL ? '#000' : '#0b1f4b';
  g.save(); g.font = CL ? '12px Arial, sans-serif' : '12px "Red Hat Text"'; g.lineWidth = 1; g.strokeStyle = ink; g.fillStyle = ink;
  for (const it of items) {
    if (it.k === 'v') { const x = M.X(it.x); g.beginPath(); g.moveTo(x, M.T); g.lineTo(x, M.T + M.ph); g.stroke(); subLab(g, `${qName(M.mode, 'x')} = ${fmtq(it.x, qUnit(M.mode, 'x'))}`, x + 4, M.T + 14); }
    else if (it.k === 'h') { const y = M.Y(it.y); g.beginPath(); g.moveTo(M.L, y); g.lineTo(M.L + M.pw, y); g.stroke(); subLab(g, it.lab, M.L + M.pw * (it.fx ?? 0.4), y - 5, 'center'); }
    else if (it.k === 'text') subLab(g, it.s, M.X(it.x), M.Y(it.y));
    else if (it.k === 'pt') { g.fillStyle = '#00c8d4'; g.beginPath(); g.arc(M.X(it.x), M.Y(it.y), 4.5, 0, TAU); g.fill(); g.strokeStyle = '#00808a'; g.stroke(); g.fillStyle = ink; g.strokeStyle = ink; subLab(g, it.lab, M.X(it.x) + 8, M.Y(it.y) - 8); }
    else if (it.k === 'd') { const x1 = M.X(it.x1), y1 = M.Y(it.y1), x2 = M.X(it.x2), y2 = M.Y(it.y2); g.setLineDash([]); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y1); g.lineTo(x2, y2); g.stroke();
      const ar = (xa, ya, xb, yb) => { const a = Math.atan2(yb - ya, xb - xa); g.beginPath(); g.moveTo(xb, yb); g.lineTo(xb - 7 * Math.cos(a - .4), yb - 7 * Math.sin(a - .4)); g.lineTo(xb - 7 * Math.cos(a + .4), yb - 7 * Math.sin(a + .4)); g.closePath(); g.fill(); };
      if (Math.abs(x2 - x1) > 10) { ar(x2, y1, x1, y1); ar(x1, y1, x2, y1); } if (Math.abs(y2 - y1) > 10) { ar(x2, y2, x2, y1); ar(x2, y1, x2, y2); }
      [[x1, y1], [x2, y2]].forEach(([a, b]) => { g.fillStyle = '#00c8d4'; g.beginPath(); g.arc(a, b, 3.5, 0, TAU); g.fill(); }); g.fillStyle = ink;
      subLab(g, it.lab1, (x1 + x2) / 2, y1 - 6, 'center'); if (it.lab2) subLab(g, it.lab2, x2 + 6, (y1 + y2) / 2 + 4); }
  }
  /* live tool overlay */
  if (EV.tool && hover && hover.y != null) {
    const sn = ['coord', 'hline', 'diff'].includes(EV.tool) ? evSnap(hover.x, hover.y) : null;
    if (EV.tool === 'coord') { g.strokeStyle = '#00a8b5'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(hover.x, M.T); g.lineTo(hover.x, M.T + M.ph); g.moveTo(M.L, hover.y); g.lineTo(M.L + M.pw, hover.y); g.stroke(); g.setLineDash([]);
      if (sn) { g.fillStyle = '#00c8d4'; g.beginPath(); g.arc(M.X(sn.x), M.Y(sn.y), 5, 0, TAU); g.fill(); } }
    if (EV.tool === 'vline') { g.strokeStyle = '#00a8b5'; g.beginPath(); g.moveTo(hover.x, M.T); g.lineTo(hover.x, M.T + M.ph); g.stroke(); }
    if (EV.tool === 'hline') { const yy = sn ? M.Y(sn.y) : hover.y; g.strokeStyle = '#00a8b5'; g.beginPath(); g.moveTo(M.L, yy); g.lineTo(M.L + M.pw, yy); g.stroke(); if (sn) { g.fillStyle = '#00c8d4'; g.beginPath(); g.arc(M.X(sn.x), yy, 4, 0, TAU); g.fill(); } }
    if (EV.tool === 'diff') { if (sn) { g.fillStyle = '#00c8d4'; g.beginPath(); g.arc(M.X(sn.x), M.Y(sn.y), 4.5, 0, TAU); g.fill(); } if (EV.pend) { const p = EV.pend, q = sn || { x: M.ix(hover.x), y: M.iy(hover.y) }; g.strokeStyle = '#00a8b5'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(M.X(p.x), M.Y(p.y)); g.lineTo(M.X(q.x), M.Y(p.y)); g.lineTo(M.X(q.x), M.Y(q.y)); g.stroke(); g.setLineDash([]); } }
    if (EV.tool === 'zoom' && EV.drag && EV.drag.z) { const d = EV.drag; g.fillStyle = '#00c8d422'; g.strokeStyle = '#00a8b5'; g.fillRect(d.x0, d.y0, hover.x - d.x0, hover.y - d.y0); g.strokeRect(d.x0, d.y0, hover.x - d.x0, hover.y - d.y0); }
    evStatus(sn);
  }
  g.restore();
}
function evStatus(sn) {
  const el = $('#cStat'); if (!el) return; const M = drawScope.map; if (!EV.tool) { el.innerHTML = EV.last || ''; return; }
  let t = `<b>${EVNAME[EV.tool]}</b><span>${EVHINT[EV.tool]}${EV.tool === 'diff' && EV.pend ? ' — now the second point' : ''}</span>`;
  if (M && hover && hover.y != null) { const xs = `${qName(M.mode, 'x')} = ${fmtq(M.ix(hover.x), qUnit(M.mode, 'x'))}`; t += `<span>${xs}${sn ? ` · ${sn.name.replace('U', 'U<sub>').replace(/(A1|B1)$/, '$1</sub>')} = ${fmtq(sn.v, 'V')}` : ` · ${qName(M.mode, 'y')} = ${fmtq(M.iy(hover.y), qUnit(M.mode, 'y'))}`}</span>`; }
  el.innerHTML = t + '<button class="evdone" title="Leave this tool (Esc)">✓ Done</button>';
}
function evAdd(it) { evPush({ v: 'vertical line', h: 'horizontal line', text: 'text', pt: 'coordinates point', d: 'difference' }[it.k] || 'marker'); sfx('blip'); const m = S.cas.mode; (EV.items[m] = EV.items[m] || []).push(it); drawScope(); }
function evClick(px, py) {
  const M = drawScope.map; if (!M || px < M.L || px > M.L + M.pw || py < M.T || py > M.T + M.ph) return; const sn = evSnap(px, py), xv = M.ix(px), yv = M.iy(py), Ux = qUnit(M.mode, 'x'), Uy = qUnit(M.mode, 'y');
  if (EV.tool === 'vline') { evAdd({ k: 'v', x: xv }); EV.last = `Vertical line: ${qName(M.mode, 'x')} = ${fmtq(xv, Ux)}`; }
  else if (EV.tool === 'hline') { const y = sn ? sn.y : yv, lab = sn ? `${sn.name.replace(/^U/, 'U_')} = ${fmtq(sn.v, 'V')}` : `${qName(M.mode, 'y')} = ${fmtq(yv, Uy)}`; evAdd({ k: 'h', y, lab, fx: (px - M.L) / M.pw }); EV.last = 'Horizontal line: ' + lab.replace('_', ''); }
  else if (EV.tool === 'coord') { const p = sn || { x: xv, y: yv, v: yv, name: 'U' }; const lab = `${qName(M.mode, 'x')} = ${fmtq(p.x, Ux)}, ${p.name.replace(/^U/, 'U_')} = ${fmtq(p.v, Uy)}`; evAdd({ k: 'pt', x: p.x, y: p.y, lab }); EV.last = 'Coordinates: ' + lab.replace('_', ''); }
  else if (EV.tool === 'text') { const inp = $('#evText'); inp.hidden = false; inp.style.left = px + 'px'; inp.style.top = (py - 14) + 'px'; inp.value = ''; inp.focus(); inp.dataset.x = xv; inp.dataset.y = yv; }
  else if (EV.tool === 'diff') { const p = sn ? { x: sn.x, y: sn.y, v: sn.v } : { x: xv, y: yv, v: yv };
    if (!EV.pend) { EV.pend = p; drawScope(); return; } const a = EV.pend, dx = p.x - a.x, dy = p.v - a.v; EV.pend = null;
    const lab1 = M.mode === 'time' ? `Δt = ${fmtq(Math.abs(dx), 'ms')}${Math.abs(dx) > 1e-6 ? `  (1/Δt = ${Math.abs(1 / dx) >= 1 ? f2(Math.abs(1 / dx), 3) + ' kHz' : f2(Math.abs(1000 / dx), 1) + ' Hz'})` : ''}` : M.mode === 'fft' ? `Δf = ${fmtq(Math.abs(dx), 'kHz')}` : `ΔU_A1 = ${fmtq(dx, 'V')}`;
    const lab2 = `ΔU = ${fmtq(dy, 'V')}`; evAdd({ k: 'd', x1: a.x, y1: a.y, x2: p.x, y2: p.y, lab1, lab2 }); EV.last = `Difference: ${lab1} · ${lab2}`; }
  evStatus(sn);
}
function evMenu(px, py) {
  const m = $('#cMenu'), items = [['undoall', `Undo${HIST.u.length ? ': ' + HIST.u[HIST.u.length - 1].label : ''}`, 'Ctrl+Z'], ['redo', 'Redo', 'Ctrl+Y'], ['hr'], ['sub', 'Set Marker'], ['text', 'Text', 'Alt+T'], ['vline', 'Vertical Line', 'Alt+V'], ['hline', 'Horizontal Line', 'Alt+H'], ['diff', 'Measure Difference', 'Alt+D'], ['hr'], ['zoom', 'Zoom', 'Alt+Z'], ['zoomoff', 'Zoom Off', 'Alt+O'], ['coord', 'Display Coordinates', 'Alt+C'], ['shift', 'Shift Trace', 'Alt+S'], ['hr'],
    ['d:lines', 'Value Display: Lines'], ['d:pts', 'Value Display: Points'], ['d:both', 'Value Display: Lines + Points'], ['d:sinc', 'Value Display: Sinc Interpolation'], ['hr'], ['undo', 'Delete Last Evaluation'], ['clear', 'Delete All Evaluations'], ['hr'], ['copyd', 'Copy Diagram'], ['copyt', 'Copy Table']];
  m.innerHTML = items.map(([k, t, kb]) => k === 'hr' ? '<hr>' : k === 'sub' ? `<div class="sub">${t}</div>` : `<div data-k="${k}">${(k.startsWith('d:') && EV.disp === k.slice(2)) || EV.tool === k ? '✓ ' : ''}${t}${kb ? `<kbd>${kb}</kbd>` : ''}</div>`).join('');
  m.hidden = false; const r = $('#scope').getBoundingClientRect(), mh = m.offsetHeight, mw = m.offsetWidth; let lx = r.left + px + 3, ly = r.top + py + 3; if (lx + mw > innerWidth - 6) lx = r.left + px - mw - 3; if (ly + mh > innerHeight - 6) ly = Math.max(4, r.top + py - mh - 3); m.style.left = Math.max(4, lx) + 'px'; m.style.top = ly + 'px';
  m.onclick = e => { if (e.button !== 0) return; const d = e.target.closest('[data-k]'); if (!d) return; m.hidden = true; evCmd(d.dataset.k); };
  m.oncontextmenu = e => e.preventDefault();
}
function evCmd(k) {
  if (k === 'undoall') { evUndo(); return; } if (k === 'redo') { evRedo(); return; }
  if (k.startsWith('d:')) { evPush('value display'); EV.disp = k.slice(2); evSave(); evInputs(); drawScope(); return; }
  if (k === 'zoomoff') { if (EV.zoom[S.cas.mode]) { evPush('zoom off'); sfx('zoom'); } delete EV.zoom[S.cas.mode]; EV.tool = null; }
  else if (k === 'undo') { if ((EV.items[S.cas.mode] || []).length) { evPush('delete last evaluation'); EV.items[S.cas.mode].pop(); } }
  else if (k === 'clear') { if ((EV.items[S.cas.mode] || []).length) evPush('delete all evaluations'); EV.items[S.cas.mode] = []; EV.pend = null; EV.last = ''; }
  else if (k === 'copyd') { const cv = $('#scope'); cv.toBlob && cv.toBlob(b => { try { navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(() => flash('Diagram copied — paste it into your report')); } catch (e) { snap(); } }); return; }
  else if (k === 'copyt') { copyTable(); return; }
  else EV.tool = EV.tool === k ? null : k;
  EV.pend = null; evInputs(); evStatus(); drawScope();
}
function tableData() {
  if (!acq) return null; const c = S.cas;
  if (c.mode === 'fft') { const sa = acq.a && spectrum(acq.a, acq.dt), sb = acq.b && spectrum(acq.b, acq.dt), sp = sa || sb; if (!sp) return null; const rows = []; for (let k = 0; k < sp.A.length; k++) { const f = sp.F[k] / 1e3; if (f < c.fmin || f > c.fmax) continue; rows.push([rows.length + 1, f.toFixed(4), sa ? sa.A[k].toFixed(4) : '', sb ? sb.A[k].toFixed(4) : '']); } return { head: ['n', 'f / kHz', 'A(U_A1) / V', 'A(U_B1) / V'], rows }; }
  const rows = []; for (let i = 0; i < acq.n; i++) rows.push([i + 1, (i * acq.dt * 1e3).toFixed(4), acq.a ? acq.a[i].toFixed(3) : '', acq.b ? acq.b[i].toFixed(3) : '']); return { head: ['n', 't / ms', 'U_A1 / V', 'U_B1 / V'], rows };
}
function renderTable() { const el = $('#cTab'); if (!el || el.hidden) return; const d = tableData(); if (!d) { el.innerHTML = ''; return; }
  el.innerHTML = `<table><tr>${d.head.map(h => `<th>${h.replace(/_(A1|B1)/, '<sub>$1</sub>')}</th>`).join('')}</tr>${d.rows.slice(0, 1500).map(r => `<tr>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}${d.rows.length > 1500 ? `<tr><td colspan="4" style="text-align:center">… ${d.rows.length - 1500} more rows — Copy Table copies all ${d.rows.length}</td></tr>` : ''}</table>`; }
function copyTable() { const d = tableData(); if (!d) return; const txt = [d.head.join('\t'), ...d.rows.map(r => r.join('\t'))].join('\n'); navigator.clipboard && navigator.clipboard.writeText(txt).then(() => flash(`Table copied (${d.rows.length} rows) — paste into Excel`)); }
function initEv() {
  const cv = $('#scope'), pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointermove = e => { const [x, y] = pos(e); hover = { x, y };
    if (EV.drag && EV.drag.sh) { const M = drawScope.map, d = EV.drag, dv = M.iy(y) - M.iy(d.y0); EV.tr[d.ch].o = +(d.o0 + dv).toFixed(2); evInputs(); }
    drawScope(); };
  cv.onpointerleave = () => { hover = null; drawScope(); evStatus(); };
  cv.onpointerdown = e => { if (e.button !== 0) return; $('#cMenu').hidden = true; const [x, y] = pos(e); if (!EV.tool) return; e.preventDefault();
    if (EV.tool === 'zoom') { EV.drag = { z: 1, x0: x, y0: y }; cv.setPointerCapture(e.pointerId); return; }
    if (EV.tool === 'shift') { const sn = evSnap(x, y, 40); if (sn && (sn.name === 'UA1' || sn.name === 'UB1')) { const ch = sn.name === 'UA1' ? 'a' : 'b'; evPush('shift ' + sn.name); EV.drag = { sh: 1, ch, y0: y, o0: EV.tr[ch].o }; cv.setPointerCapture(e.pointerId); } return; }
    evClick(x, y); };
  cv.onpointerup = e => { const d = EV.drag; EV.drag = null; if (!d) return; const [x, y] = pos(e), M = drawScope.map;
    if (d.z && Math.abs(x - d.x0) > 6 && Math.abs(y - d.y0) > 6) { evPush('zoom'); sfx('zoom'); const a = [M.ix(Math.min(x, d.x0)), M.ix(Math.max(x, d.x0)), M.iy(Math.max(y, d.y0)), M.iy(Math.min(y, d.y0))]; EV.zoom[S.cas.mode] = a; EV.tool = null; EV.last = `Zoom: ${fmtq(a[0], qUnit(M.mode, 'x'))} … ${fmtq(a[1], qUnit(M.mode, 'x'))} — Alt+O or double-click = Zoom Off`; evInputs(); }
    drawScope(); evStatus(); };
  cv.ondblclick = () => { if (EV.zoom[S.cas.mode]) { evPush('zoom off'); delete EV.zoom[S.cas.mode]; EV.last = 'Zoom Off'; drawScope(); evStatus(); } };
  cv.oncontextmenu = e => { e.preventDefault(); const [x, y] = pos(e); evMenu(x, y); };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#cMenu')) $('#cMenu').hidden = true; });
  $('#evTools').onclick = e => { const b = e.target.closest('button'); if (b) evCmd(b.dataset.t); };
  $('#evZoomOff').onclick = () => evCmd('zoomoff'); $('#evUndo').onclick = evUndo; $('#evRedo').onclick = evRedo; $('#evClear').onclick = () => evCmd('clear');
  $('#cStat').onclick = e => { if (e.target.closest('.evdone')) { EV.tool = null; EV.pend = null; evInputs(); drawScope(); evStatus(); } };
  const tr = (id, ch, k) => { $(id).onchange = e => { evPush(`UA1/UB1 ${k === 'g' ? 'scale' : 'shift'}`); let v = parseFloat(String(e.target.value).replace(',', '.')); if (!isFinite(v)) v = k === 'g' ? 1 : 0; if (k === 'g') v = Math.max(0.01, Math.min(100, v)); EV.tr[ch][k] = v; drawScope(); }; };
  tr('#trAg', 'a', 'g'); tr('#trAo', 'a', 'o'); tr('#trBg', 'b', 'g'); tr('#trBo', 'b', 'o');
  $('#evDisp').onchange = e => { evPush('value display'); EV.disp = e.target.value; evSave(); drawScope(); }; $('#evStyle').onchange = e => { evPush('diagram look'); EV.style = e.target.value; evSave(); drawScope(); };
  $('#evTab').onclick = () => { const el = $('#cTab'); el.hidden = !el.hidden; $('#evTab').classList.toggle('pri', !el.hidden); if (!el.hidden) el.innerHTML = `<div style="display:flex;gap:8px;padding:6px 8px;position:sticky;top:0;background:var(--card);z-index:2"><b style="font-size:13px">Measured values</b><button class="btn evb" id="evCopyT">Copy Table</button></div><div id="cTabB"></div>`, renderTable2(); };
  const ti = $('#evText'); ti.onkeydown = e => { if (e.key === 'Enter') { if (ti.value.trim()) { evAdd({ k: 'text', x: +ti.dataset.x, y: +ti.dataset.y, s: ti.value.trim() }); EV.last = 'Text: ' + esc(ti.value.trim()); } ti.hidden = true; evStatus(); } else if (e.key === 'Escape') ti.hidden = true; };
  document.addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input, select, textarea') && e.key !== 'Escape') return;
    if (e.altKey && !e.ctrlKey) { const k = { c: 'coord', t: 'text', v: 'vline', h: 'hline', d: 'diff', z: 'zoom', o: 'zoomoff', s: 'shift' }[e.key.toLowerCase()]; if (k) { e.preventDefault(); evCmd(k); } }
    else if (e.key === 'Escape' && EV.tool) { EV.tool = null; EV.pend = null; evInputs(); drawScope(); evStatus(); }
    else if ((e.ctrlKey || e.metaKey) && !e.altKey && $('#v-bench') && !$('#v-bench').hidden) { const k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey) { e.preventDefault(); evUndo(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); evRedo(); } } });
  evInputs();
}
function renderTable2() { const el = $('#cTab'); if (!el || el.hidden) return; const b = $('#cTabB'), d = tableData(); if (!b) return; const cp = $('#evCopyT'); if (cp) cp.onclick = copyTable; if (!d) { b.innerHTML = ''; return; }
  b.innerHTML = `<table><tr>${d.head.map(h => `<th>${h.replace(/_(A1|B1)/, '<sub>$1</sub>')}</th>`).join('')}</tr>${d.rows.slice(0, 1500).map(r => `<tr>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}${d.rows.length > 1500 ? `<tr><td colspan="4" style="text-align:center">… ${d.rows.length - 1500} more rows — Copy Table copies all ${d.rows.length}</td></tr>` : ''}</table>`; }
function drawScope() {
  const cv = $('#scope'), W = cv.clientWidth, H = cv.clientHeight, dpr = devicePixelRatio || 1; if (!W) return;
  cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#fbfcfd'; g.fillRect(0, 0, W, H);
  const L = 56, R = 14, T = 14, B = 34, pw = W - L - R, ph = H - T - B, c = S.cas, CL = EV.style === 'cassy', PAL = CL ? { a: '#e00000', b: '#101010', d: '#008a00' } : { a: '#d7263d', b: '#1f5fd1', d: '#16a34a' };
  if (CL) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); }
  g.font = CL ? '12px Arial, "Segoe UI", sans-serif' : '12px "Red Hat Text"';
  if (!acq) return;
  const A = c.a ? acq.a : null, Bv = c.b ? acq.b : null;
  let xs, series = [], xl, yl, xmin, xmax, ymin, ymax, fmt = v => v;
  if (c.mode === 'time') {
    xmin = 0; xmax = c.T; xl = 't / ms'; yl = 'U / V';
    const ta = EV.tr.a, tb = EV.tr.b;
    if (A) series.push({ col: PAL.a, y: A.map(v => v * ta.g + ta.o), raw: A, tr: ta, name: 'UA1' }); if (Bv) series.push({ col: PAL.b, y: Bv.map(v => v * tb.g + tb.o), raw: Bv, tr: tb, name: 'UB1' });
    if (c.diff && acq.a && acq.b) { const dd = acq.a.map((v, i) => v - acq.b[i]); series.push({ col: PAL.d, y: dd, raw: dd, tr: { g: 1, o: 0 }, name: 'UA1−UB1' }); }
    xs = i => i * acq.dt * 1e3;
  } else if (c.mode === 'fft') {
    xmin = c.fmin; xmax = c.fmax; xl = 'f / kHz'; yl = 'A / V';
    if (A) series.push({ col: PAL.a, sp: spectrum(A, acq.dt), name: 'UA1' });
    if (Bv) series.push({ col: PAL.b, sp: spectrum(Bv, acq.dt), name: 'UB1' });
    series.forEach(s => { let m = 0, g = 0, gf = 0; s.sp.A.forEach((v, k) => { const f = s.sp.F[k] / 1e3; if (k && f >= xmin && f <= xmax && v > m) m = v; if (v > g) { g = v; gf = f; } }); s.inMax = m; s.gMax = g; s.gF = gf; s.k = 1; });
    if (c.db) yl = 'A / dBV';
    else if (series.length === 2) { const big = Math.max(series[0].inMax, series[1].inMax); series.forEach(s => { if (s.inMax > 1e-4 && s.inMax < 0.12 * big) { const r = big * 0.7 / s.inMax, e = Math.pow(10, Math.floor(Math.log10(r))); s.k = (r / e >= 5 ? 5 : r / e >= 2 ? 2 : 1) * e; } }); }
  } else if (c.mode === 'meter') { meter(g, W, H, A, Bv); drawScope.series = []; return; } else { xl = 'UA1 / V'; yl = 'UB1 / V'; }
  // ranges
  if (c.mode === 'time') { let mn = Infinity, mx = -Infinity; series.forEach(s => s.y.forEach(v => { if (v < mn) mn = v; if (v > mx) mx = v; })); if (!isFinite(mn)) { mn = -1; mx = 1; } const pad = Math.max(.2, (mx - mn) * .08); ymin = mn - pad; ymax = mx + pad; }
  else if (c.mode === 'fft') { const mx = series.reduce((m, s) => Math.max(m, s.inMax * s.k), 0); if (c.db) { ymax = Math.max(-40, Math.ceil((20 * Math.log10(Math.max(mx, 1e-4)) + 6) / 10) * 10); ymin = ymax - 90; } else { ymin = 0; ymax = Math.max(.05, mx * 1.15); } }
  else { const xa = A || new Float64Array(1), yb = Bv || new Float64Array(1); const ext = a => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0.5); xmax = Math.ceil(ext(xa) * 1.1); xmin = -xmax; ymax = Math.ceil(ext(yb) * 1.1); ymin = -ymax; }
  const z = EV.zoom[c.mode]; if (z) { [xmin, xmax, ymin, ymax] = z; }
  const X = v => L + (v - xmin) / (xmax - xmin) * pw, Y = v => T + ph - (v - ymin) / (ymax - ymin) * ph;
  // grid
  g.strokeStyle = CL ? '#d4d4d4' : '#e3e7ee'; g.lineWidth = 1; g.fillStyle = '#5b6478'; g.textAlign = 'center';
  const xs1 = niceStep((xmax - xmin) / (W < 520 ? 4 : 8)); for (let v = Math.ceil(xmin / xs1) * xs1; v <= xmax + 1e-9; v += xs1) { g.beginPath(); g.moveTo(X(v), T); g.lineTo(X(v), T + ph); g.stroke(); g.fillText(+v.toFixed(4), X(v), T + ph + 16); }
  const ys1 = niceStep((ymax - ymin) / 6); g.textAlign = 'right'; for (let v = Math.ceil(ymin / ys1) * ys1; v <= ymax + 1e-9; v += ys1) { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(L + pw, Y(v)); g.stroke(); g.fillText(+v.toFixed(3), L - 6, Y(v) + 4); }
  g.strokeStyle = CL ? '#7a7a7a' : '#9aa3b5'; g.strokeRect(L, T, pw, ph);
  if (ymin < 0 && ymax > 0) { g.strokeStyle = '#b9c0cc'; g.beginPath(); g.moveTo(L, Y(0)); g.lineTo(L + pw, Y(0)); g.stroke(); }
  g.fillStyle = '#333'; g.textAlign = 'right'; g.fillText(xl, L + pw, H - 4); g.textAlign = 'left'; g.fillText(yl, 4, 12);
  g.save(); g.beginPath(); g.rect(L, T, pw, ph); g.clip(); g.lineWidth = 1.6;
  if (c.mode === 'time') [...series].sort((p, q) => (q.name === 'UB1') - (p.name === 'UB1')).forEach(s => { g.strokeStyle = s.col; g.fillStyle = s.col; g.lineWidth = CL ? 1.15 : s.name === 'UB1' && series.length > 1 ? 2.8 : 1.6; const n = s.y.length, dtm = acq.dt * 1e3;
      const i0 = Math.max(0, Math.floor(xmin / dtm) - 1), i1 = Math.min(n - 1, Math.ceil(xmax / dtm) + 1);
      if (EV.disp === 'sinc') { g.beginPath(); for (let px = 0; px <= pw; px++) { const tv = xmin + px / pw * (xmax - xmin), u = tv / dtm, k0 = Math.floor(u); let v = 0, wsum = 0; for (let k = k0 - 12; k <= k0 + 13; k++) { if (k < 0 || k >= n) continue; const d = u - k, w = (d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d)) * (0.5 + 0.5 * Math.cos(Math.PI * d / 13)); v += s.y[k] * w; wsum += w; } const py = Y(v); px ? g.lineTo(L + px, py) : g.moveTo(L + px, py); } g.stroke(); }
      else { if (EV.disp !== 'pts') { g.beginPath(); for (let i = i0; i <= i1; i++) { const px = X(i * dtm), py = Y(s.y[i]); i > i0 ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
        if (EV.disp !== 'lines') { const r = (i1 - i0) > pw ? 1.1 : 2.2; for (let i = i0; i <= i1; i++) { g.beginPath(); g.arc(X(i * dtm), Y(s.y[i]), r, 0, TAU); g.fill(); } } } });
  else if (c.mode === 'fft') {
    const yv = (s, v) => c.db ? Math.max(ymin, 20 * Math.log10(Math.max(v, 1e-9))) : v * s.k, base = c.db ? ymin : 0;
    const path = s => { g.beginPath(); g.moveTo(X(xmin), Y(base)); const { A: a, F } = s.sp; for (let k = 1; k < a.length; k++) { const f = F[k] / 1e3; if (f < xmin) continue; if (f > xmax) break; g.lineTo(X(f), Y(yv(s, a[k]))); } g.lineTo(X(xmax), Y(base)); };
    if (!CL) series.forEach(s => { path(s); g.fillStyle = s.col + '22'; g.fill(); });
    [...series].reverse().forEach((s, j) => { path(s); g.strokeStyle = s.col; g.lineWidth = CL ? 1.3 : series.length > 1 && s.name === 'UB1' ? 3.2 : 1.6; g.globalAlpha = !CL && s.name === 'UB1' && series.length > 1 ? .75 : 1; g.stroke(); g.globalAlpha = 1; });
    g.lineWidth = 1.6;
    const placed = []; series.forEach((s, j) => { const pk = peaks(s.sp, xmin * 1e3, xmax * 1e3, 6, Math.max(s.inMax * 0.04, 1e-3)); g.fillStyle = s.col; g.font = '600 11px "Red Hat Text"'; g.textAlign = 'center'; const prev = j ? series[0].pk || [] : []; pk.forEach(p => { const same = prev.find(q => Math.abs(q.f - p.f) < 2 * s.sp.df && Math.abs(q.a - p.a) <= 0.01 * Math.max(q.a, 1e-3)); if (same) return; const txt = `${f2(p.f / 1e3, 2)}k · ${f2(p.a, 3)} V`, tw = g.measureText(txt).width, x = Math.min(L + pw - tw / 2 - 2, Math.max(L + tw / 2 + 2, X(p.f / 1e3))); let y = Math.max(T + 22 + j * 13, Y(yv(s, p.a)) - 6 - j * 13); const hit = r => Math.abs(r[0] - x) < (r[2] + tw) / 2 + 4 && Math.abs(r[1] - y) < 12; for (let t = 0; t < 3 && placed.some(hit); t++) y -= 13; if (placed.some(hit)) return; placed.push([x, y, tw]); g.fillText(txt, x, y); }); s.pk = pk; }); }
  else if (A && Bv) { g.strokeStyle = '#1f5fd1'; g.beginPath(); for (let i = 0; i < A.length; i++) { const px = X(A[i]), py = Y(Bv[i]); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
  drawScope.map = { X, Y, L, T, pw, ph, xmin, xmax, ymin, ymax, series, mode: c.mode, ix: px => xmin + (px - L) / pw * (xmax - xmin), iy: py => ymin + (T + ph - py) / ph * (ymax - ymin) };
  drawEv(g);
  if (!EV.tool && hover && hover.x > L && hover.x < L + pw) { g.strokeStyle = '#0b1f4b88'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(hover.x, T); g.lineTo(hover.x, T + ph); g.stroke(); g.setLineDash([]);
    const xv = xmin + (hover.x - L) / pw * (xmax - xmin); let txt = c.mode === 'time' ? `t = ${f2(xv, 3)} ms` : c.mode === 'fft' ? `f = ${f2(xv, 3)} kHz` : `UA1 = ${f2(xv, 2)} V`;
    if (c.mode === 'time') series.forEach(s => { const i = Math.round(xv / (acq.dt * 1e3)); if (s.y[i] !== undefined) txt += `   ${s.name} = ${f2(s.y[i], 3)} V`; });
    if (c.mode === 'fft') series.forEach(s => { const k = Math.round(xv * 1e3 / s.sp.df); if (s.sp.A[k] !== undefined) txt += `   ${s.name} = ${f2(s.sp.A[k], 3)} V` + (c.db ? ` (${f2(20 * Math.log10(Math.max(s.sp.A[k], 1e-9)), 1)} dBV)` : ''); });
    g.fillStyle = '#0b1f4b'; g.font = '12px "Red Hat Text"'; const tw = g.measureText(txt).width; const bx = Math.min(hover.x + 8, L + pw - tw - 12); g.fillRect(bx, T + 4, tw + 10, 20); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(txt, bx + 5, T + 18); }
  g.restore();
  if (c.mode === 'time' || c.mode === 'fft') { const items = []; [['UA1', PAL.a, c.a, acq.a], ['UB1', PAL.b, c.b, acq.b]].forEach(([n, col, on, x]) => { const s = series.find(q => q.name === n); let t = !on ? 'hidden (tick to show)' : !x ? 'not connected' : '';
      if (s && c.mode === 'fft') { if (s.inMax < Math.max(2e-3, s.gMax * 0.002)) t = s.gMax > 2e-3 ? (s.gF < 1e-6 ? `DC only (${f2(s.sp.A[0], 3)} V) — no lines` : `no lines in ${xmin}–${xmax} kHz · strongest: ${f2(s.gF, 2)} kHz`) : 'no signal (≈ 0 V)'; else if (s.k > 1 && !c.db) t = `drawn ×${s.k} (weak) — values shown are true`; }
      items.push([n, col, t]); }); if (c.diff && c.mode === 'time' && acq.a && acq.b) items.push(['UA1−UB1', PAL.d, '']);
    g.font = '600 12px "Red Hat Text"'; const wd = Math.max(...items.map(([n, , t]) => g.measureText(n + (t ? '  ' + t : '')).width)) + 34, hh = items.length * 18 + 8, lx = L + pw - wd - 8, ly = T + 8;
    g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = '#c9d0db'; g.lineWidth = 1; g.beginPath(); g.roundRect(lx, ly, wd, hh, 8); g.fill(); g.stroke();
    items.forEach(([n, col, t], i) => { const y = ly + 17 + i * 18; g.fillStyle = col; g.fillRect(lx + 8, y - 8, 16, 4); g.textAlign = 'left'; g.fillText(n, lx + 30, y - 2); if (t) { g.fillStyle = '#5b6478'; g.font = '12px "Red Hat Text"'; g.fillText(t, lx + 30 + g.measureText(n + '  ').width + 4, y - 2); g.font = '600 12px "Red Hat Text"'; } }); }
  if ((A && A.fl) || (Bv && Bv.fl)) { g.fillStyle = '#dc2626'; g.textAlign = 'left'; g.font = '600 12px "Red Hat Text"'; g.fillText('⏚ CASSY input not earthed — reading floats (50 Hz hum). Wire COM to the 0 V rail.', L + 8, T + 16); }
  const up = unpowered(); if (up.length && S.power) { g.fillStyle = '#dc2626'; g.textAlign = 'left'; g.font = '600 12px "Red Hat Text"'; g.fillText('No power on: ' + up.map(id => MSHORT[id]).join(', ') + ' — bridge the rails', L + 8, T + ph - 8); }
  if (!A && !Bv) { g.fillStyle = '#7a8399'; g.textAlign = 'center'; g.font = '15px "Red Hat Text"'; g.fillText(S.power ? 'Connect a wire to CASSY UA1 or UB1' : 'Power supply is OFF', L + pw / 2, T + ph / 2); }
  drawScope.series = series;
}
function meter(g, W, H, A, B) {
  g.fillStyle = '#f3f5f8'; g.fillRect(0, 0, W, H);
  const mean = x => x ? x.reduce((a, v) => a + v, 0) / x.length : null, chans = [['UA1', '#d7263d', mean(A)], ['UB1', '#1f5fd1', mean(B)]];
  const cw = Math.min(360, (W - 60) / 2), x0 = (W - cw * 2 - 20) / 2;
  chans.forEach(([n, col, v], i) => { const x = x0 + i * (cw + 20), y = 24, h = Math.min(150, H * .5);
    g.fillStyle = '#fff'; g.strokeStyle = '#c9d0db'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y, cw, h, 12); g.fill(); g.stroke();
    g.fillStyle = col; g.font = '700 14px "Red Hat Text"'; g.textAlign = 'left'; g.fillText(n + ' / V', x + 16, y + 26);
    g.fillStyle = '#0d1530'; g.font = `${Math.min(64, cw / 4.6)}px "Share Tech Mono"`; g.textAlign = 'right'; g.fillText(v === null ? '—' : (v >= 0 ? '+' : '') + v.toFixed(3), x + cw - 16, y + h - 26); });
  const pm = S.mods.pcmdem || S.mods.pcmmod;
  if (pm && pm.code !== undefined) { const bits = pm.code.toString(2).padStart(8, '0'), y = 24 + Math.min(150, H * .5) + 30;
    g.fillStyle = '#5b6478'; g.font = '600 13px "Red Hat Text"'; g.textAlign = 'center'; g.fillText('Bit pattern at the demodulator LEDs (S = sign, then MSB … LSB)', W / 2, y);
    const bw = Math.min(54, (W - 40) / 8);
    [...bits].forEach((b, i) => { const bx = W / 2 - 4 * bw + i * bw + bw / 2, by = y + 34; g.beginPath(); g.arc(bx, by, bw * .3, 0, TAU); g.fillStyle = b === '1' ? '#22c55e' : '#d8dde5'; g.fill(); g.fillStyle = '#0d1530'; g.font = '700 16px "Share Tech Mono"'; g.fillText(b, bx, by + bw * .3 + 20); g.fillStyle = '#7a8399'; g.font = '11px "Red Hat Text"'; g.fillText(i === 0 ? 'S' : i === 7 ? 'LSB' : 'b' + (7 - i), bx, by - bw * .3 - 8); }); }
}
function readouts() {
  const c = S.cas, el = $('#cRead'); if (!acq) { el.innerHTML = ''; return; }
  const cell = (nm, col, x) => { if (!x) return `<div><span style="color:${col};font-weight:700">${nm}</span> — not connected</div>`; const s = stats(x), f = zcFreq(x, acq.dt);
    return `<div><span style="color:${col};font-weight:700">${nm}</span>${x.ov ? ' <b class="bad">overflow</b>' : ''}${x.fl ? ' <b class="bad">no earth — floating</b>' : ''}<br>Vss <b>${f2(s.pp, 3)}</b> V · f <b>${f ? (f >= 1000 ? f2(f / 1000, 3) + ' kHz' : f2(f, 1) + ' Hz') : '—'}</b><br>max ${f2(s.mx, 3)} · min ${f2(s.mn, 3)} · mean ${f2(s.mean, 3)} · rms ${f2(s.rms, 3)}</div>`; };
  let h = (c.a ? cell('UA1', 'var(--ua)', acq.a) : '') + (c.b ? cell('UB1', 'var(--ub)', acq.b) : '');
  if (c.diff && c.mode === 'time' && acq.a && acq.b) { const d = acq.a.map((v, i) => v - acq.b[i]), s = stats(d); h += `<div><span style="color:#16a34a;font-weight:700">UA1 − UB1</span> (error)<br>Vss <b>${f2(s.pp, 3)}</b> V · rms <b>${f2(s.rms * 1000, 1)}</b> mV<br>mean ${f2(s.mean * 1000, 1)} mV</div>`; }
  if (c.mode === 'fft' && drawScope.series) h += drawScope.series.map(s => `<div><span style="color:${s.col};font-weight:700">${s.name} peaks</span><br>${(s.pk || []).map(p => `${f2(p.f / 1000, 3)} kHz: <b>${f2(p.a, 3)}</b> V`).join('<br>') || '—'}</div>`).join('');
  el.innerHTML = h;
  if (c.mode === 'meter') { $('#cNote').textContent = 'Instantaneous display (as with Code.labx): mean value of each input over the measuring time.'; return; }
  let us = ''; if (c.mode === 'time') { const fz = Math.max(acq.a ? zcFreq(acq.a, acq.dt) : 0, acq.b ? zcFreq(acq.b, acq.dt) : 0); const spc = fz > 0 ? 1 / (fz * acq.dt) : 99; if (spc < 12 && EV.disp !== 'sinc') us = ` · only ${f2(spc, 1)} samples per ${f2(fz / 1000, 1)} kHz cycle — the curve looks jagged and V<sub>ss</sub> reads low, exactly as on the real CASSY. Lower the interval (e.g. 2.5 µs) or choose Show → sinc interpolation for the true shape`; }
  $('#cNote').innerHTML = `${acq.n} values · interval ${f2(acq.dt * 1e6, 1)} µs${acq.dtEff ? ' (raised to fit 16 000 values)' : ''}${c.mode === 'fft' ? ` · FFT resolution ${f2(1 / (acq.n * acq.dt), 1)} Hz — longer measuring time gives sharper lines` : ''}${us}`;
}
function initCassy() {
  $('#lDt').innerHTML = DTS.map(v => `<option value="${v}">`).join('');
  $('#lT').innerHTML = TS.map(v => `<option value="${v}">`).join('');
  $('#cF').innerHTML = '<option value="">presets</option>' + FR.map(([a, b]) => `<option value="${a},${b}">${a}–${b} kHz</option>`).join('');
  $('#cMode').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== S.cas.mode) evPush('mode ' + S.cas.mode); if (b) { S.cas.mode = b.dataset.v; casUI(); update(true); } };
  const num = (el, lo, hi, fb) => { let v = parseFloat(String(el.value).replace(',', '.')); if (!isFinite(v)) v = fb; v = Math.min(hi, Math.max(lo, v)); return v; };
  $('#cDt').onchange = e => { evPush('interval'); let v = num(e.target, 2.5, 1000, S.cas.dt); v = Math.max(2.5, Math.round(v / 2.5) * 2.5); S.cas.dt = v; casUI(); update(true); };
  $('#cT').onchange = e => { evPush('measuring time'); S.cas.T = +num(e.target, 0.05, 1000, S.cas.T).toFixed(3); casUI(); update(true); };
  const setF = () => { evPush('frequency range'); let a = num($('#cF0'), 0, 199.9, S.cas.fmin), b = num($('#cF1'), 0.1, 200, S.cas.fmax); if (b <= a) b = a + 1; S.cas.fmin = a; S.cas.fmax = b; casUI(); drawScope(); readouts(); };
  $('#cF0').onchange = setF; $('#cF1').onchange = setF;
  $('#cF').onchange = e => { if (!e.target.value) return; evPush('frequency range'); const [a, b] = e.target.value.split(','); S.cas.fmin = +a; S.cas.fmax = +b; e.target.value = ''; casUI(); drawScope(); readouts(); };
  $('#cDb').onchange = e => { evPush('dB axis'); S.cas.db = e.target.checked; drawScope(); readouts(); };
  $('#cA').onchange = e => { evPush('UA1 on/off'); S.cas.a = e.target.checked; drawScope(); readouts(); };
  $('#cB').onchange = e => { evPush('UB1 on/off'); S.cas.b = e.target.checked; drawScope(); readouts(); };
  $('#cRun').onclick = toggleRun;
  $('#cTrig').onchange = e => { evPush('trigger'); S.cas.trig = e.target.checked; sfx('tick'); update(true); };
  const tb = $('#themeBtn'); if (tb) { const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>', MOON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z"/></svg>'; const cur = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'; const ui = () => { const t = cur(); tb.innerHTML = t === 'dark' ? SUN : MOON; tb.title = t === 'dark' ? 'Switch to light screen' : 'Switch to dark screen'; }; ui(); tb.onclick = () => { const t = cur() === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('commlab:theme', t); } catch (e) {} ui(); sfx('tick'); try { heroAnim.draw && !$('#v-home').hidden && heroAnim.draw(); window.dispatchEvent(new Event('resize')); } catch (e) {} }; }
  const sb = $('#sfxBtn'); if (sb) { const ui = () => { sb.textContent = SFXON ? '🔊' : '🔇'; sb.title = SFXON ? 'Sounds on — click to mute' : 'Sounds off — click to turn on'; }; ui(); sb.onclick = () => { SFXON = !SFXON; try { localStorage.setItem('commlab:sfx', SFXON ? '1' : '0'); } catch (e) {} ui(); sfx('tick'); }; }
  liveTick();
  $('#cSnap').onclick = snap;
  $('#cD').onchange = e => { evPush('UA1−UB1'); S.cas.diff = e.target.checked; drawScope(); readouts(); };
  $('#cListen').onclick = listen;
  initEv();
  new ResizeObserver(() => requestAnimationFrame(drawScope)).observe($('.cfig'));
}
function casUI() {
  const c = S.cas;
  $$('#cMode button').forEach(b => b.classList.toggle('on', b.dataset.v === c.mode));
  $('#cDt').value = c.dt; $('#cT').value = c.T; $('#cF0').value = c.fmin; $('#cF1').value = c.fmax; $('#cF').value = ''; $('#cDb').checked = !!c.db; $('#cA').checked = c.a !== false; $('#cB').checked = c.b !== false;
  $('#cDbL').style.display = c.mode === 'fft' ? '' : 'none';
  $('#cD').checked = !!c.diff; $('#cDL').style.display = c.mode === 'time' ? '' : 'none';
  $('#cFL').style.display = c.mode === 'fft' ? '' : 'none'; $$('.chtr').forEach(el => el.style.opacity = c.mode === 'time' ? 1 : .4);
  $('#cRun').textContent = c.run ? '■ Stop' : '▶ Start'; $('#cRun').classList.toggle('stop', c.run);
  const tg = $('#cTrig'); if (tg) { tg.checked = !!c.trig; $('#cTrigL').style.display = c.mode === 'time' ? '' : 'none'; } const lv = $('#cLive'); if (lv) { lv.textContent = c.run ? '● measuring' : '■ stopped'; lv.classList.toggle('on', c.run); }
  $('#cTitle').textContent = S.exp ? ` — Exp ${S.exp.n || ''} · ${curStep().t.replace(/<[^>]+>/g, '')}` : '';
}
let actx = null, asrc = null, atimer = 0;
function stopListen() { if (asrc) { try { asrc.stop(); } catch (e) {} asrc = null; } clearTimeout(atimer); $('#cListen').textContent = 'Listen'; $('#cListen').classList.remove('on'); }
function listen() {
  if (asrc) { stopListen(); return; }
  try {
    const cas = S.mods.cassy, ctx = simulate(250), sid = S.cas.b && cas && ctx.C(cas, 'ub1') ? 'ub1' : cas && ctx.C(cas, 'ua1') ? 'ua1' : null;
    if (!sid) { $('#cNote').textContent = 'Nothing to listen to — connect UA1 or UB1.'; return; }
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const x = ctx.I(cas, sid), sr = actx.sampleRate, n = Math.floor(0.25 * sr), buf = actx.createBuffer(1, n, sr), d = buf.getChannelData(0), st = FS / sr;
    let mean = 0;
    for (let k = 0; k < n; k++) { const a = ctx.i0 + Math.floor(k * st), b = ctx.i0 + Math.floor((k + 1) * st); let s = 0; for (let j = a; j < b; j++) s += x[j]; d[k] = s / Math.max(1, b - a); mean += d[k]; }
    mean /= n; let pk = 1e-6; for (let k = 0; k < n; k++) { d[k] -= mean; pk = Math.max(pk, Math.abs(d[k])); }
    const fade = Math.floor(sr * 0.004); for (let k = 0; k < n; k++) { d[k] = d[k] / pk * 0.7; if (k < fade) d[k] *= k / fade; if (k > n - fade) d[k] *= (n - k) / fade; }
    asrc = actx.createBufferSource(); asrc.buffer = buf; asrc.loop = true; const g = actx.createGain(); g.gain.value = 0.5; asrc.connect(g).connect(actx.destination); asrc.start();
    $('#cListen').textContent = `■ ${sid.toUpperCase()}`; $('#cListen').classList.add('on'); atimer = setTimeout(stopListen, 4000);
  } catch (err) { $('#cNote').textContent = 'Sound is not available in this viewer.'; stopListen(); }
}
function toggleRun() { S.cas.run = !S.cas.run; sfx(S.cas.run ? 'start' : 'stop'); casUI(); if (S.cas.run) { update(true); liveTick(); } }
function snap() {
  const url = $('#scope').toDataURL('image/png'), cap = `Exp ${S.exp.n} · ${curStep().t.replace(/<[^>]+>/g, '')} · ${S.cas.mode === 'fft' ? 'FFT' : S.cas.mode === 'xy' ? 'XY' : 'time'}`;
  S.shots.unshift({ url, cap }); $('#shots').hidden = false;
  $('#shotrow').innerHTML = S.shots.map((s, i) => `<figure><img src="${s.url}" data-i="${i}" alt="${esc(s.cap)}"><figcaption>${esc(s.cap)}</figcaption></figure>`).join('');
}

/* ---------- guide ---------- */
const curStep = () => S.exp.steps[Math.min(S.step, S.exp.steps.length - 1)];
function loadExp(e, step = 0) { evReset(); S.chal = null;
  S.exp = e; S.step = step;
  let mods = e.mods; if (e.id === 'free') { const sel = store.free || ['fg1', 'cftx', 'cfrx']; mods = ['psu', ...sel, 'cassy']; }
  mount(mods); S.wires = []; S.hist = []; S.active = {};
  renderGuide(); applyCas(curStep().cas); renderInsp(); renderRack(); save(); update(true);
}
function applyCas(cas) { if (!cas) return; Object.assign(S.cas, { fmin: 0, fmax: 50, diff: false, a: true, b: true }, cas); casUI(); }
function applySet(set) { if (!set) return; for (const [k, v] of Object.entries(set)) { const [m, p] = k.split('.'); if (S.mods[m]) S.mods[m].p[p] = v; } Object.assign(S.active, set); }
function setWires(w) {
  pushHist(); let n = 0;
  const near = (a, b) => { const p = layout[a], q = layout[b]; return !!(p && q) && Math.hypot(p[0] - q[0], p[1] - q[1]) <= 70; };
  S.wires = railJumpers().map(([a, b]) => ({ a, b, c: '#161616', j: true })).concat(earthWires().map(([a, b]) => ({ a, b, c: '#1d1d1d', j: false })), w.map(([a, b]) => { const o = sockDef(a)?.d === 'out', j = near(a, b);
    return { a: o ? a : b, b: o ? b : a, j, c: j ? '#161616' : b === 'cassy.ua1' || a === 'cassy.ua1' ? COLORS[0] : b === 'cassy.ub1' || a === 'cassy.ub1' ? COLORS[1] : [COLORS[2], COLORS[3], COLORS[4], COLORS[5]][n++ % 4] }; }));
  S.selWire = -1;
}
function check() {
  const st = curStep(), nr = netRoots(), out = [];
  if (!S.power) out.push(['bad', 'Power supply T1 is OFF']);
  const ps = powerState(); if (ps.short) out.push(['bad', 'Short circuit — a jumper or wire joins two different power rails']);
  if (S.mods.cassy) [['ua1', 'ga', 'A'], ['ub1', 'gb', 'B']].forEach(([u1, g, l]) => { if (S.wires.some(w => w.a === 'cassy.' + u1 || w.b === 'cassy.' + u1)) out.push([ps.earth('cassy.' + g) ? 'ok' : 'bad', ps.earth('cassy.' + g) ? `CASSY INPUT ${l} earthed (COM ⏚ to 0 V)` : `CASSY INPUT ${l} has no earth — wire COM ⏚ to a 0 V rail socket`]); });
  if (!ps.short) unpowered().forEach(id => out.push(['bad', `${MSHORT[id]} has no power — bridge its +15 V, 0 V and −15 V rails with jumpers`]));
  const req = st._w || st.w || [];
  for (const [a, b] of req) { const ok = nr.root(a) && nr.root(a) === nr.root(b); out.push([ok ? 'ok' : 'bad', `${sName(a)} → ${sName(b)}`]); }
  const reqSet = new Set(req.map(([a, b]) => [a, b].sort().join('|')));
  S.wires.forEach(w => { if (['rail', 'gnd'].includes(sockDef(w.a)?.d) || ['rail', 'gnd'].includes(sockDef(w.b)?.d)) return; if (!reqSet.has([w.a, w.b].sort().join('|'))) out.push(['warn', `Extra wire: ${sName(w.a)} → ${sName(w.b)}`]); });
  const set = { ...(st.set || {}), ...S.active };
  for (const [k, v] of Object.entries(set)) { if (k in (st.check || {})) continue; const cur = P(k); if (cur === undefined) continue; const ok = typeof v === 'number' ? Math.abs(cur - v) <= Math.max(1e-6, Math.abs(v) * 0.01, ['dk', 'fp', 'dt', 'ck', 'knob'].includes(k.split('.')[1]) ? 0.02 : 0) : cur === v; out.push([ok ? 'ok' : 'bad', `${MSHORT[k.split('.')[0]]} ${k.split('.')[1]} = ${fmtSet(k, v)}${ok ? '' : ` (now ${fmtSet(k, cur)})`}`]); }
  for (const [k, [v, tol]] of Object.entries(st.check || {})) { const cur = P(k), ok = Math.abs(cur - v) <= tol; out.push([ok ? 'ok' : 'bad', k === 'fmmod.knob' ? `Carrier tuned to 20 kHz${ok ? '' : ` (now ${kHz(fmFc(S.mods.fmmod))})`}` : `Clock tuned to 5 kHz${ok ? '' : ` (now ${kHz(pamFp(S.mods.pammod))})`}`]); }
  const bad = out.filter(x => x[0] === 'bad').length; sfx(bad ? 'bad' : 'ok');
  $('#chk').innerHTML = `<li class="${bad ? 'bad' : 'ok'}"><b>${bad ? bad + ' thing' + (bad > 1 ? 's' : '') + ' to fix' : 'Setup is correct — start the measurement'}</b></li>` + out.map(([c, t]) => `<li class="${c}">${esc(t)}</li>`).join('');
}
function fmtSet(k, v) { const p = k.split('.')[1]; if (typeof v === 'boolean') return v ? 'ON' : 'OFF'; if (p === 'f') return kHz(v); if (p === 'vpp') return v + ' Vss'; if (p === 'duty') return v + ' %'; if (p === 'off') return v + ' V'; if (p === 'phi') return v + '°'; if (['dk', 'fp', 'dt', 'ck', 'knob'].includes(p)) return f2(v * 100, 0) + ' % knob'; if (p === 'tau') return v === 't1' ? 'τ1' : 'τ2'; if (p === 'mask') return 'S' + v.toString(2).padStart(7, '0'); if (p === 'sweep') return v ? 'sweep' : 'fixed'; return String(v); }
function renderGuide() {
  const e = S.exp, st = curStep(), opts = [...EXPS, FREE].map(x => `<option value="${x.id}" ${x.id === e.id ? 'selected' : ''}>${x.n ? 'Exp ' + x.n + ' — ' : ''}${x.t}</option>`).join('');
  const all = ['fg1', 'fg2', 'cftx', 'noise', 'cfrx', 'fmmod', 'fmdem', 'pammod', 'pamdem', 'askmod', 'askdem', 'pcmmod', 'pcmdem', 'dmod', 'ddem'];
  $('#guide').innerHTML = `<div class="ghead"><select id="gExp" aria-label="Experiment">${opts}</select><h2>${e.n ? 'Exp ' + e.n + ': ' : ''}${e.t}</h2><div class="kit">${e.kit}</div>
    ${e.id === 'free' ? `<div class="free-pick">${all.map(id => `<label><input type="checkbox" data-id="${id}" ${S.order.includes(id) ? 'checked' : ''}>${MSHORT[id]}</label>`).join('')}</div>` : ''}
    <details class="th" open><summary>Key formulas</summary>${typeof e.th === 'string' ? `<p style="margin:8px 0 0">${e.th}</p>` : `<div class="fx">${e.th.cards.map(([l, f, n]) => `<div class="fc"><div class="fl">${l}</div><div class="ff">${f}</div>${n ? `<div class="fn">${n}</div>` : ''}</div>`).join('')}</div>${e.th.note ? `<p class="fnote">${e.th.note}</p>` : ''}`}</details></div>
    ${SH[e.id] ? `<div class="vtabs"><button data-view="steps" class="${S.view !== 'sheet' ? 'on' : ''}">Guided steps</button><button data-view="sheet" class="${S.view === 'sheet' ? 'on' : ''}">Lab sheet · every manual question answered</button></div>` : ''}
    ${S.view === 'sheet' && SH[e.id] ? '' : `<ol class="steps">${e.steps.map((s, i) => `<li><button data-i="${i}" class="${i === S.step ? 'on' : ''}"><span class="n">${i + 1}</span><span>${s.t}</span></button></li>`).join('')}</ol>`}
    ${S.view === 'sheet' && SH[e.id] ? `<div class="gbody">${renderSheet(e)}</div></div>` : ''}
    <div class="gbody" ${S.view === 'sheet' && SH[e.id] ? 'hidden' : ''}><div class="scard"><h3>${S.step + 1}. ${st.t}</h3><p>${st.d}</p>
      ${st.w && st.w.length && !S.chal ? `<details><summary style="cursor:pointer;font-size:14px;font-weight:600">Wiring list (${st.w.length} wires)</summary><ol class="wl">${st.w.map(([a, b]) => `<li>${esc(sName(a))} → ${esc(sName(b))}</li>`).join('')}</ol></details>` : ''}
      ${S.chal ? `<div class="chal"><b>Challenge running</b> — wire this step yourself, no hints. <span id="chalT">0:00</span><div class="acts"><button class="btn pri" id="chalGo">Submit</button><button class="btn" id="chalStop">Give up</button></div></div>` : `<div class="acts"><button class="btn pri" id="gSet">Set kit</button><button class="btn" id="gWire">Wire it for me</button><button class="btn" id="gChk">Check my setup</button><button class="btn" id="gChal" title="Unplug everything and wire this step against the clock">Challenge</button></div>`}<div id="chalRes"></div>
      <div id="pwr"></div><ul class="chk" id="chk"></ul>
      ${st.v ? `<div><div style="font-size:13px;font-weight:700;margin-bottom:6px">Variants</div><div class="chips">${st.v.map((v, i) => `<button class="chip" data-v="${i}">${v.l}</button>`).join('')}</div></div>` : ''}
      <div class="exp"><h4>What CASSY Lab should show</h4><div id="gExp2"></div></div>
      ${st.q ? `<div class="qa">${st.q.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>` : ''}
      <div class="snav"><button class="btn" id="gPrev" ${S.step ? '' : 'disabled'}>‹ Previous</button><button class="btn" id="gNext" ${S.step < e.steps.length - 1 ? '' : 'disabled'}>Next ›</button></div></div>
      <p style="font-size:12px;color:var(--mute);margin:0">Made by Ahmad Qatu · supervised by Dr. Ashraf Al-Rimawi and Dr. Rawan Sobh</p>
      ${e.post && e.post.length ? `<div class="scard"><h3>Post-lab notes</h3><div class="qa">${e.post.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div>` : ''}</div>`;
  $('#gExp').onchange = ev => { location.hash = ev.target.value; };
  $$('.vtabs button').forEach(b => b.onclick = () => { S.view = b.dataset.view; renderGuide(); $('#guide').scrollTop = 0; });
  if (S.view === 'sheet' && SH[e.id]) bindSheet(e);
  $$('.steps button').forEach(b => b.onclick = () => goStep(+b.dataset.i));
  $('#gPrev').onclick = () => goStep(S.step - 1); $('#gNext').onclick = () => goStep(S.step + 1);
  if (S.chal) { $('#chalGo').onclick = chalSubmit; $('#chalStop').onclick = () => { S.chal = null; renderGuide(); }; }
  else $('#gChal').onclick = () => { pushHist(); S.wires = []; applySet(st.set); for (const [k, [v]] of Object.entries(st.check || {})) { const [mm, pp] = k.split('.'); S.mods[mm].p[pp] = v; } applyCas(st.cas); S.chal = { t0: Date.now(), step: S.exp.id + ':' + S.step }; changed(true); renderGuide(); };
  if (!S.chal) $('#gSet').onclick = () => { applySet(st.set); for (const [k, [v]] of Object.entries(st.check || {})) { const [m, p] = k.split('.'); S.mods[m].p[p] = v; } applyCas(st.cas); changed(true); renderInsp(); check(); };
  if (!S.chal) { $('#gWire').onclick = () => { st._w = null; setWires(st.w || []); changed(true); check(); }; $('#gChk').onclick = check; }
  $$('.chip').forEach(b => b.onclick = () => { const v = st.v[+b.dataset.v]; applySet(v.set); if (v.w) { st._w = v.w; setWires(v.w); } if (v.cas) applyCas(v.cas); else if (v.w && !v.cas) applyCas(st.cas); $$('.chip').forEach(x => x.classList.toggle('on', x === b)); changed(true); renderInsp(); });
  $$('.free-pick input').forEach(cb => cb.onchange = () => { store.free = $$('.free-pick input').filter(x => x.checked).map(x => x.dataset.id); save(); const keep = S.wires; mount(['psu', ...store.free, 'cassy']); S.wires = keep.filter(w => sockDef(w.a) && sockDef(w.b)); renderRack(); update(true); });
  renderExpected();
}
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
setInterval(() => { const el = $('#chalT'); if (S.chal && el) el.textContent = mmss((Date.now() - S.chal.t0) / 1000); }, 500);
function chalSubmit() {
  const st = curStep(), nr = netRoots(), ps = powerState(), req = st.w || [];
  const okW = req.filter(([a, b]) => nr.root(a) && nr.root(a) === nr.root(b)).length, pw = !ps.short && !unpowered().length;
  const used = ['ua1', 'ub1'].filter(u1 => S.wires.some(w => w.a === 'cassy.' + u1 || w.b === 'cassy.' + u1)), earth = used.every(u1 => ps.earth('cassy.' + (u1 === 'ua1' ? 'ga' : 'gb')));
  const tot = req.length + 2, got = okW + (pw ? 1 : 0) + (earth ? 1 : 0), secs = (Date.now() - S.chal.t0) / 1000, key = 'commlab:best:' + S.chal.step;
  let best = null; try { best = +localStorage.getItem(key) || null; } catch (e) {}
  const perfect = got === tot; if (perfect && (!best || secs < best)) { try { localStorage.setItem(key, String(secs)); } catch (e) {} }
  S.chal = null; renderGuide(); check();
  $('#chalRes').innerHTML = `<div class="chalres ${perfect ? 'ok' : ''}"><div class="big">${got}/${tot}</div><div>${perfect ? 'Perfect wiring' : 'Not quite — the red lines below show what is missing'} · time ${mmss(secs)}${perfect && (!best || secs < best) ? ' · <b>new best!</b>' : best ? ` · best ${mmss(best)}` : ''}<br><small>${okW}/${req.length} connections · power ${pw ? '✓' : '✗'} · earth ${earth ? '✓' : '✗'}</small></div></div>`;
  update(true);
}
function goStep(i) { sfx('page'); evReset(); S.chal = null; S.step = Math.max(0, Math.min(S.exp.steps.length - 1, i)); S.active = {}; curStep()._w = null; renderGuide(); applyCas(curStep().cas); save(); update(true); $('#guide').scrollTop = 0; }
function renderPwr() { const el = $('#pwr'); if (!el) return; const ps = powerState(), up = unpowered();
  el.innerHTML = !up.length ? '' : `<div class="pwr">${ps.short ? '<b>Short circuit</b> between power rails.' : `<b>No power on:</b> ${up.map(id => esc(MSHORT[id])).join(', ')}.`} In the lab every panel is fed by black jumpers on the +15 V, 0 V and −15 V rails.<button class="btn" id="pwrBtn">Bridge power rails</button></div>`;
  const b = $('#pwrBtn'); if (b) b.onclick = bridgeRails; }
function renderExpected() { renderPwr(); const el = $('#gExp2'); if (!el) return; try { el.innerHTML = curStep().exp ? curStep().exp() : ''; } catch (err) { el.textContent = ''; } }

/* ---------- update loop ---------- */
let ut = 0;
function changed(full) { renderRack(); if (S.sel) { const ae = document.activeElement; if (!$('#insp').contains(ae)) renderInsp(); } update(full); }
function update(now) {
  renderExpected(); casUI();
  if (!S.cas.run) return;
  clearTimeout(ut); ut = setTimeout(() => { acquire(); drawScope(); readouts(); renderExpected(); }, now ? 0 : 40);
}

/* ---------- home ---------- */
function initHome() {
  $('#egrid').innerHTML = EXPS.map(e => `<a class="ecard" href="#${e.id}"><span class="no">${String(e.n).padStart(2, '0')}</span><h3>${e.t}</h3><span class="kit">${e.kit} · ${e.steps.length} steps</span><span class="go">Open on the bench →</span></a>`).join('') + `<a class="ecard free" href="#free"><span class="no" style="color:#fff">∞</span><h3>Free bench</h3><span class="kit">Mount any kits and wire anything you like.</span><span class="go" style="color:#ff8ab4">Open →</span></a>`;
  $('#gal').innerHTML = GALLERY.map(([f, t, c]) => `<figure><img src="kits/${f}.jpg" alt="${esc(t)}" loading="lazy"><figcaption><b>${esc(t)}</b>${esc(c)}</figcaption></figure>`).join('');
  const g = $('#gal'), stepBy = d => g.scrollBy({ left: d * (g.querySelector('figure').offsetWidth + 16), behavior: 'smooth' });
  $('#gprev').onclick = () => stepBy(-1); $('#gnext').onclick = () => stepBy(1);
  g.onkeydown = e => { if (e.key === 'ArrowLeft') stepBy(-1); if (e.key === 'ArrowRight') stepBy(1); };
  heroAnim(); homeFx();
}
/* home page motion: count-up figures, gentle reveal on scroll, light that follows the pointer on the cards */
/* repository links (GitHub) and sharing */
/* on GitHub Pages (user.github.io/repo) the repository is found from the address itself; elsewhere use the configured one */
const REPO = (() => { const m = location.hostname.match(/^([^.]+)\.github\.io$/i); if (m) { const seg = location.pathname.split('/').filter(Boolean)[0]; return `https://github.com/${m[1]}/${seg && !seg.includes('.') ? seg : m[1] + '.github.io'}`; } return 'https://github.com/ahmadqatu/commlab-virtual-bench'; })();
function initLinks() {
  $$('a.ext[data-repo]').forEach(a => { const p = a.dataset.repo; a.href = REPO + (p ? '/' + p : ''); a.target = '_blank'; a.rel = 'noopener'; });
  const url = () => location.href.split('#')[0];
  const wa = $('#shWa'); if (wa) wa.onclick = e => { e.preventDefault(); open('https://wa.me/?text=' + encodeURIComponent('CommLab Virtual Bench — wire the ENEE4113 kits and see the CASSY results before the lab: ' + url()), '_blank', 'noopener'); };
  const cp = $('#shCopy'); if (cp) cp.onclick = e => { e.preventDefault(); navigator.clipboard && navigator.clipboard.writeText(url()).then(() => flash('Link copied — paste it in your group')); };
}
function homeFx() { initLinks();
  const red = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('#egrid .ecard').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }));
  const count = el => { const n = +el.dataset.n, suf = el.dataset.s || '', t0 = performance.now(), d = 1400; const f = t => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(n * e) + (k === 1 ? suf : ''); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  if (red || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; const el = en.target; io.unobserve(el); if (el.dataset.n) count(el); else el.classList.add('in'); }), { threshold: 0.15 });
  $$('.facts b[data-n]').forEach(b => io.observe(b));
  $$('#v-home .sec-h, #egrid .ecard, .gal, .vstats div, .vcard, .how > div').forEach((el, i) => { el.classList.add('reveal'); el.style.transitionDelay = (el.classList.contains('ecard') || el.classList.contains('vcard') ? (i % 4) * 70 : 0) + 'ms'; io.observe(el); });
}
function heroAnim() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, sig = $('#sig'), mask = document.createElement('canvas'), buf = document.createElement('canvas');
  let mw = 0, t0 = performance.now();
  const fit = (cv) => { const W = cv.clientWidth, H = cv.clientHeight, d = devicePixelRatio || 1; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } return [W, H, d]; };
  function drawSig(now) {
    const [W, H, d] = fit(sig); if (!W) return; const g = sig.getContext('2d');
    if (mw !== W) { mw = W; for (const c of [mask, buf]) { c.width = W * d; c.height = H * d; }
      const m = mask.getContext('2d'), two = W < 560, lines = two ? [['Ahmad', .28], ['Qatu', .76]] : [['Ahmad Qatu', .53]]; m.setTransform(d, 0, 0, d, 0, 0); m.clearRect(0, 0, W, H);
      let fs = H * (two ? .44 : .78); m.font = `900 ${fs}px "Red Hat Display"`; const tw = Math.max(...lines.map(l => m.measureText(l[0]).width)); if (tw > W * .94) { fs *= W * .94 / tw; m.font = `900 ${fs}px "Red Hat Display"`; }
      m.fillStyle = '#fff'; m.textAlign = 'center'; m.textBaseline = 'middle'; lines.forEach(([s, y]) => m.fillText(s, W / 2, H * y)); mask.fs = fs; mask.lines = lines.map(l => l[1]); }
    const tt = reduce ? 4 : (now - t0) / 1000, reveal = Math.min(1, tt / 2.2), xr = W * reveal;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    // the "line" signal outside the letters: a calm carrier along the centre
    g.lineWidth = 1.2; g.strokeStyle = '#e0115f55'; g.beginPath();
    for (let x = 0; x <= xr; x += 2) { const y = H * .53 + 4 * Math.sin(x * .25 - tt * 6) * (0.6 + 0.4 * Math.sin(x * .012 - tt)); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    // faint letter bodies
    const LT = document.documentElement.dataset.theme === 'light';
    if (LT) { const b0 = buf.getContext('2d'); b0.setTransform(1, 0, 0, 1, 0, 0); b0.globalCompositeOperation = 'source-over'; b0.clearRect(0, 0, buf.width, buf.height); b0.drawImage(mask, 0, 0); b0.globalCompositeOperation = 'source-in'; b0.fillStyle = '#0b1f4b'; b0.fillRect(0, 0, buf.width, buf.height); g.globalAlpha = .08; g.drawImage(buf, 0, 0, W, H); g.globalAlpha = 1; }
    else { g.globalAlpha = .13; g.drawImage(mask, 0, 0, W, H); g.globalAlpha = 1; }
    // dense modulated carrier, then keep only what lies inside the letters
    const b = buf.getContext('2d'); b.setTransform(d, 0, 0, d, 0, 0); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, W, H);
    const grad = b.createLinearGradient(0, 0, W, 0); grad.addColorStop(0, '#ff5f8f'); grad.addColorStop(.5, LT ? '#24357a' : '#ffffff'); grad.addColorStop(1, '#7fb0ff');
    b.strokeStyle = grad; b.lineWidth = mask.fs > 110 ? 1.6 : 1.2;
    const amp = mask.fs * .62, kx = mask.fs > 110 ? .9 : 1.4;
    for (const ly of mask.lines) { b.beginPath(); for (let x = 0; x <= xr; x += .6) { const env = .55 + .45 * Math.sin(x * .02 - tt * 2.2), y = H * ly + amp * env * Math.sin(x * kx - tt * 14); x ? b.lineTo(x, y) : b.moveTo(x, y); } b.stroke(); } b.globalCompositeOperation = 'destination-in'; b.drawImage(mask, 0, 0, W, H);
    g.save(); g.shadowColor = LT ? '#ff4d8d66' : '#ff4d8d'; g.shadowBlur = LT ? 8 : 14; g.drawImage(buf, 0, 0, W, H); g.restore(); g.drawImage(buf, 0, 0, W, H);
    // the scanning beam while it writes
    if (reveal < 1) { const lg = g.createLinearGradient(xr - 40, 0, xr, 0); lg.addColorStop(0, '#e0115f00'); lg.addColorStop(1, '#ff9ab8cc'); g.fillStyle = lg; g.fillRect(xr - 40, 0, 40, H); }
  }
  function drawCh(cv, kind, now) {
    const [W, H, d] = fit(cv); if (!W) return; const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    g.strokeStyle = document.documentElement.dataset.theme === 'light' ? '#0b1f4b12' : '#ffffff12'; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(W * i / 8, 0); g.lineTo(W * i / 8, H); g.stroke(); }
    const tt = reduce ? 0 : now / 1000, col = document.documentElement.dataset.theme === 'light' ? (kind === 'am' ? '#d7263d' : '#1f5fd1') : (kind === 'am' ? '#ff6b81' : '#7fa8ff'); g.strokeStyle = col; g.lineWidth = 1.5; g.shadowColor = col; g.shadowBlur = 6; g.beginPath();
    let ph = 0;
    for (let x = 0; x <= W; x++) { const u = x / W * 3 + tt * .5; let y;
      if (kind === 'am') y = (1 + .55 * Math.sin(TAU * u)) * Math.cos(TAU * u * 14) * .38;
      else { ph += TAU * (14 + 7 * Math.sin(TAU * u)) / W * 3; y = Math.cos(ph + tt * 9) * .7; }
      const py = H / 2 - y * H / 2; x ? g.lineTo(x, py) : g.moveTo(x, py); }
    g.stroke(); g.shadowBlur = 0;
  }
  const loop = now => { if (!$('#v-home').hidden) { drawSig(now); drawCh($('#chA'), 'am', now); drawCh($('#chB'), 'fm', now); } if (!reduce) requestAnimationFrame(loop); };
  heroAnim.draw = now => { t0 = performance.now(); mw = 0; loop(now || performance.now()); };
  document.fonts && document.fonts.ready.then(() => { mw = 0; });
  new ResizeObserver(() => requestAnimationFrame(() => { mw = 0; if (reduce) loop(performance.now()); })).observe(sig);
  requestAnimationFrame(loop);
}

/* ---------- sign-in (email) + owner-only list ---------- */
const FBCFG = { apiKey: '__FB_KEY__', authDomain: 'commlab-virtual-bench.firebaseapp.com', projectId: 'commlab-virtual-bench', appId: '1:220229237461:web:ce3a7519cbb9eadc52405c' };
const OWNER = 'ahmadqatu18@gmail.com', FBV = 'https://www.gstatic.com/firebasejs/10.12.2/';
const EMRE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
let FBP = null;
function fb() { if (!FBP) FBP = (async () => { const [A, F, U] = await Promise.all([import(FBV + 'firebase-app.js'), import(FBV + 'firebase-firestore.js'), import(FBV + 'firebase-auth.js')]); const app = A.initializeApp(FBCFG); return { F, U, db: F.getFirestore(app), auth: U.getAuth(app) }; })(); return FBP; }
const myEmail = () => { try { return localStorage.getItem('commlab:email') || ''; } catch (e) { return ''; } };
async function logSignIn(email, page) {
  try { if (sessionStorage.getItem('commlab:logged') === email) return; } catch (e) {}
  if (!/^https?:$/.test(location.protocol) || /^(localhost|127\.)/.test(location.hostname)) return;
  try { const { F, db } = await fb(); await F.addDoc(F.collection(db, 'logins'), { email, at: F.serverTimestamp(), page: String(page || '').slice(0, 40) }); try { sessionStorage.setItem('commlab:logged', email); } catch (e) {} } catch (e) { console.warn('sign-in log failed', e); }
}
function showGate(page) {
  if ($('#gate')) return;
  const d = document.createElement('div'); d.id = 'gate'; d.className = 'gate';
  d.innerHTML = `<form class="gcard" novalidate><div class="glogo">∿</div><h2>Welcome to the bench</h2><p>Enter your email to open the experiments.</p>
    <input id="gEmail" type="email" inputmode="email" autocomplete="email" placeholder="you@student.birzeit.edu" required>
    <div class="gerr" id="gErr"></div><button class="btn pri" type="submit">Open the bench ›</button>
    <small>Your Gmail or university email both work — no password. Only the site author (Ahmad Qatu) can see who signed in; it is never shown to other students.</small>
    <a href="#home" class="gback">‹ Back to home</a></form>`;
  document.body.appendChild(d); document.documentElement.classList.add('gated');
  const inp = d.querySelector('#gEmail'); setTimeout(() => inp.focus(), 50);
  d.querySelector('form').onsubmit = ev => { ev.preventDefault(); const v = inp.value.trim().toLowerCase();
    if (!EMRE.test(v) || v.length > 120) { $('#gErr').textContent = 'Please type a valid email, e.g. name@gmail.com'; sfx('bad'); inp.focus(); return; }
    try { localStorage.setItem('commlab:email', v); } catch (e) {}
    hideGate(); sfx('ok'); logSignIn(v, page); paintMe(); };
}
function hideGate() { const g = $('#gate'); if (g) g.remove(); document.documentElement.classList.remove('gated'); }
function paintMe() { const m = $('#meLine'); if (!m) return; const e = myEmail(); m.innerHTML = e ? `Signed in as <b>${e.replace(/</g, '&lt;')}</b> · <a href="#" id="meChange">change</a>` : ''; const c = $('#meChange'); if (c) c.onclick = ev => { ev.preventDefault(); try { localStorage.removeItem('commlab:email'); sessionStorage.removeItem('commlab:logged'); } catch (e) {} paintMe(); if (!$('#v-bench').hidden) showGate(location.hash.slice(1)); }; }
async function openAdmin() {
  let p = $('#adm'); if (!p) { p = document.createElement('div'); p.id = 'adm'; p.className = 'adm'; document.body.appendChild(p); }
  p.innerHTML = `<div class="acard"><div class="ahead"><h2>Who signed in</h2><span class="amute">visible only to the site owner</span><a href="#home" class="aclose" aria-label="Close">✕</a></div><div id="aBody" class="amute">Loading…</div></div>`;
  let K; try { K = await fb(); } catch (e) { $('#aBody').textContent = 'Could not reach the sign-in service (are you offline?).'; return; }
  const { U, F, auth, db } = K;
  const render = async user => {
    const b = $('#aBody'); if (!b) return;
    if (!user) { b.innerHTML = `<p>Sign in with the owner's Google account to see the list.</p><button class="btn pri" id="aIn">Sign in with Google</button>`; $('#aIn').onclick = async () => { try { await U.signInWithPopup(auth, new U.GoogleAuthProvider()); } catch (e) { b.insertAdjacentHTML('beforeend', `<p class="gerr">${e.code || e.message}</p>`); } }; return; }
    if ((user.email || '').toLowerCase() !== OWNER) { b.innerHTML = `<p>You are signed in as <b>${user.email}</b>. This page is for the site owner only.</p><button class="btn" id="aOut">Sign out</button>`; $('#aOut').onclick = () => U.signOut(auth); return; }
    b.innerHTML = 'Loading the list…';
    try {
      const snap = await F.getDocs(F.query(F.collection(db, 'logins'), F.orderBy('at', 'desc'), F.limit(10000)));
      const by = new Map(); let today = 0; const d0 = new Date(); d0.setHours(0, 0, 0, 0);
      snap.forEach(doc => { const r = doc.data(), t = r.at && r.at.toDate ? r.at.toDate() : null; if (t && t >= d0) today++; const k = r.email; const o = by.get(k) || { email: k, n: 0, first: t, last: t, pages: new Set() }; o.n++; if (t && (!o.first || t < o.first)) o.first = t; if (t && (!o.last || t > o.last)) o.last = t; if (r.page) o.pages.add(r.page); by.set(k, o); });
      const rows = [...by.values()].sort((a, b) => (b.last || 0) - (a.last || 0));
      const fmt = t => t ? t.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
      b.innerHTML = `<div class="astats"><div><b>${rows.length}</b><span>different emails</span></div><div><b>${snap.size}</b><span>sign-ins</span></div><div><b>${today}</b><span>today</span></div></div>
        <div class="atools"><input id="aQ" placeholder="Search email…"><button class="btn" id="aCopy">Copy emails</button><button class="btn" id="aCsv">Download CSV</button><button class="btn" id="aRef">Refresh</button><button class="btn" id="aOut">Sign out</button></div>
        <div class="atab"><table><thead><tr><th>#</th><th>Email</th><th>First sign-in</th><th>Last sign-in</th><th>Times</th></tr></thead><tbody>${rows.map((r, i) => `<tr data-e="${r.email}"><td>${i + 1}</td><td>${r.email}</td><td>${fmt(r.first)}</td><td>${fmt(r.last)}</td><td>${r.n}</td></tr>`).join('') || '<tr><td colspan="5">Nobody yet.</td></tr>'}</tbody></table></div>`;
      $('#aQ').oninput = e => { const q = e.target.value.toLowerCase(); $$('#aBody tbody tr[data-e]').forEach(tr => tr.hidden = !tr.dataset.e.includes(q)); };
      $('#aCopy').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(rows.map(r => r.email).join('\n')); sfx('ok'); $('#aCopy').textContent = 'Copied ✓'; };
      $('#aCsv').onclick = () => { const csv = 'email,first,last,times\n' + rows.map(r => [r.email, r.first ? r.first.toISOString() : '', r.last ? r.last.toISOString() : '', r.n].join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'commlab-sign-ins.csv'; a.click(); };
      $('#aRef').onclick = () => render(auth.currentUser); $('#aOut').onclick = () => U.signOut(auth);
    } catch (e) { b.innerHTML = `<p class="gerr">Could not read the list: ${e.code || e.message}</p>`; }
  };
  U.onAuthStateChanged(auth, render);
}

/* ---------- routing ---------- */
function route() {
  const h = location.hash.slice(1) || 'home', e = [...EXPS, FREE].find(x => x.id === h);
  const bench = !!e || h === 'bench';
  $('#v-home').hidden = bench; $('#v-bench').hidden = !bench;
  if (bench && !myEmail()) showGate(h); else hideGate();
  if (h === 'admin') openAdmin(); else { const a = $('#adm'); if (a) a.remove(); }
  $$('.top nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === (bench ? 'bench' : h === 'kits' || h === 'experiments' || h === 'verify' ? h : 'home')));
  if (bench) {
    const tgt = e || [...EXPS, FREE].find(x => x.id === store.exp) || EXPS[0];
    if (!S.exp || S.exp.id !== tgt.id) loadExp(tgt, !e && store.step ? store.step : 0); else { renderRack(); update(true); }
    window.scrollTo(0, 0);
  } else { if (h === 'kits' || h === 'experiments' || h === 'verify' || h === 'news') setTimeout(() => document.getElementById(h).scrollIntoView(), 0); else window.scrollTo(0, 0); }
}

function renderVerify() {
  const g = $('#vGrid'); if (!g || typeof VERIFY === 'undefined') return;
  const exact = VERIFY.filter(r => r[2] !== null && r[2] !== 0 && Math.abs((r[3] - r[2]) / r[2]) < 0.005).length;
  $('#vStats').innerHTML = `<div><b>${VMETA.n}</b><span>checks against theory</span></div><div><b>${VMETA.screens}</b><span>CASSY screens audited, 0 errors</span></div><div><b>${exact}/${VMETA.n}</b><span>within 0.5 % of the formula</span></div><div><b>${VMETA.max} %</b><span>largest difference (PCM hold steps)</span></div>`;
  const by = {}; VERIFY.forEach(r => (by[r[0]] = by[r[0]] || []).push(r));
  const fmt = (v, u) => v === null ? '—' : (Math.abs(v) >= 10 ? v.toFixed(2) : v.toFixed(3)) + ' ' + u;
  g.innerHTML = Object.keys(by).map(n => { const ex = EXPS.find(x => x.n === +n); return `<div class="vcard"><h3><span>Exp ${n} · ${ex ? ex.t : ''}</span><a href="#exp-${n}">Open ›</a></h3><table><tr><th>Check</th><th>Theory</th><th>Simulator</th><th>Δ</th></tr>${by[n].map(([, w, t, s, u, note]) => { const e = t === null || t === 0 ? null : 100 * (s - t) / Math.abs(t); return `<tr><td>${w}${note ? `<small>${note}</small>` : ''}</td><td class="n">${t === null ? 'present' : fmt(t, u)}</td><td class="n">${fmt(s, u)}</td><td><span class="vok${e !== null && Math.abs(e) >= 1 ? ' w' : ''}">${e === null ? '✓' : (Math.abs(e) < 0.05 ? '0.0' : (e > 0 ? '+' : '') + e.toFixed(1)) + ' %'}</span></td></tr>`; }).join('')}</table></div>`; }).join('');
}
/* ---------- lab sheet ---------- */
const SHRES = {};
function cellHtml(c, r, j) { return typeof c === 'function' ? (r && r[j] !== undefined ? r[j] : '<span class="pend">—</span>') : c; }
function renderSheet(e) {
  const items = SH[e.id], res = SHRES[e.id] || {};
  let n = 0;
  return `<div class="sheet"><p class="shintro">Follows the manual line by line. <b>Set up</b> wires the kit and turns the knobs exactly as asked; <b>Measure</b> fills a table from the virtual bench, next to the theory. Use it to check your readings and to understand each answer.</p>
    <div class="sacts" style="margin:-2px 0 8px"><button class="btn pri" id="shAll">Measure every table ▶▶</button><button class="btn" id="shPrint">Print / save as PDF</button><span class="sprog" id="shAllP"></span></div>
    ${items.map((it, i) => { if (it.h) return `<h3 class="shh">${it.h}</h3>`; n++; const a = typeof it.a === 'function' ? (() => { try { return it.a(); } catch (er) { return ''; } })() : it.a;
      const t = it.t, r = res[i];
      return `<div class="sq" data-i="${i}"><div class="sqh"><span class="sn">${n}</span><span class="sr">${it.r || ''}</span>${it.go ? `<button class="btn sgo" data-go="${it.go.join(',')}">Set up ›</button>` : ''}</div><div class="sqq">${it.q}</div>
        ${t ? `<div class="stw"><table class="stab"><tr>${t.cols.map(c => `<th>${c}</th>`).join('')}</tr>${t.rows.map((row, k) => `<tr>${row.map((c, j) => `<td>${cellHtml(c, r && r[k], j)}</td>`).join('')}</tr>`).join('')}</table></div>
          <div class="sacts"><button class="btn pri smeas" data-i="${i}">${r ? 'Measure again' : 'Measure on the bench ▶'}</button><button class="btn scopy" data-i="${i}" ${r ? '' : 'disabled'}>Copy table</button><span class="sprog" id="sp${i}"></span></div>
          ${r && t.fit ? `<div class="sfit">${(() => { try { return t.fit(t.rows.map((row, k) => r[k][row.findIndex(c => typeof c === 'function')])); } catch (er) { return ''; } })()}</div>` : ''}
          ${r && t.chart ? `<canvas class="schart" id="sc${i}" height="230"></canvas>` : ''}
          ${t.note ? `<div class="sa">${t.note}</div>` : ''}` : ''}
        ${a ? `<div class="sa">${a}</div>` : ''}</div>`; }).join('')}
    ${e.post && e.post.length ? `<h3 class="shh">Post-lab questions</h3>${e.post.map(([q, ans]) => `<div class="sq"><div class="sqh"><span class="sn">${++n}</span><span class="sr">Post-lab</span></div><div class="sqq">${q}</div><div class="sa">${ans}</div></div>`).join('')}` : ''}</div>`;
}
function sheetGo(step, v) {
  const sc = $('#guide').scrollTop, st = S.exp.steps[step]; S.step = step; S.active = {}; st._w = null;
  applySet(st.set); for (const [k, [x]] of Object.entries(st.check || {})) { const [m, p] = k.split('.'); S.mods[m].p[p] = x; }
  setWires(st.w || []); applyCas(st.cas);
  if (v != null && st.v && st.v[v]) { const vv = st.v[v]; applySet(vv.set); if (vv.w) { st._w = vv.w; setWires(vv.w); } if (vv.cas) applyCas(vv.cas); }
  save(); changed(true); renderGuide(); $('#guide').scrollTop = sc;
  flash(`Set up: step ${step + 1} · ${st.t.replace(/<[^>]+>/g, '')}${v != null && st.v ? ' · ' + st.v[v].l.replace(/<[^>]+>/g, '') : ''}`);
  const sc2 = document.querySelector('.cassy'); if (sc2 && innerWidth < 1100) sc2.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function sheetMeasure(e, i) {
  const it = SH[e.id][i], t = it.t, s0 = S.step, out = [], sp = $('#sp' + i), run0 = S.cas.run; S.cas.run = false; S.sheetBusy = true;
  for (let k = 0; k < t.rows.length; k++) {
    const row = t.rows[k], vals = [];
    for (let j = 0; j < row.length; j++) { if (typeof row[j] === 'function') { let v; try { v = row[j](); } catch (er) { v = 'error'; } vals[j] = v; } }
    out.push(vals); if (sp) sp.textContent = `measuring ${k + 1}/${t.rows.length}…`;
    await new Promise(r => setTimeout(r, 0));
  }
  (SHRES[e.id] = SHRES[e.id] || {})[i] = out; S.cas.run = run0; S.sheetBusy = false;
  const sc = $('#guide').scrollTop; S.step = s0; S.active = {}; applyCas(curStep().cas); renderGuide(); $('#guide').scrollTop = sc; update(true);
}
function sheetChart(e, i) {
  const it = SH[e.id][i], t = it.t, ch = t.chart, cv = $('#sc' + i), r = (SHRES[e.id] || {})[i]; if (!cv || !r) return;
  const W = cv.clientWidth || 400, H = 230, dpr = devicePixelRatio || 1; cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const L = 46, R = 12, T = 22, Bm = 52, num = v => parseFloat(String(v).replace(/<[^>]+>/g, ''));
  const ser = []; ch.series.forEach(([c, name], si) => { const th = t.rows.map(row => num(typeof row[c] === 'function' ? r[t.rows.indexOf(row)][c] : row[c]) / (ch.div || 1)); ser.push({ name: name + ' theory', y: th, dash: true, col: si ? '#1f5fd1' : '#d7263d' });
    if (typeof t.rows[0][c + 1] === 'function') ser.push({ name: name + ' bench', y: t.rows.map((row, k) => num(r[k][c + 1]) / (ch.div || 1)), dot: true, col: si ? '#1f5fd1' : '#d7263d' }); });
  const xs = ch.x, lx = v => ch.logx ? Math.log10(v) : v, x0 = lx(xs[0]), x1 = lx(xs[xs.length - 1]); const all = ser.flatMap(s => s.y).filter(isFinite); let y0 = Math.min(0, ...all), y1 = Math.max(...all) * 1.1 || 1;
  const X = v => L + (lx(v) - x0) / (x1 - x0) * (W - L - R), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - Bm);
  g.strokeStyle = '#d6dbe4'; g.fillStyle = '#5b6478'; g.font = '11px "Red Hat Text"'; g.textAlign = 'right';
  for (let k = 0; k <= 4; k++) { const v = y0 + (y1 - y0) * k / 4; g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(W - R, Y(v)); g.stroke(); g.fillText(f2(v, v >= 10 ? 0 : 2), L - 4, Y(v) + 4); }
  g.textAlign = 'center'; xs.forEach(v => g.fillText(v >= 1000 ? v / 1000 + 'k' : v, X(v), H - Bm + 16));
  ser.forEach(s => { g.strokeStyle = s.col; g.fillStyle = s.col; g.lineWidth = 2; g.setLineDash(s.dash ? [5, 4] : []); if (!s.dot) { g.beginPath(); s.y.forEach((v, k) => isFinite(v) && (k ? g.lineTo(X(xs[k]), Y(v)) : g.moveTo(X(xs[k]), Y(v)))); g.stroke(); } else s.y.forEach((v, k) => { if (isFinite(v)) { g.beginPath(); g.arc(X(xs[k]), Y(v), 3.5, 0, TAU); g.fill(); } }); });
  g.setLineDash([]); g.textAlign = 'left'; g.font = '600 11px "Red Hat Text"'; ser.forEach((s, k) => { g.fillStyle = s.col; g.fillText((s.dot ? '● ' : '– – ') + s.name.replace(/<[^>]+>/g, ''), 8 + (k % 2) * Math.max(110, (W - 16) / 2), H - 22 + Math.floor(k / 2) * 14); });
  g.fillStyle = '#5b6478'; g.font = '600 11px "Red Hat Text"'; g.fillText(ch.y.replace(/<[^>]+>/g, ''), 6, 12);
}
function printSheet(e) {
  const src = document.querySelector('.sheet'); if (!src) return; const c = src.cloneNode(true);
  c.querySelectorAll('canvas').forEach((cv, k) => { const o = src.querySelectorAll('canvas')[k], im = document.createElement('img'); im.src = o.toDataURL('image/png'); im.style.width = '100%'; cv.replaceWith(im); });
  c.querySelectorAll('button, .sacts').forEach(b => b.remove());
  let w = document.getElementById('printwrap'); if (w) w.remove(); w = document.createElement('div'); w.id = 'printwrap';
  w.innerHTML = `<h1>Exp ${e.n}: ${e.t}</h1><p class="pcred">Lab sheet from CommLab Virtual Bench — made by Ahmad Qatu · supervised by Dr. Ashraf Al-Rimawi and Dr. Rawan Sobh · ENEE4113, Birzeit University</p>`; w.appendChild(c);
  document.body.appendChild(w); document.body.classList.add('printing'); setTimeout(() => { window.print(); setTimeout(() => { document.body.classList.remove('printing'); w.remove(); }, 400); }, 50);
}
function bindSheet(e) {
  const all = $('#shAll'); if (all) all.onclick = async () => { all.disabled = true; const idx = SH[e.id].map((it, i) => it.t ? i : -1).filter(i => i >= 0); for (let k = 0; k < idx.length; k++) { const p = $('#shAllP'); if (p) p.textContent = `table ${k + 1} of ${idx.length}…`; await sheetMeasure(e, idx[k]); } const p = $('#shAllP'); if (p) p.textContent = `all ${idx.length} tables measured ✓`; };
  const pr = $('#shPrint'); if (pr) pr.onclick = () => printSheet(e);
  $$('.sgo').forEach(b => b.onclick = () => { const [s, v] = b.dataset.go.split(',').map(Number); sheetGo(s, isNaN(v) ? null : v); });
  $$('.smeas').forEach(b => b.onclick = () => { b.disabled = true; sheetMeasure(e, +b.dataset.i); });
  $$('.scopy').forEach(b => b.onclick = () => { const tb = b.closest('.sq').querySelector('.stab'); const txt = [...tb.rows].map(r => [...r.cells].map(c => c.innerText.trim()).join('\t')).join('\n'); navigator.clipboard && navigator.clipboard.writeText(txt).then(() => flash('Table copied — paste it into Word or Excel')); });
  Object.keys(SHRES[e.id] || {}).forEach(i => sheetChart(e, +i));
}

/* ---------- bench measurement engine (used by the lab sheet to fill the manual's tables) ---------- */
const B = {
  /* set a step up exactly as the guide does (kit settings, wiring, CASSY settings), optionally a variant and extra settings, then acquire */
  go(step, o = {}) {
    const st = S.exp.steps[step]; S.step = step; S.active = {}; applySet(st.set);
    for (const [k, [v]] of Object.entries(st.check || {})) { const [m, p] = k.split('.'); S.mods[m].p[p] = v; }
    let w = st.w || [], cas = st.cas;
    if (o.v != null && st.v) { const v = st.v[o.v]; applySet(v.set); if (v.w) w = v.w; if (v.cas) cas = v.cas; }
    if (o.set) applySet(o.set); if (o.w) w = o.w;
    S.wires = []; setWires(w); Object.assign(S.cas, { fmin: 0, fmax: 50, diff: false, a: true, b: true }, cas || {}, o.cas || {}); if (S.cas.mode === 'time' && !(o.cas && o.cas.dt)) S.cas.dt = 2.5;   /* sheet measurements: finest interval so peaks are not missed */
    S.tShift = 0; S.benchMode = true; try { acquire(); } finally { S.benchMode = false; } return acq;
  },
  x: ch => acq && acq[ch === 'a' ? 'a' : 'b'],
  vss(ch) { const x = B.x(ch); if (!x) return NaN; let lo = Infinity, hi = -Infinity; for (const v of x) { if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo; },
  mean(ch) { const x = B.x(ch); if (!x) return NaN; let s = 0; for (const v of x) s += v; return s / x.length; },
  /* amplitude of the spectral line nearest fk (kHz) */
  peak(ch, fk, tol = 0.15) { const x = B.x(ch); if (!x) return NaN; const sp = spectrum(x, acq.dt); let best = 0; sp.A.forEach((a, k) => { if (k && Math.abs(sp.F[k] / 1e3 - fk) <= tol && a > best) best = a; }); return best; },
  /* frequency (kHz) of the strongest line between f0 and f1 */
  pf(ch, f0, f1) { const x = B.x(ch); if (!x) return NaN; const sp = spectrum(x, acq.dt); let best = -1, bk = 0; sp.A.forEach((a, k) => { const f = sp.F[k] / 1e3; if (k && f >= f0 && f <= f1 && a > best) { best = a; bk = k; } }); let sw = 0, sf = 0; for (let j = Math.max(1, bk - 4); j <= Math.min(sp.A.length - 1, bk + 4); j++) { const w = sp.A[j] ** 2; sw += w; sf += w * sp.F[j]; } return sf / sw / 1e3; },
  /* time shift (µs) of UB1 against UA1, measured from the phase of both signals at f (Hz) */
  shift(f) { const a = B.x('a'), b = B.x('b'); if (!a || !b) return NaN; const ph = x => { let c = 0, s = 0; for (let i = 0; i < x.length; i++) { const t = i * acq.dt; c += x[i] * Math.cos(TAU * f * t); s += x[i] * Math.sin(TAU * f * t); } return Math.atan2(s, c); };
    let d = ph(b) - ph(a); while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d / (TAU * f) * 1e6; },
  /* largest tracking error |UB1 − UA1| */
  err() { const a = B.x('a'), b = B.x('b'); if (!a || !b) return NaN; let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; },
  restore() { const st = S.step; goStep(st); },
};

/* ---------- boot ---------- */
initHome(); initRack(); initCassy(); renderVerify();
$('#shotrow').onclick = e => { const im = e.target.closest('img'); if (!im) return; $('#dlgImg').src = S.shots[+im.dataset.i].url; $('#dlg').showModal(); };
$('#dlgClose').onclick = () => $('#dlg').close();
$('#dlgCopy').onclick = async () => { try { const b = await (await fetch($('#dlgImg').src)).blob(); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); $('#dlgCopy').textContent = 'Copied'; } catch (err) { $('#dlgCopy').textContent = 'Copy not allowed here — right-click the image'; } setTimeout(() => $('#dlgCopy').textContent = 'Copy image', 2500); };
addEventListener('hashchange', route); route(); paintMe(); if (myEmail()) logSignIn(myEmail(), location.hash.slice(1) || 'home');
