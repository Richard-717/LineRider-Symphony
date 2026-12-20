'use strict';

// SMF 0/1, PPQ. Seconds start at tick 0, including rests. Note ends are key
// releases. A meter change does not identify a pickup or the first full bar.
function readMidi(buffer) {
  if (!(buffer instanceof Uint8Array)) throw new TypeError('MIDI input must be a Buffer or Uint8Array');
  const bytes = Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  let pos = 0, limit = bytes.length, track = -1;
  function fail(message) {
    throw new Error(`MIDI${track < 0 ? '' : ' track ' + track}, byte ${pos}: ${message}`);
  }
  function take(size) {
    if (size > limit - pos) fail('truncated chunk or event');
    pos += size;
    return bytes.subarray(pos - size, pos);
  }
  function byte() {
    if (pos >= limit) fail('truncated event');
    return bytes[pos++];
  }
  function data() {
    const x = byte();
    if (x > 127) fail('expected a 7-bit data byte');
    return x;
  }
  function vlq() {
    let value = 0;
    for (let i = 0; i < 4; i++) {
      const b = byte();
      value = value * 128 + (b & 127);
      if (b < 128) return value;
    }
    fail('variable-length quantity exceeds four bytes');
  }

  if (take(4).toString('latin1') !== 'MThd') fail('expected an MThd header (Standard MIDI File)');
  const header = take(take(4).readUInt32BE());
  if (header.length < 6) fail('short MThd header');
  const format = header.readUInt16BE(0), trackCount = header.readUInt16BE(2), ppq = header.readUInt16BE(4);
  if (format > 1) fail(`unsupported SMF format ${format}, expected 0 or 1`);
  if (!trackCount || (!format && trackCount !== 1)) fail('invalid track count');
  if (ppq & 0x8000) fail('SMPTE division is unsupported, export with PPQ timing');
  if (!ppq) fail('PPQ must be positive');

  const notes = [], tempoMap = new Map(), meterMap = new Map(), warnings = new Set();
  let endTick = 0;
  function readTrack() {
    const held = new Map();
    let tick = 0, running = 0, orphans = 0, dangling = 0;
    while (pos < limit) {
      tick += vlq();
      if (!Number.isSafeInteger(tick)) fail('tick count exceeds integer precision');
      if (bytes[pos] >= 128) running = byte();
      if (!running) fail('no running status for data byte');
      const status = running;
      if (status >= 0xf0) running = 0;
      if (status === 0xff) {
        const kind = data(), payload = take(vlq());
        if (kind === 0x2f) {
          if (payload.length || pos !== limit) fail('invalid or misplaced end-of-track');
          for (const queue of held.values()) {
            for (const note of queue) {
              note.endTick = tick;
              note.inferredEnd = true;
              dangling++;
            }
          }
          if (dangling) warnings.add(`Track ${track}: ${dangling} unfinished note(s) closed at track end.`);
          if (orphans) warnings.add(`Track ${track}: ignored ${orphans} unmatched note-off(s).`);
          return tick;
        }
        if (kind === 0x51) {
          if (payload.length !== 3) fail('expected a three-byte tempo');
          const us = payload.readUIntBE(0, 3);
          if (!us) fail('tempo cannot be zero');
          if (tempoMap.has(tick) && tempoMap.get(tick) !== us)
            warnings.add(`Conflicting tempos at tick ${tick}, using the last event in track order.`);
          tempoMap.set(tick, us);
        }
        if (kind === 0x58) {
          if (payload.length !== 4 || !payload[0]) fail('invalid time signature');
          const n = payload[0], d = 2 ** payload[1], prev = meterMap.get(tick);
          if (prev && (prev.n !== n || prev.d !== d))
            warnings.add(`Conflicting meters at tick ${tick}, using the last event in track order.`);
          meterMap.set(tick, { n, d });
        }
        continue;
      }
      if (status === 0xf0 || status === 0xf7) {
        take(vlq());
        continue;
      }
      if (status >= 0xf0) fail(`unsupported system event 0x${status.toString(16)}`);
      const type = status >> 4, channel = status & 15, pitch = data();
      if (type === 12 || type === 13) continue; // program change, channel pressure
      const velocity = data();
      if (type === 11 && pitch === 64 && velocity >= 64) warnings.add('Sustain pedal ignored, durations use key releases.');
      if (type === 14 && (pitch || velocity !== 64)) warnings.add('Pitch bends ignored, pitches use MIDI note numbers.');
      if (type !== 8 && type !== 9) continue;
      // Repeated strikes of the same key share a FIFO within one track/channel.
      const key = channel * 128 + pitch, queue = held.get(key);
      if (type === 9 && velocity) {
        const note = { tick, pitch, velocity, channel, track };
        notes.push(note);
        if (queue) queue.push(note);
        else held.set(key, [note]);
      } else if (queue) {
        queue.shift().endTick = tick;
        if (!queue.length) held.delete(key);
      } else orphans++;
    }
    fail('missing end-of-track event');
  }

  for (track = 0; track < trackCount;) {
    const kind = take(4).toString('latin1'), size = take(4).readUInt32BE();
    if (size > bytes.length - pos) fail('truncated track chunk');
    if (kind !== 'MTrk') { take(size); continue; } // unknown extension chunk
    limit = pos + size;
    endTick = Math.max(endTick, readTrack());
    limit = bytes.length;
    track++;
  }
  if (pos !== bytes.length) fail('unexpected data after declared tracks');

  // Resolve all tempo changes before converting either end of a note. Each
  // segment stores elapsed seconds at its start, so crossing a change is exact.
  const byTick = (a, b) => a.tick - b.tick;
  const tempos = Array.from(tempoMap, ([tick, usPerQuarter]) => ({ tick, usPerQuarter })).sort(byTick);
  if (!tempoMap.has(0)) tempos.unshift({ tick: 0, usPerQuarter: 500000, implicit: true });
  const within = (p, tick) => p.t + (tick - p.tick) * p.usPerQuarter / (ppq * 1e6);
  for (let i = 0; i < tempos.length; i++) {
    const p = tempos[i];
    p.t = i ? within(tempos[i - 1], p.tick) : 0;
    p.bpm = 6e7 / p.usPerQuarter;
  }
  function seconds(tick) {
    let lo = 0, hi = tempos.length;
    while (lo + 1 < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (tempos[mid].tick <= tick) lo = mid;
      else hi = mid;
    }
    return within(tempos[lo], tick);
  }
  const meters = Array.from(meterMap, ([tick, m]) => ({ tick, t: seconds(tick), ...m })).sort(byTick);
  if (!meterMap.has(0)) meters.unshift({ tick: 0, t: 0, n: 4, d: 4, implicit: true });
  for (const note of notes) {
    note.t = seconds(note.tick);
    note.end = seconds(note.endTick);
  }
  notes.sort(byTick);
  return { format, trackCount, ppq, duration: seconds(endTick), endTick, notes, tempos, meters, warnings: [...warnings] };
}

// A soft, velocity-sensitive guide tone for sync checks. All channels use one
// timbre. This does not render original samples, controllers or GM drum kits.
function synthesize(notes, duration) {
  const rate = 48000, count = Math.round(rate * duration);
  if (!Number.isFinite(duration) || count < 1 || 36 + count * 2 > 0xffffffff)
    throw new RangeError('Duration in seconds must fit at least one sample and a PCM16 RIFF file');
  const mix = new Float32Array(count);
  for (const { t, end, pitch, velocity } of notes) {
    if (!Number.isFinite(t) || !Number.isFinite(end) || end < t ||
        !Number.isInteger(pitch) || pitch < 0 || pitch > 127 ||
        !Number.isInteger(velocity) || velocity < 1 || velocity > 127)
      throw new RangeError('Expected finite t <= end, MIDI pitch 0..127 and velocity 1..127');
    if (t >= duration || end <= 0 || t === end) continue;
    const start = Math.round(t * rate), off = Math.round(end * rate);
    const first = Math.max(0, start), last = Math.min(count, off + 0.32 * rate);
    const age = (first - start) / rate, attack = rate * (0.007 - 0.004 * velocity / 127);
    const hz = 440 * 2 ** ((pitch - 69) / 12), v = velocity / 127;
    const gain = 0.36 * v ** 1.35, decay = 1.65 * (440 / hz) ** 0.32;
    // Higher partials brighten on stronger strokes, then fade before the root.
    const partials = [[1, 0.8, 1], [1.0012, 0.2, 0.9], [2.001, 0.12 + 0.2 * v, 0.54],
      [3.004, 0.05 + 0.15 * v, 0.27], [4.012, 0.08 * v, 0.15], [5.02, 0.055 * v, 0.11]];
    for (const [ratio, amplitude, life] of partials) {
      if (hz * ratio >= rate / 2) break;
      const step = 2 * Math.PI * hz * ratio / rate;
      const phase = age * step * rate, factor = 2 * Math.cos(step);
      let previous = Math.sin(phase - step), current = Math.sin(phase);
      let level = gain * amplitude * Math.exp(-age / (decay * life));
      const fade = Math.exp(-1 / (rate * decay * life)), release = fade * Math.exp(-1 / (rate * 0.046));
      for (let i = first; i < last; i++) {
        const rise = Math.min(1, (i - start) / attack);
        mix[i] += current * level * rise * (2 - rise);
        const next = factor * current - previous;
        previous = current;
        current = next;
        level *= i < off ? fade : release;
      }
    }
  }
  const wav = Buffer.alloc(44 + 2 * count);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(count * 2, 40);
  for (let i = 0; i < count; i++) {
    // Prevent clicks at hard cuts without moving the attack or padding the clip.
    const edge = Math.min(1, i / (rate * 0.003), (count - 1 - i) / (rate * 0.012));
    wav.writeInt16LE(Math.round(31200 * edge * Math.tanh(mix[i])), 44 + 2 * i);
  }
  return wav;
}

module.exports = { readMidi, synthesize };
