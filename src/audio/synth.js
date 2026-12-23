// Building blocks for sounds made from nothing but tones and noise.

const RATE = 44_100;
const SILENT = 0.0001; // exponential fades cannot reach zero

// Runs `draw` once, faster than real time, and keeps the result. `level` is how
// loud the loudest moment becomes, so no sound can ever be too loud or distorted.
export async function renderSound({ seconds, level, draw }) {
  const context = new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE);
  draw(context, context.destination);
  const buffer = await context.startRendering();
  const samples = buffer.getChannelData(0);
  let peak = SILENT;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  for (let i = 0; i < samples.length; i += 1) samples[i] *= level / peak;
  return buffer;
}

// Swells over `attack`, stays for `hold`, then dies away.
function fade(context, out, { at, length, attack, hold = 0, gain }) {
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(SILENT, at);
  envelope.gain.linearRampToValueAtTime(gain, at + attack);
  envelope.gain.setValueAtTime(gain, at + attack + hold);
  envelope.gain.exponentialRampToValueAtTime(SILENT, at + length);
  envelope.connect(out);
  return envelope;
}

// A note that can slide in pitch. Set `cutoff` to soften a harsh wave.
export function tone(context, out, { type = 'sine', from, to = from, at = 0, length, attack = 0.004, hold, gain = 1, cutoff }) {
  const source = context.createOscillator();
  source.type = type;
  source.frequency.setValueAtTime(from, at);
  source.frequency.exponentialRampToValueAtTime(to, at + length);
  let last = fade(context, out, { at, length, attack, hold, gain });
  if (cutoff) {
    const filter = context.createBiquadFilter();
    filter.frequency.setValueAtTime(cutoff, at);
    filter.frequency.exponentialRampToValueAtTime(cutoff / 4, at + length);
    filter.connect(last);
    last = filter;
  }
  source.connect(last);
  source.start(at);
  source.stop(at + length);
}

// A burst of hiss, shaped by a filter that can also slide.
export function noise(context, out, { filter = 'lowpass', from, to = from, q = 0.7, at = 0, length, attack = 0.003, gain = 1 }) {
  const source = context.createBufferSource();
  const buffer = context.createBuffer(1, Math.ceil(length * RATE), RATE);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
  source.buffer = buffer;

  const shape = context.createBiquadFilter();
  shape.type = filter;
  shape.Q.value = q;
  shape.frequency.setValueAtTime(from, at);
  shape.frequency.exponentialRampToValueAtTime(to, at + length);
  source.connect(shape).connect(fade(context, out, { at, length, attack, gain }));
  source.start(at);
}

// Breaking glass: many short, high, unrelated notes over a hiss.
export function glass(context, out, { at = 0, pieces, spread, gain = 1 }) {
  noise(context, out, { filter: 'highpass', from: 3200, length: spread, at, gain: gain * 0.5 });
  for (let i = 0; i < pieces; i += 1) {
    tone(context, out, {
      from: 1900 + Math.random() * 4600,
      at: at + Math.random() ** 2 * spread,
      length: 0.05 + Math.random() * 0.22,
      gain: gain * (0.15 + Math.random() * 0.25),
    });
  }
}
