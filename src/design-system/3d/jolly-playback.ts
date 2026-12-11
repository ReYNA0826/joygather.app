import { jollyPlay, type JollyAnimation, type JollyOutgoing } from './jolly-protocol';

export const JOLLY_PENDING_MS = 15_000;
export const JOLLY_ANIMATION_TIMEOUT_MS = 8_000;

/** One active + one latest pending reaction; never replay an interrupted command. */
export class JollyPlayback {
  private ready = false;
  private active: { id: string; name: JollyAnimation } | null = null;
  private pending: { name: JollyAnimation; at: number } | null = null;
  constructor(private readonly send: (message: JollyOutgoing) => void, private readonly now = Date.now) {}
  request(name: JollyAnimation): boolean {
    if (this.pending?.name === name) return true;
    if (this.pending?.name !== 'victory') this.pending = { name, at: this.now() };
    this.pump(); return true;
  }
  setReady(ready: boolean) {
    if (!ready) this.active = null;
    this.ready = ready; if (ready) this.pump();
  }
  finish(id: string | null): boolean {
    if (!this.active || this.active.id !== id) return false;
    this.active = null; this.pump(); return true;
  }
  cancel() { this.pending = null; this.active = null; }
  clear() { this.cancel(); this.ready = false; }
  private pump() {
    if (!this.ready || this.active || !this.pending) return;
    const pending = this.pending; this.pending = null;
    if (this.now() - pending.at > JOLLY_PENDING_MS) return;
    const message = jollyPlay(pending.name);
    this.active = { id: message.id, name: pending.name }; this.send(message);
  }
}