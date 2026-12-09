// This worklet runs on the audio thread at 16 kHz. Keep a little audio before
// speech starts, and emit a phrase at a pause or after eight seconds.
const FRAME = 320; // 20 ms
const PRE_ROLL = 12;
const END_SILENCE = 25;
const MAX_FRAMES = 400;

class PhraseProcessor extends AudioWorkletProcessor {
  frame = new Float32Array(FRAME);
  frameSize = 0;
  frames = [];
  voiced = 0;
  silence = 0;
  speaking = false;
  noise = 0.002;
  sampleOffset = 0;

  process(inputs) {
    const channel = inputs[0]?.[0];
    if (!channel) return true;
    for (const sample of channel) {
      this.frame[this.frameSize++] = sample;
      if (this.frameSize === FRAME) {
        this.processFrame(this.frame);
        this.frame = new Float32Array(FRAME);
        this.frameSize = 0;
      }
    }
    return true;
  }

  processFrame(frame) {
    this.sampleOffset += FRAME;
    const rms = Math.sqrt(frame.reduce((sum, sample) => sum + sample * sample, 0) / FRAME);
    const loud = rms > Math.max(0.008, this.noise * 3);
    this.frames.push(frame);
    if (!this.speaking) {
      if (this.frames.length > PRE_ROLL) this.frames.shift();
      this.voiced = loud ? this.voiced + 1 : 0;
      if (this.voiced < 3) {
        if (!loud) this.noise += (rms - this.noise) * 0.05;
        return;
      }
      this.speaking = true;
      this.port.postMessage({ speaking: true });
    } else {
      if (loud) this.voiced++;
      this.silence = loud ? 0 : this.silence + 1;
    }

    if (this.silence < END_SILENCE && this.frames.length < MAX_FRAMES) return;
    const count = this.frames.length - Math.max(0, this.silence - 5);
    // Discard isolated clicks or bumps. Keep 100 ms of silence at the tail.
    if (this.voiced < 7) {
      this.port.postMessage({ speaking: false });
    } else {
      const pcm = new Int16Array(count * FRAME);
      for (let i = 0; i < count; i++) {
        const samples = this.frames[i];
        for (let j = 0; j < FRAME; j++) {
          const sample = Math.max(-1, Math.min(1, samples[j]));
          pcm[i * FRAME + j] = sample * (sample < 0 ? 32768 : 32767);
        }
      }
      const offset = this.sampleOffset - this.frames.length * FRAME;
      this.port.postMessage({ speaking: false, pcm, offset }, [pcm.buffer]);
    }
    this.frames = [];
    this.voiced = 0;
    this.silence = 0;
    this.speaking = false;
  }
}

registerProcessor('phrase-processor', PhraseProcessor);
