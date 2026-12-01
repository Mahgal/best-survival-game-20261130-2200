// Synthesized sound: short WebAudio tones, no audio files. The context is
// created on the first real input so browsers never block it, and staged
// screenshots simply stay silent.

let context = null;

function ensureContext() {
  if (context) return context;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  return context;
}

function tone(freq, seconds, type, gainValue, slideTo) {
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export function playSfx(name) {
  if (!window.__ashenAudioArmed) return;
  if (name === 'gather') tone(340, 0.09, 'triangle', 0.12, 520);
  else if (name === 'hit') tone(150, 0.12, 'square', 0.1, 90);
  else if (name === 'hurt') tone(110, 0.2, 'sawtooth', 0.12, 70);
  else if (name === 'craft') {
    tone(520, 0.1, 'triangle', 0.12);
    setTimeout(() => tone(780, 0.12, 'triangle', 0.1), 70);
  } else if (name === 'eat') tone(260, 0.14, 'sine', 0.12, 380);
  else if (name === 'build') tone(190, 0.16, 'triangle', 0.14, 130);
  else if (name === 'night') tone(196, 0.5, 'sine', 0.12, 147);
  else if (name === 'dawn') tone(392, 0.4, 'sine', 0.1, 587);
  else if (name === 'kill') tone(660, 0.16, 'triangle', 0.12, 990);
}

export function armAudio() {
  window.__ashenAudioArmed = true;
  ensureContext();
}
