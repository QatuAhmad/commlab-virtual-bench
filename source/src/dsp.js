/* ===================== DSP CORE ===================== */
const FS = 400000;            // internal simulation rate (Hz)
const TAU = 2 * Math.PI;
const np2 = n => { let p = 1; while (p < n) p <<= 1; return p; };

function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (inv ? 1 : -1) * TAU / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

/* Analytic signal -> instantaneous frequency (Hz) and envelope */
function analytic(x) {
  const N = x.length, M = np2(N), re = new Float64Array(M), im = new Float64Array(M);
  re.set(x); fft(re, im, false);
  for (let k = 1; k < M / 2; k++) { re[k] *= 2; im[k] *= 2; }
  for (let k = M / 2 + 1; k < M; k++) { re[k] = 0; im[k] = 0; }
  fft(re, im, true);
  const env = new Float64Array(N), f = new Float64Array(N);
  let prev = Math.atan2(im[0], re[0]);
  for (let i = 0; i < N; i++) {
    env[i] = Math.hypot(re[i], im[i]);
    const ph = Math.atan2(im[i], re[i]);
    let d = ph - prev; d -= TAU * Math.round(d / TAU); prev = ph;
    f[i] = d * FS / TAU;
  }
  f[0] = f[1] || 0;
  return { env, f };
}

/* zero-phase spectral shaping: gain(f) */
function fftShape(x, gain) {
  const N = x.length, M = np2(N), re = new Float64Array(M), im = new Float64Array(M);
  re.set(x); fft(re, im, false);
  for (let k = 0; k <= M / 2; k++) {
    const g = gain(k * FS / M);
    re[k] *= g; im[k] *= g;
    if (k > 0 && k < M / 2) { re[M - k] *= g; im[M - k] *= g; }
  }
  fft(re, im, true);
  return re.slice(0, N);
}

/* RBJ biquad low pass (time domain, real phase shift) */
function biq(x, fc, Q, gain = 1) {
  const w = TAU * fc / FS, a = Math.sin(w) / (2 * Q), c = Math.cos(w);
  const b0 = (1 - c) / 2, b1 = 1 - c, b2 = (1 - c) / 2, a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
  const B0 = b0 / a0 * gain, B1 = b1 / a0 * gain, B2 = b2 / a0 * gain, A1 = a1 / a0, A2 = a2 / a0;
  const y = new Float64Array(x.length);
  let x1 = x[0], x2 = x[0], y1 = x[0] * gain, y2 = x[0] * gain;
  for (let i = 0; i < x.length; i++) {
    const v = B0 * x[i] + B1 * x1 + B2 * x2 - A1 * y1 - A2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
const BW_Q = { 2: [0.7071], 4: [0.5412, 1.3066], 6: [0.5176, 0.7071, 1.9319] };
function butter(x, fc, order = 4, gain = 1) {
  let y = x; BW_Q[order].forEach((q, i) => { y = biq(y, fc, q, i ? 1 : gain); }); return y;
}
/* analog magnitude/phase of the same cascades (for expected values) */
function lpH(f, fc, Qs) {
  let mag = 1, ph = 0; const u = f / fc;
  for (const q of Qs) { const re = 1 - u * u, im = u / q; mag /= Math.hypot(re, im); ph -= Math.atan2(im, re); }
  return { mag, ph };
}
const butterH = (f, fc, order = 4) => lpH(f, fc, BW_Q[order]);

/* first-order shelf (pre-emphasis) H = (1+s t1)/(1+s t2) via bilinear */
function shelf(x, t1, t2) {
  const K = 2 * FS, b0 = 1 + K * t1, b1 = 1 - K * t1, a0 = 1 + K * t2, a1 = 1 - K * t2;
  const y = new Float64Array(x.length); let xp = x[0], yp = x[0];
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * xp - a1 * yp) / a0; xp = x[i]; yp = v; y[i] = v; }
  return y;
}
const shelfH = (f, t1, t2) => Math.hypot(1, TAU * f * t1) / Math.hypot(1, TAU * f * t2);

/* moving average (used for soft keying shaping) */
function smooth(x, n) {
  n = Math.max(1, Math.round(n)); const y = new Float64Array(x.length); let s = 0;
  for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= n) s -= x[i - n]; y[i] = s / Math.min(i + 1, n); }
  return y;
}

/* Bessel J_n(x) by series (fine for x < 20) */
function besselJ(n, x) {
  let s = 0, term;
  for (let k = 0; k < 60; k++) {
    term = Math.pow(-1, k) * Math.pow(x / 2, 2 * k + n) / (fact(k) * fact(k + n));
    s += term; if (Math.abs(term) < 1e-12 && k > n) break;
  }
  return s;
}
const _f = [1]; function fact(n) { for (let i = _f.length; i <= n; i++) _f[i] = _f[i - 1] * i; return _f[n]; }

/* amplitude spectrum with flat-top window (accurate line heights) */
function spectrum(x, dt) {
  const N = x.length, M = np2(N), re = new Float64Array(M), im = new Float64Array(M);
  let mean = 0; for (let i = 0; i < N; i++) mean += x[i]; mean /= N;
  const a = [0.21557895, 0.41663158, 0.277263158, 0.083578947, 0.006947368];
  for (let i = 0; i < N; i++) { const u = TAU * i / (N - 1), w = a[0] - a[1] * Math.cos(u) + a[2] * Math.cos(2 * u) - a[3] * Math.cos(3 * u) + a[4] * Math.cos(4 * u); re[i] = (x[i] - mean) * w; }
  fft(re, im, false);
  const K = M / 2, A = new Float64Array(K), F = new Float64Array(K), df = 1 / (M * dt);
  for (let k = 0; k < K; k++) { A[k] = 2 * Math.hypot(re[k], im[k]) / (N * a[0]); F[k] = k * df; }
  A[0] = Math.abs(mean);
  return { A, F, df };
}
function peaks(sp, fmin, fmax, n = 8, floor = 0.01) {
  const { A, F } = sp, out = [];
  for (let k = 1; k < A.length - 1; k++) {
    if (F[k] < fmin || F[k] > fmax) continue;
    if (A[k] > floor && A[k] >= A[k - 1] && A[k] > A[k + 1]) { let sw = 0, sf = 0; for (let j = Math.max(1, k - 4); j <= Math.min(A.length - 1, k + 4); j++) { const w = A[j] * A[j]; sw += w; sf += w * F[j]; } out.push({ f: sw ? sf / sw : F[k], a: A[k] }); }
  }
  out.sort((a, b) => b.a - a.a);
  return out.slice(0, n).sort((a, b) => a.f - b.f);
}
function stats(x) {
  let mn = Infinity, mx = -Infinity, s = 0, s2 = 0;
  for (const v of x) { if (v < mn) mn = v; if (v > mx) mx = v; s += v; s2 += v * v; }
  const mean = s / x.length, rms = Math.sqrt(s2 / x.length);
  return { mn, mx, pp: mx - mn, mean, rms };
}
function zcFreq(x, dt) {
  /* rising crossings of the mid level, each timed by linear interpolation between the two samples around it (sub-sample accuracy), hysteresis against noise */
  const st = stats(x); if (st.pp < 1e-3) return 0;
  const mid = (st.mx + st.mn) / 2, hy = st.pp * 0.1; let state = x[0] > mid, first = -1, last = -1, n = 0;
  const tc = i => { let k = i; while (k > 1 && x[k - 1] > mid) k--; const a = x[k - 1], b = x[k]; return b === a ? k : (k - 1) + (mid - a) / (b - a); };
  for (let i = 1; i < x.length; i++) {
    if (!state && x[i] > mid + hy) { state = true; const t = tc(i); if (first < 0) first = t; else n++; last = t; }
    else if (state && x[i] < mid - hy) state = false;
  }
  return n > 0 ? n / ((last - first) * dt) : 0;
}
