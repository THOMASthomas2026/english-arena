// Real Web Audio API sound effects and Web Speech API pronunciation for English Arena
window.EnglishArena = window.EnglishArena || {};

window.EnglishArena.sound = (() => {
  const SOUND_KEY = "english_arena_sound_enabled";
  let audioCtx = null;

  function isEnabled() {
    try {
      const saved = localStorage.getItem(SOUND_KEY);
      return saved === null ? true : saved === "true";
    } catch (e) {
      return true;
    }
  }

  function setEnabled(enabled) {
    try {
      localStorage.setItem(SOUND_KEY, String(Boolean(enabled)));
    } catch (e) {
      // Ignore storage errors
    }
    if (!enabled) stopSpeaking();
  }

  function toggle() {
    const next = !isEnabled();
    setEnabled(next);
    if (next) playSelect();
    return next;
  }

  function getContext() {
    if (!isEnabled()) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, startOffset, duration, type = "sine", peakGain = 0.08) {
    const ctx = getContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playSelect() {
    playTone(540, 0, 0.06, "triangle", 0.045);
  }

  function playCorrect() {
    playTone(523.25, 0, 0.14, "sine", 0.08);     // C5
    playTone(659.25, 0.09, 0.22, "sine", 0.09);  // E5
  }

  function playWrong() {
    playTone(246.94, 0, 0.14, "triangle", 0.06); // B3
    playTone(196.0, 0.1, 0.2, "triangle", 0.06); // G3
  }

  function playComplete() {
    playTone(523.25, 0, 0.16, "sine", 0.07);     // C5
    playTone(659.25, 0.1, 0.16, "sine", 0.07);   // E5
    playTone(783.99, 0.2, 0.32, "sine", 0.09);   // G5
  }

  function canSpeak() {
    return "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  }

  function voicesReady() {
    return canSpeak() && typeof window.speechSynthesis.getVoices === "function" && window.speechSynthesis.getVoices().length > 0;
  }

  function waitForVoices(timeout = 1200) {
    if (!canSpeak() || voicesReady()) return Promise.resolve();
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        window.speechSynthesis.removeEventListener("voiceschanged", finish);
        resolve();
      };
      window.speechSynthesis.addEventListener("voiceschanged", finish, { once: true });
      window.setTimeout(finish, timeout);
    });
  }

  function stopSpeaking() {
    if (canSpeak()) {
      window.speechSynthesis.cancel();
    }
  }

  function splitSpeechChunks(text, maxLength = 190) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    const sentences = clean.match(/[^.!?]+[.!?]*/g) || [clean];
    const chunks = [];
    let buffer = "";

    sentences.forEach((part) => {
      const s = part.trim();
      if (!s) return;
      if (buffer && buffer.length + s.length + 1 > maxLength) {
        chunks.push(buffer);
        buffer = s;
      } else {
        buffer = buffer ? `${buffer} ${s}` : s;
      }
    });
    if (buffer) chunks.push(buffer);
    return chunks;
  }

  function pickEnglishVoice() {
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    return (
      voices.find((v) => v.lang && v.lang.startsWith("en-US") && v.name && /natural|neural|samantha|aria|jenny/i.test(v.name)) ||
      voices.find((v) => v.lang && v.lang.startsWith("en-GB") && v.name && /natural|neural/i.test(v.name)) ||
      voices.find((v) => v.lang && v.lang.startsWith("en-") && v.localService) ||
      voices.find((v) => v.lang && v.lang.startsWith("en")) ||
      null
    );
  }

  function speak(text, onComplete = null, onError = null, onStart = null) {
    if (!canSpeak() || !isEnabled() || !text) return false;
    const chunks = splitSpeechChunks(text);
    if (!chunks.length) return false;

    stopSpeaking();
    const runId = `${Date.now()}-${Math.random()}`;
    activeRunId = runId;
    let started = false;
    let reportError = null;

    // Do not wait for `voiceschanged`: some browsers expose no voices at first
    // and never dispatch that event. Speech can still start with the browser's
    // default voice, which is more reliable than silently doing nothing.
    try {
      window.speechSynthesis.resume();
      const voice = pickEnglishVoice();
      let index = 0;
      let finished = false;
      const fail = (error) => {
        if (finished || runId !== activeRunId) return;
        finished = true;
        if (typeof onError === "function") onError(error);
      };
      reportError = fail;
      const notifyStart = () => {
        if (!started) {
          started = true;
          if (typeof onStart === "function") onStart();
        }
      };
      const complete = () => {
        if (finished || runId !== activeRunId) return;
        finished = true;
        if (typeof onComplete === "function") onComplete();
      };
      const speakNext = () => {
        if (runId !== activeRunId) return;
        if (index >= chunks.length) {
          complete();
          return;
        }
        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        utterance.lang = voice?.lang || "en-US";
        utterance.rate = 0.91;
        utterance.pitch = 1.02;
        if (voice) utterance.voice = voice;
        utterance.onstart = () => {
          notifyStart();
        };
        utterance.onend = () => {
          if (runId !== activeRunId) return;
          index += 1;
          speakNext();
        };
        utterance.onerror = (event) => {
          if (event.error === "canceled" || event.error === "interrupted") return;
          fail(event);
        };
        window.speechSynthesis.speak(utterance);
        // Chromium can set `speaking` before dispatching `onstart`. Reflect
        // that real engine state immediately so the control is not stale.
        if (window.speechSynthesis.speaking) notifyStart();
      };
      speakNext();
    } catch (error) {
      if (typeof reportError === "function") reportError(error);
      else if (typeof onError === "function") onError(error);
    }
    return true;
  }

  let activeRunId = null;
  const originalStopSpeaking = stopSpeaking;
  stopSpeaking = function stopSpeakingWithRunReset() {
    activeRunId = null;
    originalStopSpeaking();
  };

  return {
    isEnabled,
    setEnabled,
    toggle,
    playSelect,
    playCorrect,
    playWrong,
    playComplete,
    canSpeak,
    voicesReady,
    speak,
    stopSpeaking
  };
})();
