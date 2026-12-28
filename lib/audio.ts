function wav(parts: Float32Array[], rate: number) {
  const n = parts.reduce((sum, p) => sum + p.length, 0);
  const data = new ArrayBuffer(44 + 2 * n),
    view = new DataView(data);
  const put = (at: number, s: string) =>
    [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  put(0, "RIFF");
  put(8, "WAVEfmt ");
  put(36, "data");
  for (const [i, v] of [
    [4, 36 + 2 * n],
    [16, 16],
    [24, rate],
    [28, rate * 2],
    [40, n * 2],
  ])
    view.setUint32(i, v, true);
  for (const [i, v] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    view.setUint16(i, v, true);
  let i = 44;
  for (const part of parts)
    for (const x of part) {
      view.setInt16(i, Math.max(-1, Math.min(1, x)) * 32767, true);
      i += 2;
    }
  return new Blob([data], { type: "audio/wav" });
}
export class Voice {
  context = new AudioContext({ sampleRate: 16000 });
  meter = this.context.createAnalyser();
  stream?: MediaStream;
  source?: AudioBufferSourceNode;
  listening = false;
  muted = false;
  closed = false;
  parts: Float32Array[] = [];
  frames = 0;
  silence = 0;
  voiced = 0;
  active = false;
  onChunk: (blob: Blob | null, last: boolean) => void = () => {};
  async open() {
    await this.context.resume();
    await this.context.audioWorklet.addModule("/capture.js");
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    if (this.closed) {
      this.close();
      return;
    }
    const mic = this.context.createMediaStreamSource(this.stream);
    const node = new AudioWorkletNode(this.context, "capture");
    mic.connect(this.meter);
    mic.connect(node);
    node.connect(this.context.destination);
    node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
      if (!this.listening || this.muted) return;
      let power = 0;
      for (const x of data) power += x * x;
      const loud = Math.sqrt(power / data.length) > 0.018;
      this.parts.push(data);
      this.frames += data.length;
      if (loud) {
        this.voiced += data.length;
        this.silence = 0;
      } else this.silence += data.length;
      if (this.voiced > 1600) this.active = true;
      if (!this.active && this.frames > 6400) {
        this.frames -= this.parts.shift()!.length;
        if (this.silence > 4800) this.voiced = 0;
      }
      if (this.active && this.silence > 26400) this.finish();
      else if (this.frames >= 400000) this.flush(false);
    };
  }
  flush(last: boolean, discard = false) {
    const blob =
      !discard && this.active && this.frames
        ? wav(this.parts, this.context.sampleRate)
        : null;
    this.parts = [];
    this.frames = 0;
    this.voiced = 0;
    this.silence = 0;
    if (last) {
      this.active = false;
      this.listening = false;
    }
    this.onChunk(blob, last);
  }
  finish() {
    this.flush(true);
  }
  mute(value: boolean) {
    this.muted = value;
    this.stream?.getTracks().forEach((t) => (t.enabled = !value));
  }
  async play(base64: string) {
    this.listening = false;
    const buffer = await this.context.decodeAudioData(
      Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer,
    );
    if (this.closed) return;
    const source = (this.source = this.context.createBufferSource());
    source.buffer = buffer;
    source.connect(this.context.destination);
    source.connect(this.meter);
    await new Promise<void>((resolve) => {
      source.onended = () => resolve();
      source.start();
    });
    this.source = undefined;
    await new Promise((r) => setTimeout(r, 280));
  }
  close() {
    this.closed = true;
    this.listening = false;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.source?.stop();
    if (this.context.state !== "closed") void this.context.close();
  }
}
