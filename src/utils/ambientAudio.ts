export type AmbientTrackId =
  | 'lofi-chords'
  | 'midnight-jazz'
  | 'piano-chimes'
  | 'kalimba-breeze'
  | 'starlight-harp'
  | 'bamboo-flute'
  | 'cello-drone'
  | 'music-box'
  | 'alpha-pad'
  | 'binaural-alpha'
  | 'soft-rain'
  | 'thunder-rain'
  | 'ocean-waves'
  | 'forest-birds'
  | 'fireplace'
  | 'brown-noise';

export interface AmbientTrackOption {
  id: AmbientTrackId;
  label: string;
}

export const AMBIENT_TRACKS: AmbientTrackOption[] = [
  { id: 'lofi-chords', label: 'Lo-Fi Warm Chords' },
  { id: 'midnight-jazz', label: 'Midnight Jazz Rhodes' },
  { id: 'piano-chimes', label: 'Minimal Piano Notes' },
  { id: 'kalimba-breeze', label: 'Sakura Kalimba' },
  { id: 'starlight-harp', label: 'Starlight Harp' },
  { id: 'bamboo-flute', label: 'Zen Bamboo Flute' },
  { id: 'cello-drone', label: 'Deep Cello Warmth' },
  { id: 'music-box', label: 'Evening Music Box' },
  { id: 'alpha-pad', label: 'Deep Focus Pad' },
  { id: 'binaural-alpha', label: 'Alpha Study 10Hz' },
  { id: 'soft-rain', label: 'Soft Rain Ambience' },
  { id: 'thunder-rain', label: 'Distant Thunder & Rain' },
  { id: 'ocean-waves', label: 'Ocean Waves Swell' },
  { id: 'forest-birds', label: 'Forest Breeze & Birds' },
  { id: 'fireplace', label: 'Warm Fireplace Crackle' },
  { id: 'brown-noise', label: 'Deep Brown Noise' },
];

export class AmbientMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private stopCurrentNodes: (() => void) | null = null;
  private volume = 0.45;
  private playing = false;
  private currentTrack: AmbientTrackId = 'lofi-chords';

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (this.ctx && this.masterGain && this.playing) {
      this.masterGain.gain.setTargetAtTime(
        this.volume * 0.45,
        this.ctx.currentTime,
        0.08,
      );
    }
  }

  public getTrack(): AmbientTrackId {
    return this.currentTrack;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public async start(trackId?: AmbientTrackId): Promise<void> {
    if (trackId) {
      this.currentTrack = trackId;
    }
    const ctx = this.ensureContext();
    if (this.stopCurrentNodes) {
      this.stopCurrentNodes();
      this.stopCurrentNodes = null;
    }

    this.playing = true;
    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(
        this.volume * 0.45,
        ctx.currentTime,
        0.25,
      );
    }

    this.stopCurrentNodes = this.buildTrackGraph(ctx, this.currentTrack);
  }

  public async switchTrack(trackId: AmbientTrackId): Promise<void> {
    this.currentTrack = trackId;
    if (this.playing) {
      await this.start(trackId);
    }
  }

  public stop(): void {
    this.playing = false;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    }
    if (this.stopCurrentNodes) {
      const cleanup = this.stopCurrentNodes;
      this.stopCurrentNodes = null;
      window.setTimeout(() => cleanup(), 250);
    }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      const ctx = this.ctx;
      this.ctx = null;
      this.masterGain = null;
      window.setTimeout(() => {
        void ctx.close().catch(() => undefined);
      }, 300);
    }
  }

  private buildTrackGraph(
    ctx: AudioContext,
    trackId: AmbientTrackId,
  ): () => void {
    const dest = this.masterGain!;
    const cleanups: Array<() => void> = [];

    if (trackId === 'soft-rain') {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = (lastOut * 2.6 + white * 0.08) * 0.5;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(950, ctx.currentTime);

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.setValueAtTime(140, ctx.currentTime);

      const trackGain = ctx.createGain();
      trackGain.gain.setValueAtTime(0.65, ctx.currentTime);

      source.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(trackGain);
      trackGain.connect(dest);
      source.start();

      cleanups.push(() => {
        try {
          source.stop();
          source.disconnect();
          trackGain.disconnect();
        } catch {
          // Ignore already stopped source
        }
      });
    } else if (trackId === 'thunder-rain') {
      const bufferSize = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = (lastOut * 2.5 + white * 0.09) * 0.48;
      }

      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = buffer;
      rainSrc.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.setValueAtTime(860, ctx.currentTime);

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.55, ctx.currentTime);

      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(dest);
      rainSrc.start();

      const triggerThunder = () => {
        if (!this.playing) return;
        const now = ctx.currentTime;
        const rumbleLen = Math.floor(ctx.sampleRate * 3.8);
        const tBuf = ctx.createBuffer(1, rumbleLen, ctx.sampleRate);
        const ch = tBuf.getChannelData(0);
        let prev = 0;
        for (let i = 0; i < rumbleLen; i += 1) {
          const w = Math.random() * 2 - 1;
          prev = (prev + 0.015 * w) / 1.015;
          ch[i] = prev * 4.0;
        }
        const tSrc = ctx.createBufferSource();
        tSrc.buffer = tBuf;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(115, now);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.32, now + 0.45);
        g.gain.exponentialRampToValueAtTime(0.001, now + 3.7);

        tSrc.connect(lp);
        lp.connect(g);
        g.connect(dest);
        tSrc.start(now);
      };

      triggerThunder();
      const thunderInterval = window.setInterval(() => {
        if (Math.random() > 0.35) {
          triggerThunder();
        }
      }, 5500);

      cleanups.push(() => {
        window.clearInterval(thunderInterval);
        try {
          rainSrc.stop();
          rainSrc.disconnect();
          rainGain.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      });
    } else if (trackId === 'ocean-waves') {
      const bufferSize = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.025 * white) / 1.025;
        data[i] = lastOut * 2.8;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, ctx.currentTime);

      const swellGain = ctx.createGain();
      swellGain.gain.setValueAtTime(0.45, ctx.currentTime);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.11, ctx.currentTime);

      const lfoFilterGain = ctx.createGain();
      lfoFilterGain.gain.setValueAtTime(280, ctx.currentTime);

      const lfoAmpGain = ctx.createGain();
      lfoAmpGain.gain.setValueAtTime(0.28, ctx.currentTime);

      lfo.connect(lfoFilterGain);
      lfoFilterGain.connect(filter.frequency);
      lfo.connect(lfoAmpGain);
      lfoAmpGain.connect(swellGain.gain);

      source.connect(filter);
      filter.connect(swellGain);
      swellGain.connect(dest);

      source.start();
      lfo.start();

      cleanups.push(() => {
        try {
          source.stop();
          lfo.stop();
          source.disconnect();
          swellGain.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      });
    } else if (trackId === 'forest-birds') {
      const bufferSize = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.022 * white) / 1.022;
        data[i] = lastOut * 1.9;
      }

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = buffer;
      windSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(420, ctx.currentTime);
      windFilter.Q.setValueAtTime(0.9, ctx.currentTime);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.32, ctx.currentTime);

      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(dest);
      windSrc.start();

      const chirp = () => {
        if (!this.playing) return;
        const now = ctx.currentTime;
        const baseFreq = 1850 + Math.random() * 1100;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.28, now + 0.09);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.94, now + 0.19);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.035, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.25);
      };

      chirp();
      const birdInterval = window.setInterval(() => {
        if (Math.random() > 0.35) chirp();
      }, 1700);

      cleanups.push(() => {
        window.clearInterval(birdInterval);
        try {
          windSrc.stop();
          windSrc.disconnect();
          windGain.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      });
    } else if (trackId === 'brown-noise') {
      const bufferSize = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.1;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(360, ctx.currentTime);

      const trackGain = ctx.createGain();
      trackGain.gain.setValueAtTime(0.68, ctx.currentTime);

      source.connect(lowpass);
      lowpass.connect(trackGain);
      trackGain.connect(dest);
      source.start();

      cleanups.push(() => {
        try {
          source.stop();
          source.disconnect();
          trackGain.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      });
    } else if (trackId === 'fireplace') {
      const bufferSize = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.018 * white) / 1.018;
        data[i] = lastOut * 2.3;
      }

      const rumble = ctx.createBufferSource();
      rumble.buffer = buffer;
      rumble.loop = true;

      const rumbleFilter = ctx.createBiquadFilter();
      rumbleFilter.type = 'lowpass';
      rumbleFilter.frequency.setValueAtTime(240, ctx.currentTime);

      const rumbleGain = ctx.createGain();
      rumbleGain.gain.setValueAtTime(0.5, ctx.currentTime);

      rumble.connect(rumbleFilter);
      rumbleFilter.connect(rumbleGain);
      rumbleGain.connect(dest);
      rumble.start();

      const crackleFilter = ctx.createBiquadFilter();
      crackleFilter.type = 'bandpass';
      crackleFilter.frequency.setValueAtTime(1900, ctx.currentTime);
      crackleFilter.Q.setValueAtTime(1.4, ctx.currentTime);
      crackleFilter.connect(dest);

      const scheduleCrackle = () => {
        if (!this.playing) return;
        const now = ctx.currentTime;
        const clickBuf = ctx.createBuffer(
          1,
          Math.floor(ctx.sampleRate * 0.025),
          ctx.sampleRate,
        );
        const ch = clickBuf.getChannelData(0);
        for (let i = 0; i < ch.length; i += 1) {
          ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ch.length * 0.25));
        }
        const pop = ctx.createBufferSource();
        pop.buffer = clickBuf;

        const popGain = ctx.createGain();
        popGain.gain.setValueAtTime(0.08 + Math.random() * 0.14, now);
        pop.connect(popGain);
        popGain.connect(crackleFilter);
        pop.start(now);
      };

      const crackleInterval = window.setInterval(() => {
        if (Math.random() > 0.35) {
          scheduleCrackle();
        }
      }, 280);

      cleanups.push(() => {
        window.clearInterval(crackleInterval);
        try {
          rumble.stop();
          rumble.disconnect();
          crackleFilter.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      });
    } else if (trackId === 'alpha-pad') {
      const freqs = [110, 164.81, 220, 277.18];
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, ctx.currentTime);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.08, ctx.currentTime);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(180, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.28, ctx.currentTime);
      filter.connect(padGain);
      padGain.connect(dest);

      const oscs = freqs.map((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        const voiceGain = ctx.createGain();
        voiceGain.gain.setValueAtTime(0.22 / freqs.length, ctx.currentTime);
        osc.connect(voiceGain);
        voiceGain.connect(filter);
        osc.start();
        return osc;
      });

      cleanups.push(() => {
        try {
          lfo.stop();
          oscs.forEach((o) => o.stop());
          filter.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      });
    } else if (trackId === 'cello-drone') {
      const freqs = [65.41, 98.0, 130.81, 164.81]; // C2, G2, C3, E3
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(310, ctx.currentTime);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.06, ctx.currentTime);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(120, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.3, ctx.currentTime);
      filter.connect(padGain);
      padGain.connect(dest);

      const oscs = freqs.map((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        const voiceGain = ctx.createGain();
        voiceGain.gain.setValueAtTime(idx === 0 ? 0.045 : 0.06, ctx.currentTime);
        osc.connect(voiceGain);
        voiceGain.connect(filter);
        osc.start();
        return osc;
      });

      cleanups.push(() => {
        try {
          lfo.stop();
          oscs.forEach((o) => o.stop());
          filter.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      });
    } else if (trackId === 'binaural-alpha') {
      const merger = ctx.createChannelMerger(2);

      const leftOsc = ctx.createOscillator();
      leftOsc.type = 'sine';
      leftOsc.frequency.setValueAtTime(196, ctx.currentTime);

      const rightOsc = ctx.createOscillator();
      rightOsc.type = 'sine';
      rightOsc.frequency.setValueAtTime(206, ctx.currentTime);

      const carrierGain = ctx.createGain();
      carrierGain.gain.setValueAtTime(0.11, ctx.currentTime);

      leftOsc.connect(merger, 0, 0);
      rightOsc.connect(merger, 0, 1);
      merger.connect(carrierGain);
      carrierGain.connect(dest);

      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(98, ctx.currentTime);
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.06, ctx.currentTime);
      subOsc.connect(subGain);
      subGain.connect(dest);

      leftOsc.start();
      rightOsc.start();
      subOsc.start();

      cleanups.push(() => {
        try {
          leftOsc.stop();
          rightOsc.stop();
          subOsc.stop();
          merger.disconnect();
          carrierGain.disconnect();
          subGain.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      });
    } else if (trackId === 'lofi-chords') {
      const chords = [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 329.63],
      ];
      let step = 0;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, ctx.currentTime);
      filter.connect(dest);

      const playChord = () => {
        if (!this.playing) return;
        const notes = chords[step % chords.length];
        step += 1;
        const now = ctx.currentTime;
        notes.forEach((freq) => {
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);

          const noteGain = ctx.createGain();
          noteGain.gain.setValueAtTime(0.0001, now);
          noteGain.gain.linearRampToValueAtTime(0.055, now + 0.35);
          noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

          osc.connect(noteGain);
          noteGain.connect(filter);
          osc.start(now);
          osc.stop(now + 3.5);
        });
      };

      playChord();
      const intervalId = window.setInterval(playChord, 3300);
      cleanups.push(() => {
        window.clearInterval(intervalId);
        filter.disconnect();
      });
    } else if (trackId === 'midnight-jazz') {
      const chords = [
        [146.83, 261.63, 329.63, 440.0],
        [196.0, 246.94, 329.63, 440.0],
        [130.81, 246.94, 293.66, 392.0],
        [110.0, 220.0, 293.66, 392.0],
      ];
      let step = 0;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(760, ctx.currentTime);

      const tremoloGain = ctx.createGain();
      tremoloGain.gain.setValueAtTime(0.85, ctx.currentTime);

      const tremLfo = ctx.createOscillator();
      tremLfo.type = 'sine';
      tremLfo.frequency.setValueAtTime(3.2, ctx.currentTime);
      const tremDepth = ctx.createGain();
      tremDepth.gain.setValueAtTime(0.14, ctx.currentTime);
      tremLfo.connect(tremDepth);
      tremDepth.connect(tremoloGain.gain);
      tremLfo.start();

      filter.connect(tremoloGain);
      tremoloGain.connect(dest);

      const playJazzChord = () => {
        if (!this.playing) return;
        const notes = chords[step % chords.length];
        step += 1;
        const now = ctx.currentTime;
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now);

          const noteGain = ctx.createGain();
          noteGain.gain.setValueAtTime(0.0001, now);
          noteGain.gain.linearRampToValueAtTime(0.065, now + 0.08 + idx * 0.04);
          noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);

          osc.connect(noteGain);
          noteGain.connect(filter);
          osc.start(now);
          osc.stop(now + 3.7);
        });
      };

      playJazzChord();
      const intervalId = window.setInterval(playJazzChord, 3500);
      cleanups.push(() => {
        window.clearInterval(intervalId);
        try {
          tremLfo.stop();
          filter.disconnect();
          tremoloGain.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      });
    } else if (trackId === 'starlight-harp') {
      const arpeggios = [
        [261.63, 329.63, 392.0, 493.88, 523.25],
        [220.0, 261.63, 329.63, 392.0, 440.0],
        [174.61, 220.0, 261.63, 329.63, 392.0],
      ];
      let step = 0;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, ctx.currentTime);
      filter.connect(dest);

      const playArp = () => {
        if (!this.playing) return;
        const chord = arpeggios[Math.floor(step / 5) % arpeggios.length];
        const freq = chord[step % chord.length];
        step += 1;
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

        osc.connect(gain);
        gain.connect(filter);
        osc.start(now);
        osc.stop(now + 2.5);
      };

      playArp();
      const intervalId = window.setInterval(playArp, 650);
      cleanups.push(() => {
        window.clearInterval(intervalId);
        filter.disconnect();
      });
    } else if (trackId === 'bamboo-flute') {
      const scale = [392.0, 440.0, 523.25, 587.33, 659.25];
      const melody = [0, 2, 3, 2, 4, 3, 1, 0];
      let step = 0;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, ctx.currentTime);
      filter.connect(dest);

      const playFluteNote = () => {
        if (!this.playing) return;
        const freq = scale[melody[step % melody.length]];
        step += 1;
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 0.985, now);
        osc.frequency.linearRampToValueAtTime(freq, now + 0.16);

        const vibrato = ctx.createOscillator();
        vibrato.type = 'sine';
        vibrato.frequency.setValueAtTime(4.8, now);
        const vibGain = ctx.createGain();
        vibGain.gain.setValueAtTime(3.2, now);
        vibrato.connect(vibGain);
        vibGain.connect(osc.frequency);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

        osc.connect(gain);
        gain.connect(filter);
        osc.start(now);
        vibrato.start(now);
        osc.stop(now + 2.7);
        vibrato.stop(now + 2.7);
      };

      playFluteNote();
      const intervalId = window.setInterval(playFluteNote, 2400);
      cleanups.push(() => {
        window.clearInterval(intervalId);
        filter.disconnect();
      });
    } else if (trackId === 'music-box') {
      const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 392.0];
      let idx = 0;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, ctx.currentTime);
      filter.connect(dest);

      const playChime = () => {
        if (!this.playing) return;
        const freq = notes[idx % notes.length];
        idx += 1;
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        const overtone = ctx.createOscillator();
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2, now);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

        const ovGain = ctx.createGain();
        ovGain.gain.setValueAtTime(0.0001, now);
        ovGain.gain.linearRampToValueAtTime(0.025, now + 0.01);
        ovGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

        osc.connect(gain);
        overtone.connect(ovGain);
        gain.connect(filter);
        ovGain.connect(filter);
        osc.start(now);
        overtone.start(now);
        osc.stop(now + 1.9);
        overtone.stop(now + 0.8);
      };

      playChime();
      const intervalId = window.setInterval(playChime, 950);
      cleanups.push(() => {
        window.clearInterval(intervalId);
        filter.disconnect();
      });
    } else if (trackId === 'kalimba-breeze') {
      const scale = [293.66, 329.63, 349.23, 440.0, 466.16, 587.33];
      const pattern = [0, 2, 3, 4, 3, 2, 1, 5];
      let idx = 0;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1250, ctx.currentTime);
      filter.connect(dest);

      const playPluck = () => {
        if (!this.playing) return;
        const freq = scale[pattern[idx % pattern.length]];
        idx += 1;
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        const harmonic = ctx.createOscillator();
        harmonic.type = 'triangle';
        harmonic.frequency.setValueAtTime(freq * 2, now);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);

        const harmGain = ctx.createGain();
        harmGain.gain.setValueAtTime(0.0001, now);
        harmGain.gain.linearRampToValueAtTime(0.025, now + 0.015);
        harmGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

        osc.connect(gain);
        harmonic.connect(harmGain);
        gain.connect(filter);
        harmGain.connect(filter);

        osc.start(now);
        harmonic.start(now);
        osc.stop(now + 1.7);
        harmonic.stop(now + 0.65);
      };

      playPluck();
      const intervalId = window.setInterval(playPluck, 1100);
      cleanups.push(() => {
        window.clearInterval(intervalId);
        filter.disconnect();
      });
    } else {
      const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
      let idx = 0;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, ctx.currentTime);
      filter.connect(dest);

      const playNote = () => {
        if (!this.playing) return;
        const freq = scale[(idx * 3 + 1) % scale.length];
        idx += 1;
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

        osc.connect(gain);
        gain.connect(filter);
        osc.start(now);
        osc.stop(now + 2.3);
      };

      playNote();
      const intervalId = window.setInterval(playNote, 1750);
      cleanups.push(() => {
        window.clearInterval(intervalId);
        filter.disconnect();
      });
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }
}
