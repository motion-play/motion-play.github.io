export type StudioAudioCueType =
  | 'countdown'
  | 'start'
  | 'rep'
  | 'halfway'
  | 'complete'
  | 'grab'
  | 'snap'
  | 'pop';

class StudioAudioPlayer {
  private ctx: AudioContext | null = null;
  private uiSoundsEnabled = true;
  private lastUiCueTime = 0;

  public setUiSoundsEnabled(enabled: boolean): void {
    this.uiSoundsEnabled = enabled;
  }

  public isUiSoundsEnabled(): boolean {
    return this.uiSoundsEnabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    delaySec: number,
    durationSec: number,
    peakGain = 0.06,
    endFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, start + durationSec);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + durationSec + 0.02);
    } catch {
      // Ignore restricted audio environments
    }
  }

  public play(type: StudioAudioCueType): void {
    const isUiCue = type === 'grab' || type === 'snap' || type === 'pop';
    if (isUiCue) {
      if (!this.uiSoundsEnabled) return;
      this.lastUiCueTime = performance.now();
    }

    switch (type) {
      case 'countdown':
        this.playTone(520, 0, 0.12, 0.05);
        break;
      case 'start':
        this.playTone(587.33, 0, 0.14, 0.06);
        this.playTone(880, 0.1, 0.2, 0.065);
        break;
      case 'rep':
        this.playTone(740, 0, 0.1, 0.055);
        break;
      case 'halfway':
        this.playTone(659.25, 0, 0.12, 0.06);
        this.playTone(659.25, 0.15, 0.15, 0.06);
        break;
      case 'complete':
        this.playTone(523.25, 0, 0.14, 0.06);
        this.playTone(659.25, 0.12, 0.14, 0.06);
        this.playTone(783.99, 0.24, 0.24, 0.07);
        break;
      case 'grab':
        this.playTone(340, 0, 0.05, 0.018, 450);
        break;
      case 'snap':
        this.playTone(460, 0, 0.04, 0.024, 660);
        this.playTone(740, 0.032, 0.055, 0.026, 840);
        break;
      case 'pop':
        this.playTone(560, 0, 0.04, 0.018, 650);
        break;
    }
  }

  public playGlobalInteraction(el: HTMLElement): void {
    if (!this.uiSoundsEnabled) return;
    if (el.dataset.soundToggle === 'true') return;
    const now = performance.now();
    if (now - this.lastUiCueTime < 75) return;

    const isPrimary =
      el.classList.contains('bg-[#8ef012]') ||
      el.getAttribute('type') === 'submit' ||
      el.getAttribute('aria-pressed') !== null;

    this.play(isPrimary ? 'snap' : 'pop');
  }

  public dispose(): void {
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}

export const studioAudio = new StudioAudioPlayer();
