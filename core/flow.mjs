/** Independent state machine. Measurements use a monotonic clock, not wall-clock time. */
export class PracticeFlow {
  constructor({ now = () => performance.now(), brokenLimitSeconds = 60 } = {}) {
    this.now = now;
    this.brokenLimitSeconds = brokenLimitSeconds;
    this.stage = 'idle';
    this.records = [];
    this.current = null;
  }
  start() {
    if (this.stage !== 'idle' && this.stage !== 'comparison') throw new Error('Practice already running');
    this.records = [];
    this.enter('broken');
  }
  enter(stage) { this.stage = stage; this.current = { stage, started: this.now(), keyPresses: 0 }; }
  keydown() { if (this.current && ['broken', 'fixed'].includes(this.stage)) this.current.keyPresses++; }
  elapsedSeconds() { return this.current ? Math.max(0, this.now() - this.current.started) / 1000 : 0; }
  close(outcome, reason) {
    this.records.push({ stage: this.stage, elapsedSeconds: Number(this.elapsedSeconds().toFixed(3)), keyPresses: this.current.keyPresses, outcome, reason });
    this.current = null;
  }
  failBroken(reason = 'user-could-not-complete') {
    if (this.stage !== 'broken') throw new Error('Only the broken stage can fail here');
    this.close('failed', reason);
    this.enter('fixed');
  }
  tick() {
    if (this.stage === 'broken' && this.elapsedSeconds() >= this.brokenLimitSeconds) { this.failBroken('time-limit'); return true; }
    return false;
  }
  complete() {
    if (!['broken', 'fixed'].includes(this.stage)) throw new Error('No active order challenge');
    const previous = this.stage;
    this.close('completed', 'valid-order');
    if (previous === 'broken') this.enter('fixed');
    else this.stage = 'comparison';
  }
  snapshot() { return { stage: this.stage, brokenLimitSeconds: this.brokenLimitSeconds, records: structuredClone(this.records), current: this.current ? { stage: this.stage, elapsedSeconds: Number(this.elapsedSeconds().toFixed(3)), keyPresses: this.current.keyPresses } : null }; }
}
