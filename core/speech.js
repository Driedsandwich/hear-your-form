/** Caption-first speech. Voice output is a best effort after explicit user activation. */
export class Speaker {
  constructor({ caption, status, synth = globalThis.speechSynthesis, Utterance = globalThis.SpeechSynthesisUtterance, setTimer = (fn, ms) => globalThis.setTimeout(fn, ms), clearTimer = id => globalThis.clearTimeout(id) } = {}) {
    this.caption = caption;
    this.status = status;
    this.synth = synth;
    this.Utterance = Utterance;
    this.setTimer = setTimer;
    this.clearTimer = clearTimer;
    this.rate = 1;
    this.active = false;
    this.history = [];
    this.generation = 0;
    this.timer = null;
    this.utterance = null;
  }
  activate() { this.active = true; }
  setRate(value) {
    const rate = Math.min(2, Math.max(0.5, Number(value) || 1));
    if (rate === this.rate) return;
    this.rate = rate;
    if (this.utterance) {
      const { text } = this.utterance;
      this.stop();
      this.#speak(text);
    }
  }
  stop() {
    this.generation++;
    this.clearTimer(this.timer);
    this.utterance = null;
    try { this.synth?.cancel(); } catch { /* captions remain available */ }
  }
  say(text) {
    this.stop();
    this.caption.textContent = text;
    this.history.push(text);
    if (this.history.length > 500) this.history.shift();
    this.#speak(text);
  }
  #speak(text) {
    const generation = this.generation;
    const mode = text => { if (this.status) this.status.textContent = text; };
    mode('Captions only');
    if (!this.active || !this.synth || !this.Utterance) return;
    try {
      const voices = this.synth.getVoices().filter(voice => voice.localService === true);
      if (!voices.length) { mode('Captions only — no local voice available'); return; }
      const utterance = new this.Utterance(text);
      utterance.lang = 'en-US';
      utterance.rate = this.rate;
      utterance.voice = voices.find(voice => voice.lang.startsWith('en')) || voices[0];
      utterance.onstart = () => {
        if (generation !== this.generation) return;
        this.clearTimer(this.timer);
        this.utterance = utterance;
        mode('Speech started; captions available');
      };
      const finish = message => {
        if (generation !== this.generation) return;
        this.clearTimer(this.timer);
        this.utterance = null;
        mode(message);
      };
      utterance.onerror = () => finish('Captions only — speech failed');
      utterance.onend = () => finish('Captions available');
      mode('Speech requested; captions available');
      this.timer = this.setTimer(() => finish('Captions only — speech did not start'), 1500);
      this.utterance = utterance;
      this.synth.speak(utterance);
    } catch {
      this.clearTimer(this.timer);
      this.utterance = null;
      mode('Captions only — speech unavailable');
    }
  }
}
