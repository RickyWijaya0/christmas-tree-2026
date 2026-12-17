// Polyphonic Christmas Instrumental Audio Engine
// Supports both custom royalty-free audio (/audio/christmas-music.mp3)
// and a built-in lush Web Audio API Celesta & Warm Strings arrangement
// of public-domain Christmas carols.

interface NoteEvent {
  midi: number;
  startBeat: number;
  durationBeats: number;
  velocity: number;
  voice: 'melody' | 'harmony' | 'bass';
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Gentle 3/4 waltz arrangement of "Silent Night" + "O Tannenbaum" (public domain)
const SCORE_BPM = 78;
const SCORE_TOTAL_BEATS = 60;

const CHRISTMAS_SCORE: NoteEvent[] = [
  // --- Silent Night (opening phrase, C major / G7 / F) ---
  // Bass & warm pads
  { midi: 48, startBeat: 0, durationBeats: 6, velocity: 0.34, voice: 'bass' },
  { midi: 60, startBeat: 0, durationBeats: 3, velocity: 0.22, voice: 'harmony' },
  { midi: 64, startBeat: 1, durationBeats: 3, velocity: 0.2, voice: 'harmony' },
  { midi: 67, startBeat: 2, durationBeats: 3, velocity: 0.2, voice: 'harmony' },
  // Melody: G4. A4 G4 E4. | G4. A4 G4 E4.
  { midi: 67, startBeat: 0, durationBeats: 1.5, velocity: 0.55, voice: 'melody' },
  { midi: 69, startBeat: 1.5, durationBeats: 0.5, velocity: 0.45, voice: 'melody' },
  { midi: 67, startBeat: 2, durationBeats: 1, velocity: 0.48, voice: 'melody' },
  { midi: 64, startBeat: 3, durationBeats: 3, velocity: 0.5, voice: 'melody' },

  { midi: 48, startBeat: 6, durationBeats: 6, velocity: 0.34, voice: 'bass' },
  { midi: 60, startBeat: 6, durationBeats: 3, velocity: 0.22, voice: 'harmony' },
  { midi: 64, startBeat: 7, durationBeats: 3, velocity: 0.2, voice: 'harmony' },
  { midi: 67, startBeat: 6, durationBeats: 1.5, velocity: 0.55, voice: 'melody' },
  { midi: 69, startBeat: 7.5, durationBeats: 0.5, velocity: 0.45, voice: 'melody' },
  { midi: 67, startBeat: 8, durationBeats: 1, velocity: 0.48, voice: 'melody' },
  { midi: 64, startBeat: 9, durationBeats: 3, velocity: 0.5, voice: 'melody' },

  // D5 D5 B4. | C5 C5 G4.
  { midi: 43, startBeat: 12, durationBeats: 6, velocity: 0.32, voice: 'bass' },
  { midi: 59, startBeat: 12, durationBeats: 3, velocity: 0.22, voice: 'harmony' },
  { midi: 62, startBeat: 13, durationBeats: 3, velocity: 0.2, voice: 'harmony' },
  { midi: 74, startBeat: 12, durationBeats: 2, velocity: 0.56, voice: 'melody' },
  { midi: 74, startBeat: 14, durationBeats: 1, velocity: 0.48, voice: 'melody' },
  { midi: 71, startBeat: 15, durationBeats: 3, velocity: 0.52, voice: 'melody' },

  { midi: 48, startBeat: 18, durationBeats: 6, velocity: 0.34, voice: 'bass' },
  { midi: 60, startBeat: 18, durationBeats: 3, velocity: 0.22, voice: 'harmony' },
  { midi: 64, startBeat: 19, durationBeats: 3, velocity: 0.2, voice: 'harmony' },
  { midi: 72, startBeat: 18, durationBeats: 2, velocity: 0.55, voice: 'melody' },
  { midi: 72, startBeat: 20, durationBeats: 1, velocity: 0.48, voice: 'melody' },
  { midi: 67, startBeat: 21, durationBeats: 3, velocity: 0.5, voice: 'melody' },

  // A4 A4 C5. B4 A4 | G4. A4 G4 E4.
  { midi: 41, startBeat: 24, durationBeats: 6, velocity: 0.34, voice: 'bass' },
  { midi: 57, startBeat: 24, durationBeats: 3, velocity: 0.22, voice: 'harmony' },
  { midi: 60, startBeat: 25, durationBeats: 3, velocity: 0.2, voice: 'harmony' },
  { midi: 69, startBeat: 24, durationBeats: 2, velocity: 0.54, voice: 'melody' },
  { midi: 69, startBeat: 26, durationBeats: 1, velocity: 0.48, voice: 'melody' },
  { midi: 72, startBeat: 27, durationBeats: 1.5, velocity: 0.56, voice: 'melody' },
  { midi: 71, startBeat: 28.5, durationBeats: 0.5, velocity: 0.46, voice: 'melody' },
  { midi: 69, startBeat: 29, durationBeats: 1, velocity: 0.48, voice: 'melody' },

  { midi: 48, startBeat: 30, durationBeats: 6, velocity: 0.34, voice: 'bass' },
  { midi: 64, startBeat: 30, durationBeats: 3, velocity: 0.22, voice: 'harmony' },
  { midi: 67, startBeat: 31, durationBeats: 3, velocity: 0.2, voice: 'harmony' },
  { midi: 67, startBeat: 30, durationBeats: 1.5, velocity: 0.54, voice: 'melody' },
  { midi: 69, startBeat: 31.5, durationBeats: 0.5, velocity: 0.45, voice: 'melody' },
  { midi: 67, startBeat: 32, durationBeats: 1, velocity: 0.48, voice: 'melody' },
  { midi: 64, startBeat: 33, durationBeats: 3, velocity: 0.5, voice: 'melody' },

  // --- O Christmas Tree (O Tannenbaum) closing bridge ---
  // G4 | C5 C5 C5 | D5 | E5 E5 E5 | E5 D5 E5 | F5 B4 D5 | C5.
  { midi: 43, startBeat: 36, durationBeats: 3, velocity: 0.3, voice: 'bass' },
  { midi: 67, startBeat: 38, durationBeats: 1, velocity: 0.5, voice: 'melody' },

  { midi: 48, startBeat: 39, durationBeats: 6, velocity: 0.34, voice: 'bass' },
  { midi: 64, startBeat: 39, durationBeats: 3, velocity: 0.2, voice: 'harmony' },
  { midi: 67, startBeat: 40, durationBeats: 3, velocity: 0.2, voice: 'harmony' },
  { midi: 72, startBeat: 39, durationBeats: 1.5, velocity: 0.55, voice: 'melody' },
  { midi: 72, startBeat: 40.5, durationBeats: 0.5, velocity: 0.48, voice: 'melody' },
  { midi: 72, startBeat: 41, durationBeats: 1.5, velocity: 0.54, voice: 'melody' },
  { midi: 74, startBeat: 42.5, durationBeats: 1, velocity: 0.52, voice: 'melody' },

  { midi: 45, startBeat: 43.5, durationBeats: 5, velocity: 0.32, voice: 'bass' },
  { midi: 60, startBeat: 44, durationBeats: 3, velocity: 0.2, voice: 'harmony' },
  { midi: 76, startBeat: 43.5, durationBeats: 1.5, velocity: 0.58, voice: 'melody' },
  { midi: 76, startBeat: 45, durationBeats: 0.5, velocity: 0.5, voice: 'melody' },
  { midi: 76, startBeat: 45.5, durationBeats: 2, velocity: 0.56, voice: 'melody' },

  { midi: 43, startBeat: 48, durationBeats: 6, velocity: 0.33, voice: 'bass' },
  { midi: 59, startBeat: 48, durationBeats: 3, velocity: 0.2, voice: 'harmony' },
  { midi: 62, startBeat: 49, durationBeats: 3, velocity: 0.2, voice: 'harmony' },
  { midi: 76, startBeat: 48, durationBeats: 1, velocity: 0.52, voice: 'melody' },
  { midi: 74, startBeat: 49, durationBeats: 1, velocity: 0.5, voice: 'melody' },
  { midi: 76, startBeat: 50, durationBeats: 1, velocity: 0.52, voice: 'melody' },
  { midi: 77, startBeat: 51, durationBeats: 1.5, velocity: 0.56, voice: 'melody' },
  { midi: 71, startBeat: 52.5, durationBeats: 1, velocity: 0.5, voice: 'melody' },
  { midi: 74, startBeat: 53.5, durationBeats: 1, velocity: 0.52, voice: 'melody' },

  { midi: 48, startBeat: 54.5, durationBeats: 5.5, velocity: 0.35, voice: 'bass' },
  { midi: 60, startBeat: 55, durationBeats: 4, velocity: 0.22, voice: 'harmony' },
  { midi: 64, startBeat: 56, durationBeats: 4, velocity: 0.22, voice: 'harmony' },
  { midi: 67, startBeat: 57, durationBeats: 3, velocity: 0.22, voice: 'harmony' },
  { midi: 72, startBeat: 54.5, durationBeats: 4.5, velocity: 0.58, voice: 'melody' },
];

class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private schedulerId: number | null = null;
  private isPlaying = false;
  private isStarting = false;
  private volume = 0.55;
  private loopStartTime = 0;
  private nextNoteIndex = 0;
  private loopCount = 0;

  // Optional custom MP3 support if user drops /public/audio/christmas-music.mp3
  private customAudio: HTMLAudioElement | null = null;
  private useCustomAudio = false;
  private customAudioChecked = false;

  private async checkCustomAudio(): Promise<boolean> {
    if (this.customAudioChecked) return this.useCustomAudio;
    this.customAudioChecked = true;
    try {
      const res = await fetch('/audio/manifest.json');
      if (res.ok) {
        const data = (await res.json()) as { customFile?: string | null };
        if (data.customFile) {
          const audio = new Audio(data.customFile);
          audio.loop = true;
          audio.volume = this.volume;
          audio.preload = 'auto';
          this.customAudio = audio;
          this.useCustomAudio = true;
          return true;
        }
      }
    } catch {
      // Fallback cleanly to built-in Web Audio Christmas synth
    }
    this.useCustomAudio = false;
    return false;
  }

  private createImpulseResponse(ctx: AudioContext, duration = 2.6, decay = 2.4): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const n = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - n, decay);
      }
    }
    return impulse;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      const dryGain = this.ctx.createGain();
      dryGain.gain.value = 0.68;

      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.42;

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createImpulseResponse(this.ctx);

      dryGain.connect(this.masterGain);
      this.reverbNode.connect(wetGain);
      wetGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Attach dry/wet references on masterGain via internal routing
      (this.masterGain as GainNode & { _dry?: GainNode; _reverb?: ConvolverNode })._dry = dryGain;
      (this.masterGain as GainNode & { _dry?: GainNode; _reverb?: ConvolverNode })._reverb = this.reverbNode;
    }
    return this.ctx;
  }

  private scheduleNote(event: NoteEvent, time: number) {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const refs = this.masterGain as GainNode & { _dry?: GainNode; _reverb?: ConvolverNode };
    const dry = refs._dry!;
    const reverb = refs._reverb!;

    const freq = midiToFreq(event.midi);
    const beatSec = 60 / SCORE_BPM;
    const dur = event.durationBeats * beatSec;

    if (event.voice === 'melody') {
      // Crystalline Celesta / Music-box tone (fundamental + gentle bell harmonic)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, time);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, time);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.16, time);
      overtoneGain.gain.exponentialRampToValueAtTime(0.01, time + Math.min(dur, 0.7));

      const amp = event.velocity * 0.28;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(amp * 0.35, time + dur * 0.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.45);

      osc1.connect(gain);
      osc2.connect(overtoneGain);
      overtoneGain.connect(gain);

      gain.connect(dry);
      gain.connect(reverb);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.5);
      osc2.stop(time + dur + 0.5);
    } else if (event.voice === 'harmony') {
      // Soft harp / chime arpeggio
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, time);

      const amp = event.velocity * 0.16;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.4);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dry);
      gain.connect(reverb);

      osc.start(time);
      osc.stop(time + dur + 0.45);
    } else {
      // Warm sustained string bass pad
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, time);

      const amp = event.velocity * 0.18;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + 0.35);
      gain.gain.setValueAtTime(amp * 0.85, time + Math.max(0.4, dur - 0.5));
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.3);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dry);
      gain.connect(reverb);

      osc.start(time);
      osc.stop(time + dur + 0.35);
    }
  }

  private runScheduler = () => {
    if (!this.isPlaying || !this.ctx) return;
    const lookaheadSec = 0.25;
    const beatSec = 60 / SCORE_BPM;
    const loopDurSec = SCORE_TOTAL_BEATS * beatSec;
    const now = this.ctx.currentTime;

    while (true) {
      const event = CHRISTMAS_SCORE[this.nextNoteIndex];
      const noteTime = this.loopStartTime + this.loopCount * loopDurSec + event.startBeat * beatSec;
      if (noteTime > now + lookaheadSec) break;

      if (noteTime >= now - 0.05) {
        this.scheduleNote(event, Math.max(now, noteTime));
      }

      this.nextNoteIndex++;
      if (this.nextNoteIndex >= CHRISTMAS_SCORE.length) {
        this.nextNoteIndex = 0;
        this.loopCount++;
      }
    }
  };

  public async play(fromGesture = false): Promise<boolean> {
    if (this.isPlaying) return true;
    if (this.isStarting) return false;
    this.isStarting = true;

    try {
      // Synchronously prepare/resume AudioContext first so mobile Safari/Chrome
      // keeps the user-gesture activation window intact.
      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        if (!fromGesture) {
          return false;
        }
        try {
          await ctx.resume();
        } catch {
          return false;
        }
      }

      if (ctx.state !== 'running') {
        return false;
      }

      const hasCustom = await this.checkCustomAudio();
      if (hasCustom && this.customAudio) {
        try {
          this.customAudio.volume = this.volume;
          await this.customAudio.play();
          this.isPlaying = true;
          return true;
        } catch {
          return false;
        }
      }

      if (this.masterGain) {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(0.001, now);
        this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.6);
      }

      this.isPlaying = true;
      this.loopStartTime = ctx.currentTime + 0.08;
      this.nextNoteIndex = 0;
      this.loopCount = 0;

      if (this.schedulerId !== null) window.clearInterval(this.schedulerId);
      this.runScheduler();
      this.schedulerId = window.setInterval(this.runScheduler, 80);
      return true;
    } finally {
      this.isStarting = false;
    }
  }

  public pause(): void {
    this.isPlaying = false;
    if (this.customAudio) {
      this.customAudio.pause();
    }
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
    }
  }

  public setVolume(val: number): void {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.customAudio) {
      this.customAudio.volume = this.volume;
    }
    if (this.ctx && this.masterGain && this.isPlaying) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public dispose(): void {
    this.pause();
    if (this.customAudio) {
      this.customAudio.src = '';
      this.customAudio = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const christmasAudio = new ChristmasAudioEngine();
