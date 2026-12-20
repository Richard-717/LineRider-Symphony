'use strict';

// Reuse the same Hann window, FFT buffers and twiddle factors for the whole clip.
function spectrum(n) {
  const re = new Float64Array(n), im = new Float64Array(n);
  const hann = new Float64Array(n), reverse = new Uint32Array(n);
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
  for (let i = 0; i < n; i++) {
    const a = 2 * Math.PI * i / n;
    reverse[i] = (reverse[i >>> 1] >>> 1) | ((i & 1) * n / 2);
    hann[i] = 0.5 - 0.5 * Math.cos(a);
    if (i < n / 2) {
      cos[i] = Math.cos(a);
      sin[i] = -Math.sin(a);
    }
  }
  return (x, center, out) => {
    const start = center - n / 2;
    im.fill(0);
    for (let i = 0; i < n; i++) re[reverse[i]] = (x[start + i] ?? 0) * hann[i];
    for (let h = 1; h < n; h *= 2) {
      const stride = n / (2 * h);
      for (let a = 0; a < n; a += 2 * h) {
        for (let i = a, j = 0; i < a + h; i++, j += stride) {
          const k = i + h;
          const r = re[k] * cos[j] - im[k] * sin[j];
          const s = re[k] * sin[j] + im[k] * cos[j];
          re[k] = re[i] - r;
          im[k] = im[i] - s;
          re[i] += r;
          im[i] += s;
        }
      }
    }
    for (let k = 0; k < out.length; k++) out[k] = Math.sqrt(re[k] ** 2 + im[k] ** 2);
  };
}

// Refine only isolated attacks. With overlapping notes the spectral estimate
// is usually safer than the first large sample of an already sounding note.
function refine(x, at, rate) {
  const radius = Math.round(rate * 0.03);
  const a = Math.max(0, at - radius), b = Math.min(x.length, at + radius);
  let floor = 0, peak = 0;
  for (let i = a; i < b; i++) {
    const v = Math.abs(x[i]);
    if (i < at - radius / 2) floor = Math.max(floor, v);
    peak = Math.max(peak, v);
  }
  if (floor < peak * 0.25) {
    const threshold = Math.max(floor * 1.6, peak * 0.06);
    for (let i = a; i < b; i++) if (Math.abs(x[i]) >= threshold) return i;
  }
  return Math.max(0, at);
}

function power(x, a, b) {
  let sum = 0;
  for (let i = Math.max(0, a); i < Math.min(b, x.length); i++) sum += x[i] ** 2;
  return sum / (b - a);
}

// Candidates for listening, in seconds from the untrimmed mono clip's start.
// Strength is relative spectral change within this clip, not beat or velocity.
function detect(samples, sampleRate = 22050) {
  if (!(samples instanceof Float32Array)) throw new TypeError('Expected mono Float32Array');
  if (!Number.isFinite(sampleRate) || sampleRate < 1000 || sampleRate > 384000) {
    throw new RangeError('Expected sample rate in Hz (1000–384000)');
  }
  if (!samples.length) return [];
  const n = 2 ** Math.round(Math.log2(sampleRate * 0.08));
  const hop = Math.round(sampleRate * 0.005);
  // Compare against 15–115 ms of history to suppress beating in held chords.
  const lags = [3, 7, 11, 15, 19, 23];
  const pad = Math.ceil(n / (2 * hop));
  const frames = Math.ceil(samples.length / hop) + 2 * pad;
  const fft = spectrum(n);
  const ring = Array.from({ length: lags.at(-1) + 1 }, () => new Float64Array(n / 2 + 1));
  // Gentle low-frequency roll-off for rumble, retaining low notes.
  const weights = Float64Array.from({ length: n / 2 }, (_, k) => k / (k + 120 * n / sampleRate));
  const flux = new Float64Array(frames), level = new Float64Array(frames);
  let strongest = 0, initialTonal = false;
  for (let i = 0; i < frames; i++) {
    const cur = ring[i % ring.length];
    const [old, b, c, d, e, f] = lags.map(lag => ring[(i + ring.length - lag) % ring.length]);
    fft(samples, (i - pad) * hop, cur);
    if (i === 2 * pad) {
      const total = cur.reduce((v, a) => v + a * a, 0);
      initialTonal = cur.some(a => a * a > 0.04 * total);
    }
    // Positive changes only. Allow neighboring bins to absorb slight vibrato.
    let sum = 0, energy = 0;
    for (let k = 1; k < n / 2; k++) {
      const before = Math.max(old[k], old[k - 1], old[k + 1], b[k], c[k], d[k], e[k], f[k]);
      sum += (weights[k] * Math.max(0, cur[k] - before)) ** 2;
      energy += (weights[k] * cur[k]) ** 2;
    }
    flux[i] = Math.sqrt(sum);
    level[i] = Math.sqrt(energy);
    strongest = Math.max(strongest, flux[i]);
  }
  if (!strongest) return [];

  const peaks = [];
  const radius = Math.round(0.20 * sampleRate / hop);
  for (let i = 1; i < frames - 1; i++) {
    const f = flux[i];
    // Require a local peak above the clip floor, sustained sound and local noise.
    if (f <= flux[i - 1] || f < flux[i + 1]) continue;
    if (f < strongest * 0.035 || f < level[i] * 0.08) continue;
    const window = flux.slice(Math.max(0, i - radius), i + radius + 1).sort();
    if (f < 3.5 * window[window.length >>> 1]) continue;
    const at = Math.round((i - pad - lags[0] / 2) * hop);
    if (at >= samples.length) continue;
    // Zero padding can resemble an attack at either boundary. Keep sharp
    // transients at zero while rejecting steady hiss and abrupt cut-offs.
    if (at < 3 * hop && !initialTonal &&
        power(samples, 0, 6 * hop) <= 1.8 * power(samples, 6 * hop, 18 * hop)) continue;
    const before = power(samples, at - 9 * hop, at - 2 * hop);
    if (power(samples, at + 3 * hop, at + 11 * hop) < 0.55 * before &&
        power(samples, at - 2 * hop, at + 3 * hop) < 2 * before) continue;
    const t = refine(samples, at, sampleRate) / sampleRate;
    const previous = peaks.at(-1);
    if (previous && t - previous.t < 0.25 && f < 0.2 * previous.strength) continue;
    if (previous && t - previous.t < 0.075) {
      if (previous.strength >= f) continue;
      peaks.pop();
    }
    peaks.push({ t, strength: f });
  }
  const max = peaks.reduce((v, p) => Math.max(v, p.strength), 0);
  for (const p of peaks) p.strength /= max;
  return peaks;
}

module.exports = { detect };
