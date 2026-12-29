const PAUSE_MS = 1500;
const WAIT_MS = 8000;
// Saaras takes clips up to 30 seconds
const MAX_MS = 28_000;

export type Listening = {
  /** Null if aborted, or if nothing was said. */
  clip: Promise<Blob | null>;
  /** Ends the recording now and keeps what was said. */
  finish: () => void;
};

/** Records from the microphone until the speaker pauses. */
export async function listen(signal: AbortSignal): Promise<Listening> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  const audio = new AudioContext();
  void audio.resume();
  const analyser = audio.createAnalyser();
  audio.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  const started = Date.now();
  let floor = Infinity;
  let peak = 0;
  let voiceAt = started;
  let silent = false;

  const tick = setInterval(() => {
    analyser.getFloatTimeDomainData(samples);
    const level = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
    const now = Date.now();
    peak = Math.max(peak, level);
    if (level > 0) floor = Math.min(floor, level);
    // judged against this room's own noise, so a fan or traffic does not count as speech
    const spoke = peak > Math.max(0.01, floor * 3);
    if (level > Math.max(floor * 2, Math.min(peak * 0.2, 0.05))) voiceAt = now;
    // a meter stuck at zero proves nothing, so then only the time limit applies
    silent = !spoke && peak > 0 && now - started > WAIT_MS;
    if (silent || (spoke && now - voiceAt > PAUSE_MS) || now - started > MAX_MS) finish();
  }, 100);

  function finish() {
    clearInterval(tick);
    signal.removeEventListener("abort", finish);
    if (recorder.state === "recording") recorder.stop();
  }

  const clip = new Promise<Blob | null>((resolve) => {
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      void audio.close();
      resolve(silent || signal.aborted ? null : new Blob(chunks, { type: recorder.mimeType.split(";")[0] }));
    };
  });
  recorder.start();
  signal.addEventListener("abort", finish);
  if (signal.aborted) finish();
  return { clip, finish };
}
