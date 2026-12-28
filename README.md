# RoundZero

The interview before the interview. An oral interview practice app for English, Hindi and Hinglish.

## Local setup

Use Node 24+ and npm. Run `npm ci`, copy `.env.example` to `.env.local`, add a Sarvam subscription key and run `npm run dev`. Open http://localhost:3000 with camera and microphone access. Use headphones. No account, database or mock mode is required. Set MAX_MINUTES to 5, 10, 15 or 20 before building.

For Vercel, import the private repository as a Next.js project, configure both variables server-side and redeploy. Use HTTPS. Verify the project supports 60-second functions. Keep deployment protection on for demos. Configure distributed throttling and provider spending limits before public access. The local rate limiter is per process and resets on cold starts.

## How it works

- The App Router serves a client studio and two Node route handlers. PDF.js extracts text from up to ten pages / 5 MB locally. Only the first 16,000 characters go to Sarvam. Scans require manual input.
- Web Audio captures 16 kHz PCM. An AudioWorklet maintains pre-roll, segments long answers at 25 seconds and ends turns after about 1.65 seconds of quiet. Microphone input is gated during playback. Use Interrupt for manual barge-in. Captions show the interviewer. This is half-duplex REST, with network latency between turns. Managed agents and WebSockets are available, but this implementation keeps control of question history and scoring without a persistent server connection.
- The session controller stores turns in memory. The server uses Saaras v4, Sarvam 105B Conversations and Bulbul v4 Flash. JSON outputs are checked with Zod. Each session is limited to 20 answers. Earlier answers are shortened for planning. Evaluation uses full submitted answers up to 5,000 characters each. The transcript covers completed Q&A, excluding the closing message.
- Scoring uses equally weighted applicable categories. 0–24 missing or incorrect, 25–49 partial, 50–74 correct core with gaps, 75–89 clear and supported, 90–100 nuanced and precise. Feedback can be wrong. Verify suggested answers before using them. Never use scores for hiring.
- PDFKit embeds Fraunces, DM Sans and Noto Sans Devanagari under the included OFL. Reports are streamed back as downloadable PDF bytes. Discard reloads the tab. No app database, audio archive or transcript logging. Provider retention policies still apply. Treat all user fields as untrusted. Prompt isolation reduces injection risk but cannot eliminate it.

## Cost and verification

[Pricing](https://docs.sarvam.ai/api/getting-started/pricing) lists universal API credits. Confirm your specific balance and entitlements in [Indus](https://indus.sarvam.ai/billing). An accepted API key alone cannot establish the value of a credit.

Illustrative five-minute session before GST at observed pay-as-you-go rates, using 3 minutes of speech at ₹0.49/min, 1,000 spoken characters at ₹2/1k and 15k input / 3k output tokens at ₹10 / ₹25 per million, costs about ₹3.70. Four times this usage costs about ₹14.78. Context growth, retries, resume extraction and pricing changes affect actual spend. The dashboard shows approximate tab usage. Check billing for charges.

[STT](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) · [TTS](https://docs.sarvam.ai/api-reference/text-to-speech/convert) · [Chat](https://docs.sarvam.ai/api/token-factory/chat-completions) · [Voice agents](https://docs.sarvam.ai/voice-agents/overview)

## Tests

Run `npm test`, `npm run check`, `npm run lint` and `npm run build`. For paid smoke tests use synthetic inputs only. Run `npm run test:live` to generate a synthetic answer WAV and sample report under /tmp. Download the [MediaPipe test portrait](https://storage.googleapis.com/mediapipe-assets/portrait.jpg) to `/tmp/rzportrait.jpg` for the simulated camera. Install the test browser with `npx playwright install chromium --only-shell`. Start the production build with `npm start -- -p 3842`, then run `npm run test:browser` to exercise upload, microphone simulation, live inference and PDF download. No fake provider responses are used.

## Camera practice

Enable the camera and look into the lens during the two-second mic check calibration. The browser runs [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) with a [local model](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task). Frames, landmarks and reminders stay in memory on the device. The camera stops on exit or interview completion.

The app estimates changes in head and iris position relative to calibration. A three-second deviation shows one visual warning. Return for one second to reset. Tracking loss is reported separately. Warnings stop after four and never influence scoring or end a session. Lighting, glasses and camera placement affect accuracy. Use this only for practice.

## Technical interview flow

All sessions are oral technical interviews. Say “I don’t know” or “skip” to change subjects. The opening one or two turns explore an actual project or prior company contribution. Speech-only pronunciation aliases leave technical spellings intact in reports and captions. A substantive answer can receive one deeper probe. The planner checks earlier topics and question wording before speech synthesis, with one regeneration attempt if a draft repeats. These checks are heuristic and cannot detect every paraphrase.

Run `node --env-file=.env.local --import tsx tests/transition.ts` for a paid, synthetic test of consecutive passes.
Spoken responses, including uncertainty, remain in the transcript for evaluation.

When candidates describe using coding agents, the interviewer alternates questions about directing and verifying agent work with practical engineering scenarios. After up to three such pairs it returns to ordinary adaptive questioning. A spoken pass still moves the conversation on. The evaluator considers the decisions demonstrated, without scoring the choice to use agents. Run `node --env-file=.env.local --import tsx tests/agents.ts` for the paid synthetic Codex and Claude conversation test.


## Interface checks

The guided setup retains choices in this tab across Your role, Your background and Mic check. The optional three-second playback stays local. Choose a technical role or type a custom one. Interview delivery and scoring use the existing Sarvam pipeline.

For local browser testing, install Playwright WebKit with `npx playwright install webkit`. Run `TEST_URL=http://localhost:3842 node tests/layout.mjs` for Chromium and WebKit layout and keyboard checks. Use `BROWSER=webkit npm run test:browser` for the additional live run with the same synthetic fixtures. The WebKit build is separate from Apple's Safari app.
