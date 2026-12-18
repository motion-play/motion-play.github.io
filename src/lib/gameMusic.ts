import type { GameMode } from '../types/motionplay';

export const titles = {
  basic: 'Basic',
  auto: 'Automatic · Seasonal',
  bells: 'Jingle Bells',
  halls: 'Deck the Halls',
  wish: 'We Wish You a Merry Christmas',
  joy: 'Ode to Joy',
  star: 'Twinkle, Twinkle, Little Star',
  elise: 'Für Elise',
  danube: 'The Blue Danube',
};
export type Tune = keyof typeof titles;
type Song = Exclude<Tune, 'auto'>;
export function parseTune(value: unknown): Tune {
  return typeof value === 'string' && Object.hasOwn(titles, value) ? (value as Tune) : 'basic';
}
const normal = { catch: 'star', dodge: 'joy', reach: 'elise', flow: 'danube' } as const;
const festive = { catch: 'bells', dodge: 'halls', reach: 'wish', flow: 'bells' } as const;
export function songFor(mode: GameMode, tune: Tune, date?: Date): Song {
  return tune === 'auto' ? ((date ?? new Date()).getMonth() === 11 ? festive : normal)[mode] : tune;
}

// Short arrangements. Negative MIDI pitches mark a longer phrase ending.
export const songs: Record<Exclude<Song, 'basic'>, number[]> = {
  bells: [
    64, 64, -64, 64, 64, -64, 64, 67, 60, 62, -64, 65, 65, 65, 65, 65, 64, 64, 64, 64, 62, 62, 64, -62, -67,
    64, 64, -64, 64, 64, -64, 64, 67, 60, 62, -64, 65, 65, 65, 65, 65, 64, 64, 64, 67, 67, 65, 62, -60,
  ],
  halls: [
    67, 65, 64, 62, 60, 62, 64, 60, 62, 64, 65, 62, 64, 62, 60, 59, -60, 62, 64, 65, 62, 64, 65, 67, 62, 64,
    66, 67, 69, 71, -72, 71, 69, -67,
  ],
  wish: [
    60, 65, 65, 67, 65, 64, 62, 62, 62, 67, 67, 69, 67, 65, 64, 60, 60, 69, 69, 70, 69, 67, 65, 62, 60, 60,
    62, 67, 64, -65,
  ],
  joy: [
    64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, -62, 64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62,
    64, 62, 60, -60,
  ],
  star: [
    60, 60, 67, 67, 69, 69, -67, 65, 65, 64, 64, 62, 62, -60, 67, 67, 65, 65, 64, 64, -62, 67, 67, 65, 65, 64,
    64, -62, 60, 60, 67, 67, 69, 69, -67, 65, 65, 64, 64, 62, 62, -60,
  ],
  elise: [
    76, 75, 76, 75, 76, 71, 74, 72, -69, 60, 64, 69, -71, 64, 68, 71, -72, 64, 76, 75, 76, 75, 76, 71, 74, 72,
    -69, 60, 64, 69, -71, 64, 72, 71, -69,
  ],
  danube: [
    60, 64, 67, -67, 79, -79, 76, -76, 60, 60, 64, 67, -67, 79, -79, 77, -77, 62, 62, 65, 69, -69, 81, -81,
    77, -77, 62, 62, 65, 69, -69, 81, -81, 76, -76, 60,
  ],
};
export function dodgeBeat(tune: Tune, index: number, gentle: boolean) {
  const song = songFor('dodge', tune);
  if (song === 'basic') return null;
  const bpm = { bells: 136, halls: 132, wish: 126, joy: 120, star: 108, elise: 148, danube: 138 };
  const notes = songs[song];
  const note = notes[index % notes.length];
  const beat = 60 / bpm[song] / (gentle ? 0.74 : 1);
  return { note, interval: beat * (note < 0 ? 2 : 1), travel: beat * 4 };
}

export const root = 69;
export const rate = 44100;
export const ratio = (pitch: number) => 2 ** ((pitch - root) / 12);

type Instrument = 'Soft piano' | 'Marimba' | 'Music box' | 'Chimes';
const P = 'Soft piano', M = 'Marimba', B = 'Music box', C = 'Chimes';
// Columns follow the game order below. Resolve seasonal music before choosing a voice.
const arrangements: Record<Song, [Instrument, Instrument, Instrument, Instrument]> = {
  basic:  [M, P, B, C],
  joy:    [M, M, P, C],
  star:   [B, M, B, P],
  elise:  [B, P, P, P],
  danube: [M, P, B, C],
  bells:  [B, M, C, B],
  halls:  [M, M, B, C],
  wish:   [B, P, C, P],
};
const column = { catch: 0, dodge: 1, reach: 2, flow: 3 } as const;
export function instrumentFor(mode: GameMode, tune: Tune, date?: Date) {
  return arrangements[songFor(mode, tune, date)][column[mode]];
}

// Frequency multiplier, amplitude and decay per partial, from the instrument demo.
const patches: Record<Instrument, { hz: number; attack: number; gain: number; parts: number[][] }> = {
  [P]: { hz: 440, attack: .003, gain: .8,
    parts: [1,.48,.23,.11,.09,.04,.026,.018].map((a,i) => {
      const k = i + 1;
      return [k * (1 + .00009*k*k), a, 1.55 + .62*k];
    }) },
  [M]: { hz: 220, attack: .0018, gain: 1,
    parts: [[1,1,4],[3.99,.32,13],[9.91,.07,29],[2,.075,8]] },
  [B]: { hz: 880, attack: .002, gain: .64,
    parts: [[1,1,2.6],[2,.15,4],[5.38,.14,14],[8.94,.04,20]] },
  [C]: { hz: 220, attack: .009, gain: .84,
    parts: [[1,.83,1.5],[2.004,.46,2],[2.997,.23,3],[4.18,.09,4],[5.45,.05,6],[.5,.27,2]] },
};
const samples = new Map<Instrument, Float32Array>();
function renderSample(name: Instrument) {
  const cached = samples.get(name);
  if (cached) return cached;
  const { hz, attack, gain, parts } = patches[name];
  const data = new Float32Array(rate * 3);
  for (const [multiple, amplitude, decay] of parts) {
    const step = 2 * Math.PI * hz * multiple / rate;
    const fade = Math.exp(-decay / rate);
    let level = amplitude;
    for (let i = 0; i < data.length && level > .00001; i++, level *= fade) {
      const w = step * i;
      data[i] += level * (.62 * Math.sin(w) + .38 * Math.sin(w * 1.0014));
    }
  }
  for (let i = 0; i < data.length; i++) {
    data[i] *= .21 * gain * (1 - Math.exp(-i / (rate * attack))) * Math.min(1,(data.length-i)/1500);
  }
  samples.set(name, data);
  return data;
}
export function instrument(mode: GameMode, tune: Tune = 'basic') {
  return renderSample(instrumentFor(mode, tune)).slice();
}

export type Voice = { pitch: number; delay: number; volume: number; length: number };
export class Melody {
  index = 0;
  streak = 0;
  private last = -Infinity;
  private scheduled = -Infinity;
  private song?: Song;
  miss() {
    this.streak = 0;
  }
  hit(song: Song, now: number, best = false): Voice[] {
    if (song !== this.song) {
      this.index = 0;
      this.streak = 0;
      this.song = song;
    }
    if (song === 'basic') return [{ pitch: 72, delay: 0, length: 0.13, volume: 0.55 }];
    if (now - this.last > 5) this.streak = 0;
    this.last = now;
    this.streak++;
    const notes = songs[song];
    const note = notes[this.index];
    this.index = (this.index + 1) % notes.length;
    const pitch = Math.abs(note);
    // Separate simultaneous hits without building up a backlog of late sounds.
    this.scheduled = Math.min(now + 0.14, Math.max(now, this.scheduled + 0.07));
    const delay = this.scheduled - now;
    const length = note < 0 ? 1.1 : 0.68;
    const voices = [{ pitch, delay, length, volume: 0.75 }];
    if (this.streak >= 3)
      voices.push({ pitch: pitch - 12, delay: delay + 0.012, length: 0.62, volume: 0.21 });
    if (this.streak >= 5) voices.push({ pitch: pitch - 5, delay: delay + 0.025, length: 0.45, volume: 0.14 });
    if (best)
      for (const [i, offset] of [7, 12].entries())
        voices.push({ pitch: pitch + offset, delay: delay + 0.08 * (i + 1), length: 0.48, volume: 0.19 });
    return voices;
  }
}

export class GameMusic {
  private buffers = new Map<Instrument, AudioBuffer>();
  private sources = new Set<AudioBufferSourceNode>();
  private melody = new Melody();
  private context: AudioContext;
  private output: DynamicsCompressorNode;
  constructor(context: AudioContext) {
    this.context = context;
    this.output = context.createDynamicsCompressor();
    this.output.threshold.value = -12;
    this.output.knee.value = 6;
    this.output.ratio.value = 8;
    this.output.attack.value = 0.003;
    this.output.release.value = 0.15;
    this.output.connect(context.destination);
  }
  prepare(mode: GameMode, tune: Tune = 'basic') {
    const name = instrumentFor(mode, tune);
    if (this.buffers.has(name)) return;
    try {
      const data = renderSample(name);
      const buffer = this.context.createBuffer(2, data.length, rate);
      // Quiet, offset room reflections keep the direct attack centred.
      for (let channel = 0; channel < 2; channel++) {
        const side = buffer.getChannelData(channel);
        side.set(data);
        for (const delay of channel ? [997, 1823, 3023] : [853, 1601, 2719]) {
          for (let i = delay; i < side.length; i++) side[i] += side[i - delay] * (65 / delay);
        }
      }
      this.buffers.set(name, buffer);
    } catch {
      /* Retry on the next action if the audio device was interrupted. */
    }
  }
  silence() {
    for (const source of this.sources) source.stop();
    this.sources.clear();
  }
  reset() {
    this.silence();
    this.melody = new Melody();
  }
  miss() {
    this.melody.miss();
  }
  dodgeNote(tune: Tune, note: number, missed: boolean) {
    this.hit('dodge', tune, false, note, missed);
  }
  hit(mode: GameMode, tune: Tune, best: boolean, rhythmNote?: number, missed = false) {
    const ac = this.context;
    if (ac.state !== 'running') return;
    try {
      const song = songFor(mode, tune);
      this.prepare(mode, song);
      const buffer = this.buffers.get(instrumentFor(mode, song));
      if (!buffer) return;
      const now = ac.currentTime;
      const voices = rhythmNote === undefined
        ? this.melody.hit(song, now, best)
        : [{
            pitch: Math.abs(rhythmNote) - (missed ? 1 : 0),
            delay: 0,
            volume: missed ? 0.4 : 0.7,
            length: missed ? 0.28 : rhythmNote < 0 ? 1.15 : 0.7,
          }];
      for (const v of voices) {
        if (this.sources.size >= 20) {
          const oldest = this.sources.values().next().value;
          if (oldest) {
            oldest.stop();
            this.sources.delete(oldest);
          }
        }
        const src = ac.createBufferSource(),
          gain = ac.createGain();
        src.buffer = buffer;
        src.playbackRate.value = ratio(v.pitch);
        const start = now + v.delay,
          end = start + v.length;
        gain.gain.setValueAtTime(v.volume, start);
        gain.gain.setTargetAtTime(0.0001, start + v.length * 0.55, v.length * 0.08);
        src.connect(gain);
        gain.connect(this.output);
        src.onended = () => {
          this.sources.delete(src);
          src.disconnect();
          gain.disconnect();
        };
        this.sources.add(src);
        src.start(start);
        src.stop(end);
      }
    } catch {
      /* Gameplay remains available if the audio device changes. */
    }
  }
}
