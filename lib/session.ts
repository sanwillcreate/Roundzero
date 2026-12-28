import { Voice } from "./audio";
import { request } from "./client";
import type { Config, History, Turn, Report } from "./schema";
export class Session {
  voice = new Voice();
  history: History = [];
  turn?: Turn;
  status = "Testing microphone";
  start = 0;
  elapsed = 0;
  timer?: ReturnType<typeof setInterval>;
  ending = false;
  stopped = false;
  error = "";
  retry?: () => void;
  chunks: Blob[] = [];
  words: string[] = [];
  abort = new AbortController();
  constructor(
    public config: Config,
    public update: () => void,
    public complete: (report: Report) => void,
  ) {
    this.voice.onChunk = (blob, last) => {
      if (blob) this.chunks.push(blob);
      if (last) void this.transcribe();
    };
  }
  set(status: string) {
    this.status = status;
    this.update();
  }
  payload(action: string) {
    return {
      action,
      config: this.config,
      history: this.history,
      remaining: Math.max(0, +this.config.Minutes * 60 - this.elapsed),
    };
  }
  fail(e: unknown, retry: () => void) {
    if (this.stopped) return;
    this.error = e instanceof Error ? e.message : "Connection lost";
    this.retry = () => {
      this.error = "";
      this.retry = undefined;
      retry();
    };
    this.set("Paused");
  }
  async ask() {
    this.set("Thinking");
    try {
      const { turn, audio } = await request<{ turn: Turn; audio: string }>(
        this.payload("next"),
        this.abort.signal,
      );
      if (this.ending || this.stopped) return;
      if (!this.start) {
        this.start = Date.now();
        this.timer = setInterval(() => {
          this.elapsed = Math.floor((Date.now() - this.start) / 1000);
          if (this.elapsed >= +this.config.Minutes * 60) this.end();
          this.update();
        }, 500);
      }
      this.turn = turn;
      this.set("Speaking");
      await this.voice.play(audio);
      if (!this.ending && !this.stopped) this.listen();
    } catch (e) {
      if (!this.ending) this.fail(e, () => this.ask());
    }
  }
  listen() {
    this.voice.listening = true;
    this.set("Listening");
  }
  skip() {
    if (!this.voice.listening || !this.turn || this.ending) return;
    this.chunks = [];
    this.words = ["[Skipped]"];
    this.voice.flush(true, true);
  }
  async transcribe() {
    this.set("Transcribing");
    try {
      while (this.chunks.length) {
        const data = new FormData();
        data.set("language", this.config.Language);
        data.set("file", this.chunks[0], "answer.wav");
        const { text } = await request<{ text: string }>(
          data,
          this.abort.signal,
        );
        this.words.push(text);
        this.chunks.shift();
      }
      const answer = this.words.join(" ").trim().slice(0, 5000);
      this.words = [];
      if (answer && this.turn) {
        this.history.push({ ...this.turn, answer });
        this.turn = undefined;
      }
      if (
        this.ending ||
        this.history.length >= 20 ||
        this.payload("next").remaining < 12
      ) {
        this.ending = true;
        return void this.finish();
      }
      if (!answer) {
        this.listen();
        return;
      }
      void this.ask();
    } catch (e) {
      this.fail(e, () => this.transcribe());
    }
  }
  end() {
    if (this.ending) return;
    this.ending = true;
    clearInterval(this.timer);
    this.error = "";
    this.retry = undefined;
    if (this.voice.listening) {
      this.voice.finish();
      return;
    }
    if (this.status === "Transcribing") return;
    if (this.chunks.length) {
      void this.transcribe();
      return;
    }
    this.voice.source?.stop();
    void this.finish();
  }
  async finish() {
    clearInterval(this.timer);
    this.voice.mute(true);
    this.set("Closing interview");
    try {
      const { audio } = await request<{ audio: string }>(
        this.payload("end"),
        AbortSignal.any([this.abort.signal, AbortSignal.timeout(7000)]),
      );
      await this.voice.play(audio);
    } catch {
      /* Feedback remains available if closing audio fails. */
    }
    this.voice.close();
    if (this.stopped) return;
    if (!this.history.some((t) => t.answer !== "[Skipped]")) {
      this.set("No answers recorded");
      return;
    }
    void this.evaluate();
  }
  async evaluate() {
    this.set("Reviewing your answers");
    try {
      const report = await request<Report>(
        this.payload("evaluate"),
        this.abort.signal,
      );
      if (!this.stopped) this.complete(report);
    } catch (e) {
      this.fail(e, () => this.evaluate());
    }
  }
  dispose() {
    this.stopped = true;
    clearInterval(this.timer);
    this.abort.abort();
    this.voice.close();
  }
}
