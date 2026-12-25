/**
 * 零依赖 Web Audio API 声乐练声伴奏引擎
 * 提供清澈柔和的声学钢琴练声音色、纯音基准校音（定音笛）与呼吸节拍提示音
 */

let audioCtx = null;

export function getAudioContext() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SOLFEGE_CN = ['1 (Do)', '#1', '2 (Re)', '#2', '3 (Mi)', '4 (Fa)', '#4', '5 (Sol)', '#5', '6 (La)', '#6', '7 (Si)'];

export function midiToName(midi) {
  const octave = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[midi % 12]}${octave}`;
}

export function midiToSolfege(midi) {
  return SOLFEGE_CN[midi % 12];
}

/**
 * 合成温润的练声钢琴单音（用于练声曲、音域定音与音阶跟唱）
 */
export function playVocalPianoNote(midi, { duration = 0.9, volume = 0.28, delay = 0 } = {}) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const freq = midiToFreq(midi);

  const master = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(freq * 5.2, 5200), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.9, 520), now + duration);

  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(volume, now + 0.014);
  master.gain.exponentialRampToValueAtTime(volume * 0.42, now + Math.min(0.26, duration * 0.45));
  master.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.14);

  filter.connect(master);
  master.connect(ctx.destination);

  const partials = [
    { mult: 1, type: 'triangle', gain: 0.65 },
    { mult: 2, type: 'sine', gain: 0.24 },
    { mult: 3, type: 'sine', gain: 0.09 },
    { mult: 4, type: 'sine', gain: 0.04 }
  ];

  partials.forEach((p) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = p.type;
    osc.frequency.setValueAtTime(freq * p.mult, now);
    g.gain.setValueAtTime(p.gain, now);
    osc.connect(g);
    g.connect(filter);
    osc.start(now);
    osc.stop(now + duration + 0.18);
  });
}

/**
 * 播放和弦（用于练声曲移调前给歌手建立调性基准）
 */
export function playVocalChord(midiList, { duration = 0.85, volume = 0.18, delay = 0 } = {}) {
  const perNote = volume / Math.sqrt(Math.max(1, midiList.length));
  midiList.forEach((m, i) => {
    playVocalPianoNote(m, { duration, volume: perNote, delay: delay + i * 0.015 });
  });
}

/**
 * 呼吸节拍器柔和木鱼 / 提示音（吸气高音、屏气中音、吐气低音）
 */
export function playBreathCue(type = 'tick') {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  const freqMap = {
    inhale: 660,
    hold: 523.25,
    exhale: 440,
    pulse: 780,
    tick: 580
  };
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freqMap[type] || 580, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(type === 'tick' ? 0.08 : 0.16, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + (type === 'tick' ? 0.07 : 0.18));

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}
