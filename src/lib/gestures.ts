import type {PoseKeypoint} from '../types/motionplay';

export type Command = 'previous' | 'next' | 'select';
export type Phase = 'menu' | 'lesson' | 'exercise' | 'game' | 'countdown' | 'off';
export type Reading = {cue:string; progress:number; command?:Command};
export const initialReading: Reading = {cue:'Lower both hands to begin', progress:0};

// Only a deliberately opened menu or lesson can collect a hold.
// Require a fresh neutral pose after every command and interruption.
export class GestureReader {
  private armed = false;
  private previous = '';
  private since = 0;
  private last = -Infinity;
  private phase: Phase = 'off';

  reset() {
    this.armed = false;
    this.previous = '';
    this.last = -Infinity;
  }

  read(p:PoseKeypoint[], now:number, phase:Phase):Reading {
    if (phase !== 'menu' && phase !== 'lesson') {
      this.reset();
      return initialReading;
    }
    if (phase!==this.phase || now-this.last>350 || now<=this.last) this.reset();
    this.phase = phase;
    this.last = now;
    if (![5,6,9,10].every(i=>p[i] && (p[i].score??0)>=0.6 &&
        Number.isFinite(p[i].x) && Number.isFinite(p[i].y)) ||
        Math.abs(p[5].x-p[6].x)<24) {
      this.reset();
      return {cue:'Face the camera with both hands in view',progress:0};
    }
    const width = Math.abs(p[5].x-p[6].x);
    const height = (i:number)=>(p[i].y-p[i+4].y)/width;
    const left=height(5), right=height(6);
    const pose = left<-.12 && right<-.12 ? 'neutral' :
      left>.18 && right>.18 ? 'select' :
      left>.18 && right<-.12 ? 'previous' :
      right>.18 && left<-.12 ? 'next' : '';
    if (pose!==this.previous) {
      this.previous=pose;
      this.since=now;
    }
    if (pose==='neutral' && now-this.since>=350) this.armed=true;
    if (!this.armed) return initialReading;
    if (!pose || pose==='neutral') return {cue:'Ready for a gesture',progress:0};
    const progress = Math.min(1,(now-this.since)/1100);
    if (progress===1) {
      this.reset();
      return {...initialReading,command:pose};
    }
    return {cue:'Hold to '+({previous:'go back',next:'go forward',select:'confirm'})[pose], progress};
  }
}
