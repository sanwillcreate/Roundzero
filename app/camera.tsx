import { useEffect, useRef, useState } from "react";
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { direction, away, Reminders } from "../lib/gaze";

export function Camera({
  live,
  ready,
}: {
  live: boolean;
  ready: (v: boolean) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [attempt, start] = useState(0),
    [status, set] = useState(""),
    [count, show] = useState(0),
    [alert, notify] = useState(false);
  const running = useRef(live);
  const reminders = useRef(new Reminders());
  useEffect(() => {
    running.current = live;
  }, [live]);
  useEffect(() => {
    if (!attempt) return;
    let stopped = false,
      model: FaceLandmarker | undefined,
      stream: MediaStream | undefined,
      timer = 0,
      hide = 0;
    const view = video.current!;
    const samples: number[][] = [];
    let base: number[] | undefined;
    function close() {
      stopped = true;
      clearInterval(timer);
      clearTimeout(hide);
      stream?.getTracks().forEach((t) => t.stop());
      model?.close();
      model = undefined;
      view.srcObject = null;
    }
    function fail() {
      if (stopped) return;
      close();
      ready(false);
      set("Camera unavailable. Check permissions and retry.");
    }
    async function open() {
      ready(false);
      set("Starting camera…");
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
      });
      if (stopped) {
        close();
        return;
      }
      const track = stream.getVideoTracks()[0];
      track.onended = fail;
      view.srcObject = stream;
      await view.play();
      const { FaceLandmarker, FilesetResolver } =
        await import("@mediapipe/tasks-vision");
      if (stopped) return;
      model = await FaceLandmarker.createFromOptions(
        await FilesetResolver.forVisionTasks("/vision"),
        {
          baseOptions: { modelAssetPath: "/face.task" },
          runningMode: "VIDEO",
          numFaces: 1,
        },
      );
      if (stopped) {
        close();
        return;
      }
      let last = -1;
      timer = window.setInterval(() => {
        try {
          const now = performance.now();
          if (
            document.hidden ||
            track.muted ||
            view.readyState < 2 ||
            view.currentTime === last
          ) {
            reminders.current.sample(now, null);
            return;
          }
          last = view.currentTime;
          const p = direction(
            model!.detectForVideo(view, now).faceLandmarks[0] || [],
          );
          if (!p) {
            reminders.current.sample(now, null);
            set("Face not visible · centre yourself");
            if (!running.current) ready(false);
            samples.length = 0;
            return;
          }
          if (!base) {
            if (p.length < 4 || Math.abs(p[0] - 0.5) > 0.13) {
              set("Face the lens with eyes open");
              samples.length = 0;
              return;
            }
            samples.push(p);
            set("Look into the lens · calibrating…");
            if (samples.length < 12) return;
            base = p.map(
              (_, i) =>
                samples.reduce((sum, v) => sum + v[i], 0) / samples.length,
            );
          }
          const off = away(base, p);
          if (!running.current) ready(!off);
          set(
            running.current
              ? "On-device check active"
              : off
                ? "Look back at the camera"
                : "Camera ready",
          );
          if (running.current && reminders.current.sample(now, off)) {
            show(reminders.current.count);
            notify(true);
            clearTimeout(hide);
            hide = window.setTimeout(() => notify(false), 4500);
          }
        } catch {
          fail();
        }
      }, 160);
    }
    open().catch(fail);
    return close;
  }, [attempt, ready]);
  return (
    <section className="camera">
      <video
        hidden={!attempt}
        muted
        playsInline
        ref={video}
        aria-label="Your mirrored camera preview"
      />
      <div>
        {!live && (
          <>
            <b>Camera check</b>
            <p>
              Look into the lens for two seconds. Video stays on your device. Up
              to four reminders help you practise eye contact. They never affect
              your score.
            </p>
          </>
        )}
        {live && <b>Camera reminders · {count}/4</b>}
        <div role="status">{status}</div>
        {(!attempt || status.startsWith("Camera unavailable")) && (
          <button onClick={() => start(attempt + 1)}>
            {attempt ? "Retry camera" : "Enable camera"}
          </button>
        )}
        {alert && (
          <div className="warning" role="alert">
            Warning {count} of 4 · Please look into the camera.
          </div>
        )}
      </div>
    </section>
  );
}
