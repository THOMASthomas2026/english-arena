// English Arena audio experience: welcome narration and calm, verified study music.
// Music files are hosted by Wikimedia Commons and linked to their source pages below.
window.EnglishArena = window.EnglishArena || {};

window.EnglishArena.audioExperience = (() => {
  const MUSIC_KEY = "english_arena_music_preference_v1";
  const VOLUME_KEY = "english_arena_music_volume_v1";
  const TRACK_KEY = "english_arena_music_track_v1";
  const WELCOME_TEXT = `Welcome to English Arena!

Your journey towards academic success starts here.

English Arena is a learning platform created to support Grade 12 students across North Shewa in preparing for their English and aptitude examinations.

Here, you can explore learning notes, practise hundreds of questions, strengthen your understanding, and build the confidence you need for your examinations.

Whether you are improving your English, developing your reasoning skills, or preparing for your next examination, this platform is here to support your learning journey.

Take your time, practise consistently, and believe in your ability to succeed.

Welcome to English Arena — learn, practise, and move forward!`;

  // Wikimedia Commons source pages:
  // https://commons.wikimedia.org/wiki/File:Reverie.ogg (Public Domain Mark)
  // https://commons.wikimedia.org/wiki/File:Pleasant_Moments_Piano_Roll.ogg (Public domain in the United States)
  // https://commons.wikimedia.org/wiki/File:Berceuse_Burgmuller.ogg (Public domain recording)
  const TRACKS = [
    {
      title: "Reverie · Piano",
      mood: "Soft classical piano",
      src: "../assets/audio/reverie.ogg",
      source: "https://commons.wikimedia.org/wiki/File:Reverie.ogg",
      license: "Public Domain Mark"
    },
    {
      title: "Pleasant Moments",
      mood: "Gentle piano study music",
      src: "../assets/audio/pleasant-moments.ogg",
      source: "https://commons.wikimedia.org/wiki/File:Pleasant_Moments_Piano_Roll.ogg",
      license: "Public domain in the United States"
    },
    {
      title: "Clementi · Sonatina",
      mood: "Gentle instrumental classical",
      src: "../assets/audio/clementi-sonatina.ogg",
      source: "https://commons.wikimedia.org/wiki/File:Clementi,_Sonatina_N.1_-_3_Mov._Vivace.ogg",
      license: "CC0 1.0"
    }
  ];

  let musicAudio = null;
  let currentTrack = 0;
  let musicEnabled = true;
  let musicVolume = 0.28;
  let welcomeUtterance = null;
  let welcomePlaying = false;
  let welcomePaused = false;

  function readStorage(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (error) {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try { localStorage.setItem(key, String(value)); } catch (error) { /* ignore storage errors */ }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function icon(name) {
    const icons = {
      play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z"/></svg>',
      pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14M17 5v14"/></svg>',
      next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 4 10 8-10 8V4Zm10 0h4v16h-4"/></svg>',
      previous: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m19 4-10 8 10 8V4ZM9 4H5v16h4"/></svg>',
      volume: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4V9Zm13.5-2a7 7 0 0 1 0 10M20 4a11 11 0 0 1 0 16"/></svg>',
      music: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3Zm11-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3Z"/></svg>',
      replay: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 5v4h-4M4 19v-4h4"/></svg>'
    };
    return icons[name] || "";
  }

  function makeMusicPlayer() {
    const wrapper = document.createElement("section");
    wrapper.className = "audio-player audio-player-music";
    wrapper.setAttribute("aria-label", "Study music player");
    wrapper.innerHTML = `
      <div class="audio-player-topline">
        <span class="audio-player-icon">${icon("music")}</span>
        <div class="audio-player-heading">
          <span class="audio-player-kicker">Study atmosphere</span>
          <strong data-music-title>Reverie · Piano</strong>
        </div>
        <span class="audio-player-status" data-music-status>Music off</span>
      </div>
      <div class="audio-player-controls">
        <button type="button" class="audio-control audio-control-small" data-music-previous aria-label="Previous study track" title="Previous track">${icon("previous")}</button>
        <button type="button" class="audio-control audio-control-main" data-music-play aria-label="Play study music" title="Play study music">${icon("play")}</button>
        <button type="button" class="audio-control audio-control-small" data-music-next aria-label="Next study track" title="Next track">${icon("next")}</button>
        <label class="audio-volume" aria-label="Music volume">
          <span>${icon("volume")}</span>
          <input type="range" min="0" max="1" step="0.01" value="0.28" data-music-volume aria-label="Music volume">
        </label>
        <button type="button" class="audio-control audio-control-toggle" data-music-toggle aria-pressed="false" aria-label="Turn study music on" title="Music on or off">On</button>
      </div>
      <p class="audio-player-note" data-music-mood>Soft classical piano · Wikimedia Commons</p>
      <audio preload="metadata" data-music-audio></audio>
    `;
    return wrapper;
  }

  function updateMusicUi(root) {
    const track = TRACKS[currentTrack];
    const playing = Boolean(musicAudio && !musicAudio.paused);
    const playButton = root.querySelector("[data-music-play]");
    const toggleButton = root.querySelector("[data-music-toggle]");
    const status = root.querySelector("[data-music-status]");
    const title = root.querySelector("[data-music-title]");
    const mood = root.querySelector("[data-music-mood]");
    if (title) title.textContent = track.title;
    if (mood) mood.textContent = `${track.mood} · Wikimedia Commons`;
    if (playButton) {
      playButton.innerHTML = playing ? icon("pause") : icon("play");
      playButton.setAttribute("aria-label", playing ? "Pause study music" : "Play study music");
      playButton.classList.toggle("is-playing", playing);
    }
    if (toggleButton) {
      toggleButton.textContent = musicEnabled ? "On" : "Off";
      toggleButton.setAttribute("aria-pressed", String(musicEnabled));
      toggleButton.setAttribute("aria-label", musicEnabled ? "Turn study music off" : "Turn study music on");
      toggleButton.classList.toggle("is-on", musicEnabled);
    }
    if (status) status.textContent = playing ? "Playing" : (musicEnabled ? "Ready" : "Music off");
    root.classList.toggle("is-playing", playing);
  }

  function loadTrack(index, root) {
    currentTrack = (index + TRACKS.length) % TRACKS.length;
    musicAudio.src = TRACKS[currentTrack].src;
    musicAudio.load();
    saveStorage(TRACK_KEY, currentTrack);
    updateMusicUi(root);
  }

  function playMusic(root) {
    if (!musicAudio || !musicEnabled) return;
    stopWelcome();
    musicAudio.volume = musicVolume;
    musicAudio.play().then(() => updateMusicUi(root)).catch(() => updateMusicUi(root));
  }

  function stopMusic(root) {
    if (!musicAudio) return;
    musicAudio.pause();
    updateMusicUi(root);
  }

  function mountMusicPlayer() {
    if (!document.body.classList.contains("app-page") || document.querySelector(".audio-player-music")) return;
    const root = makeMusicPlayer();
    document.body.appendChild(root);
    document.body.classList.add("has-audio-player");
    musicEnabled = readStorage(MUSIC_KEY, "true") === "true";
    musicVolume = Math.min(1, Math.max(0, Number(readStorage(VOLUME_KEY, "0.28")) || 0.28));
    currentTrack = Math.min(TRACKS.length - 1, Math.max(0, Number(readStorage(TRACK_KEY, "0")) || 0));
    musicAudio = root.querySelector("[data-music-audio]");
    root.querySelector("[data-music-volume]").value = String(musicVolume);
    musicAudio.addEventListener("ended", () => {
      loadTrack(currentTrack + 1, root);
      playMusic(root);
    });
    root.querySelector("[data-music-play]").addEventListener("click", () => {
      if (musicAudio.paused) playMusic(root); else stopMusic(root);
    });
    root.querySelector("[data-music-previous]").addEventListener("click", () => {
      loadTrack(currentTrack - 1, root);
      playMusic(root);
    });
    root.querySelector("[data-music-next]").addEventListener("click", () => {
      loadTrack(currentTrack + 1, root);
      playMusic(root);
    });
    root.querySelector("[data-music-toggle]").addEventListener("click", () => {
      musicEnabled = !musicEnabled;
      saveStorage(MUSIC_KEY, musicEnabled);
      if (!musicEnabled) stopMusic(root);
      updateMusicUi(root);
    });
    root.querySelector("[data-music-volume]").addEventListener("input", (event) => {
      musicVolume = Number(event.target.value);
      saveStorage(VOLUME_KEY, musicVolume);
      if (musicAudio) musicAudio.volume = musicVolume;
    });
    loadTrack(currentTrack, root);
    updateMusicUi(root);
    window.addEventListener("pagehide", () => stopMusic(root), { once: true });
  }

  function makeWelcomePanel() {
    const panel = document.createElement("section");
    panel.className = "welcome-audio-panel";
    panel.setAttribute("aria-labelledby", "welcome-audio-title");
    panel.innerHTML = `
      <div class="welcome-audio-copy">
        <span class="welcome-audio-icon">${icon("music")}</span>
        <div>
          <span class="welcome-audio-kicker">A calm welcome</span>
          <h2 id="welcome-audio-title">Listen to Welcome</h2>
          <p>Meet English Arena through a short spoken introduction.</p>
        </div>
      </div>
      <div class="welcome-audio-actions">
        <button type="button" class="button button-primary welcome-audio-button" data-welcome-play aria-label="Play welcome narration">${icon("play")} <span>Listen to Welcome</span></button>
        <button type="button" class="button button-outline welcome-audio-replay" data-welcome-replay aria-label="Replay welcome narration">${icon("replay")} <span>Replay</span></button>
      </div>
      <span class="welcome-audio-status" data-welcome-status role="status">Ready when you are</span>
      <details class="welcome-transcript">
        <summary>Read the welcome transcript</summary>
        <p>${escapeHtml(WELCOME_TEXT).replace(/\n\n/g, "</p><p>")}</p>
      </details>
    `;
    return panel;
  }

  function browserCanSpeak() {
    return "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance !== "undefined";
  }

  function stopWelcome() {
    if (browserCanSpeak()) window.speechSynthesis.cancel();
    welcomePlaying = false;
    welcomePaused = false;
    welcomeUtterance = null;
    document.querySelectorAll(".welcome-audio-panel").forEach(updateWelcomeUi);
  }

  function updateWelcomeUi(panel) {
    const play = panel.querySelector("[data-welcome-play]");
    const status = panel.querySelector("[data-welcome-status]");
    if (play) {
      play.innerHTML = `${icon(welcomePlaying && !welcomePaused ? "pause" : "play")} <span>${welcomePlaying && !welcomePaused ? "Pause Welcome" : "Listen to Welcome"}</span>`;
      play.setAttribute("aria-label", welcomePlaying && !welcomePaused ? "Pause welcome narration" : "Play welcome narration");
      play.classList.toggle("is-playing", welcomePlaying && !welcomePaused);
    }
    if (status) status.textContent = welcomePlaying ? (welcomePaused ? "Narration paused" : "Narration playing") : "Ready when you are";
    panel.classList.toggle("is-playing", welcomePlaying && !welcomePaused);
  }

  function speakWelcome(panel) {
    if (!browserCanSpeak()) {
      panel.querySelector("[data-welcome-status]").textContent = "Narration is unavailable in this browser. Please read the transcript below.";
      return;
    }
    if (welcomePlaying && !welcomePaused) {
      window.speechSynthesis.pause();
      welcomePaused = true;
      updateWelcomeUi(panel);
      return;
    }
    if (welcomePaused) {
      window.speechSynthesis.resume();
      welcomePaused = false;
      updateWelcomeUi(panel);
      return;
    }
    stopWelcome();
    const utterance = new SpeechSynthesisUtterance(WELCOME_TEXT);
    utterance.lang = "en-US";
    utterance.rate = 0.92;
    utterance.pitch = 1.02;
    utterance.volume = 0.85;
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    utterance.voice = voices.find((voice) => voice.lang && voice.lang.startsWith("en-US") && /natural|neural|samantha|aria|jenny/i.test(voice.name)) ||
      voices.find((voice) => voice.lang && voice.lang.startsWith("en-") && voice.localService) || null;
    welcomeUtterance = utterance;
    utterance.onstart = () => { welcomePlaying = true; welcomePaused = false; updateWelcomeUi(panel); };
    utterance.onend = () => { welcomePlaying = false; welcomePaused = false; welcomeUtterance = null; updateWelcomeUi(panel); };
    utterance.onerror = () => { welcomePlaying = false; welcomePaused = false; welcomeUtterance = null; panel.querySelector("[data-welcome-status]").textContent = "Narration could not start. Please read the transcript below."; updateWelcomeUi(panel); };
    window.speechSynthesis.speak(utterance);
    updateWelcomeUi(panel);
  }

  function mountWelcome() {
    if (!document.body.classList.contains("public-home") || document.querySelector(".welcome-audio-panel")) return;
    const anchor = document.querySelector(".hero-note");
    if (!anchor) return;
    const panel = makeWelcomePanel();
    anchor.insertAdjacentElement("afterend", panel);
    panel.querySelector("[data-welcome-play]").addEventListener("click", () => speakWelcome(panel));
    panel.querySelector("[data-welcome-replay]").addEventListener("click", () => {
      stopWelcome();
      speakWelcome(panel);
    });
    updateWelcomeUi(panel);
    window.addEventListener("pagehide", stopWelcome, { once: true });
  }

  function init() {
    mountMusicPlayer();
    mountWelcome();
  }

  return { init, stopWelcome, tracks: TRACKS };
})();

document.addEventListener("DOMContentLoaded", () => window.EnglishArena.audioExperience.init());
