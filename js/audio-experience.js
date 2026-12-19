// English Arena audio experiences: public welcome narration and authenticated study music.
window.EnglishArena = window.EnglishArena || {};
window.EnglishArena.audioExperience = (() => {
  const MUSIC_KEY = "english_arena_music_preference_v1";
  const VOLUME_KEY = "english_arena_music_volume_v1";
  const TRACK_KEY = "english_arena_music_track_v1";
  const NARRATIONS = {
    en: `Welcome to English Arena!\n\nYour journey towards academic success starts here.\n\nEnglish Arena is an online learning platform developed by Thomas Tadege Eshibel to support Grade 12 students across North Shewa in preparing for their English and aptitude examinations.\n\nHere, you can explore learning notes, practise hundreds of questions, strengthen your understanding, and build the confidence you need for your examinations.\n\nWhether you are improving your English, developing your reasoning skills, or preparing for your next examination, English Arena is here to support your learning journey.\n\nLearn at your own pace, practise consistently, and believe in your ability to succeed.\n\nWelcome to English Arena — Learn, Practise, and Succeed!`,
    am: `ወደ English Arena እንኳን በደህና በመጡ!\n\nየትምህርት ስኬት ጉዞዎ ከዚህ ይጀምራል።\n\nEnglish Arena በቶማስ ታደገ እሸብል የተዘጋጀ፣ በሰሜን ሸዋ የሚገኙ የ12ኛ ክፍል ተማሪዎች ለእንግሊዝኛና ለችሎታ ፈተናዎቻቸው እንዲዘጋጁ የሚደግፍ የመማሪያ መድረክ ነው።\n\nበዚህ መድረክ የትምህርት ማስታወሻዎችን ማንበብ፣ በብዙ የእንግሊዝኛና የችሎታ ጥያቄዎች ላይ መለማመድ፣ እውቀታችሁን ማጠናከር እና ለፈተናዎቻችሁ የሚያስፈልጋችሁን በራስ መተማመን ማዳበር ትችላላችሁ።\n\nየእንግሊዝኛ ቋንቋ ክህሎታችሁን ለማሻሻልም ሆነ የማስተዋልና የማሰብ ችሎታችሁን ለማዳበር፣ English Arena በትምህርት ጉዟችሁ አጋዥ ይሆናል።\n\nበራሳችሁ ፍጥነት ተማሩ፣ በቋሚነት ተለማመዱ፣ በራሳችሁ እመኑ፣ ወደ ስኬትም በቁርጠኝነት ቀጥሉ።\n\nEnglish Arena — ተማሩ፣ ተለማመዱ፣ ስኬታማ ይሁኑ!`
  };
  const TRACKS = [
    { title: "Reverie · Piano", category: "Classical & Piano", file: "reverie.ogg", source: "https://commons.wikimedia.org/wiki/File:Reverie.ogg" },
    { title: "Pleasant Moments", category: "Focus & Concentration", file: "pleasant-moments.ogg", source: "https://commons.wikimedia.org/wiki/File:Pleasant_Moments_Piano_Roll.ogg" },
    { title: "Clementi · Sonatina", category: "English Learning Atmosphere", file: "clementi-sonatina.ogg", source: "https://commons.wikimedia.org/wiki/File:Clementi,_Sonatina_N.1_-_3_Mov._Vivace.ogg" }
  ];
  const ICONS = {
    headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-8h3zM3 19a2 2 0 0 0 2 2h1v-8H3z"/>',
    play: '<path d="m6 3 14 9-14 9z"/>',
    pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
    square: '<rect x="5" y="5" width="14" height="14" rx="1"/>',
    "rotate-ccw": '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    "skip-back": '<path d="M19 5v14M6 12l9-7v14z"/>',
    "skip-forward": '<path d="M5 5v14M18 12l-9-7v14z"/>',
    "volume-2": '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8 8 0 0 1 0 12"/>',
    "music-2": '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ""}</svg>`;
  const read = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, String(value)); } catch { /* optional storage */ } };
  const publicHome = document.body.classList.contains("public-home");
  const appPage = document.body.classList.contains("app-page");
  const audioBase = publicHome ? "assets/audio/" : "../assets/audio/";
  let root, panel, music, lang = "en", utterance = null, narrationState = "Welcome narration", narrationStartedAt = 0;
  let trackIndex = Number(read(TRACK_KEY, 0)) || 0, musicState = read(MUSIC_KEY, "off") === "on" ? "Music paused" : "Music off";
  let volume = Number(read(VOLUME_KEY, 0.28));

  function hasVoice(language) { return !!(window.speechSynthesis && window.speechSynthesis.getVoices().some((voice) => voice.lang?.toLowerCase().startsWith(language))); }
  function stopNarration() { window.speechSynthesis?.cancel(); utterance = null; narrationStartedAt = 0; narrationState = "Welcome narration"; render(); }
  function stopMusic() { music?.pause(); musicState = "Music stopped"; write(MUSIC_KEY, "off"); render(); }
  function render() {
    if (!root) return;
    if (publicHome) {
      root.querySelector("[data-welcome-status]").textContent = narrationState;
      root.querySelector("[data-welcome-transcript]").textContent = NARRATIONS[lang];
      root.querySelectorAll("[data-language]").forEach((button) => button.classList.toggle("is-active", button.dataset.language === lang));
      const unavailable = lang === "am" && !hasVoice("am"), play = root.querySelector("[data-welcome-play]");
      play.disabled = unavailable; play.innerHTML = `${icon(utterance && narrationState === "Playing" ? "pause" : "play")}<span>${utterance && narrationState === "Playing" ? "Pause Welcome" : "Listen to Welcome"}</span>`;
      root.querySelector("[data-welcome-note]").textContent = unavailable ? "Amharic audio is unavailable in this browser. The transcript remains available below." : "Select a language to hear the welcome.";
      const welcomeProgress = root.querySelector("[data-welcome-progress]");
      if (welcomeProgress) { const duration = Math.max(30, NARRATIONS[lang].length / 13); welcomeProgress.max = duration; welcomeProgress.value = narrationStartedAt ? Math.min(duration, (Date.now() - narrationStartedAt) / 1000) : 0; }
    } else {
      const track = TRACKS[trackIndex];
      root.querySelector("[data-track-title]").textContent = track.title; root.querySelector("[data-track-category]").textContent = track.category; root.querySelector("[data-music-status]").textContent = musicState;
      const play = root.querySelector("[data-music-play]"); play.innerHTML = icon(music && !music.paused ? "pause" : "play"); play.setAttribute("aria-label", music && !music.paused ? "Pause study music" : "Play study music");
    }
    if (window.lucide) window.lucide.createIcons();
  }
  function speakWelcome() {
    if (lang === "am" && !hasVoice("am")) return;
    if (!window.speechSynthesis) { narrationState = "Audio unavailable"; render(); return; }
    if (utterance && narrationState === "Playing") { window.speechSynthesis.pause(); narrationState = "Paused"; render(); return; }
    if (utterance && narrationState === "Paused") { window.speechSynthesis.resume(); narrationState = "Playing"; render(); return; }
    stopNarration(); const speech = new SpeechSynthesisUtterance(NARRATIONS[lang]); speech.lang = lang === "am" ? "am-ET" : "en-US"; speech.rate = 0.92; speech.volume = 0.88;
    const voices = window.speechSynthesis.getVoices(); speech.voice = voices.find((voice) => voice.lang?.toLowerCase().startsWith(lang === "am" ? "am" : "en-us")) || null;
    utterance = speech; narrationStartedAt = Date.now(); narrationState = "Playing";
    speech.onend = () => { utterance = null; narrationStartedAt = 0; narrationState = "Welcome narration"; render(); };
    speech.onerror = () => { utterance = null; narrationStartedAt = 0; narrationState = "Audio unavailable"; render(); };
    window.speechSynthesis.speak(speech); render();
  }
  function welcomeMarkup() {
    root = document.createElement("section"); root.className = "welcome-audio-panel"; root.setAttribute("aria-label", "English Arena welcome narration");
    root.innerHTML = `<div class="welcome-audio-copy"><div class="welcome-audio-icon">${icon("headphones")}</div><div><span class="welcome-audio-kicker">English Arena audio</span><h2>Listen to Welcome</h2><p>Select English or አማርኛ, then choose play.</p></div></div><div class="audio-center-languages"><button type="button" data-language="en" class="is-active">English</button><button type="button" data-language="am">አማርኛ</button></div><div class="welcome-audio-actions"><button class="button welcome-audio-button" type="button" data-welcome-play>${icon("play")}<span>Listen to Welcome</span></button><button class="button welcome-audio-replay" type="button" data-welcome-replay>${icon("rotate-ccw")}<span>Replay</span></button><button class="button" type="button" data-welcome-stop>${icon("square")}<span>Stop</span></button></div><span class="welcome-audio-status" data-welcome-status>Welcome narration</span><p class="welcome-audio-note" data-welcome-note>Select a language to hear the welcome.</p><details><summary>Read transcript</summary><p class="audio-center-transcript" data-welcome-transcript></p></details>`;
    const welcomeProgress = document.createElement("input"); welcomeProgress.className = "welcome-audio-progress"; welcomeProgress.type = "range"; welcomeProgress.min = "0"; welcomeProgress.max = "30"; welcomeProgress.value = "0"; welcomeProgress.step = "0.1"; welcomeProgress.disabled = true; welcomeProgress.dataset.welcomeProgress = ""; welcomeProgress.setAttribute("aria-label", "Welcome narration progress"); root.querySelector(".welcome-audio-actions").before(welcomeProgress);
    const anchor = document.querySelector(".hero-note");
    if (anchor) anchor.insertAdjacentElement("afterend", root);
    else (document.querySelector(".hero-content") || document.querySelector("main"))?.append(root);
  }
  function musicMarkup() {
    root = document.createElement("aside"); root.className = "audio-center-shell"; root.setAttribute("aria-label", "English Arena Study Music Center");
    root.innerHTML = `<button class="audio-center-trigger" type="button" aria-expanded="false" aria-controls="study-music-panel" aria-label="Open Study Music Center">${icon("headphones")}<span>Study Music</span></button><section class="audio-center-panel" id="study-music-panel" hidden><header class="audio-center-header"><div><strong>Study Music Center</strong><span>Choose a comfortable study atmosphere</span></div><button type="button" data-close aria-label="Close Study Music Center">${icon("x")}</button></header><div class="audio-center-section"><div class="audio-center-section-heading"><div><strong data-track-title></strong><span data-track-category></span></div><span data-music-status>Music off</span></div><p class="audio-center-mood">Lyric-free instrumental music for reading, vocabulary, grammar, writing, or revision.</p><input class="audio-center-progress" data-music-progress type="range" min="0" max="1" step="0.01" value="0" aria-label="Study music progress"><div class="audio-center-controls"><button type="button" data-prev aria-label="Previous music track">${icon("skip-back")}</button><button class="is-primary" type="button" data-music-play aria-label="Play study music">${icon("play")}</button><button type="button" data-next aria-label="Next music track">${icon("skip-forward")}</button><button type="button" data-stop aria-label="Stop study music">${icon("square")}</button><label class="audio-center-volume" title="Music volume">${icon("volume-2")}<input data-volume type="range" min="0" max="1" step="0.01" aria-label="Study music volume"></label></div></div><p class="audio-center-voice-note">Music provides a comfortable atmosphere; it does not directly improve English ability.</p></section>`;
    const heading = root.querySelector(".audio-center-section-heading"); const art = document.createElement("div"); art.className = "audio-center-track-art"; art.innerHTML = icon("music-2"); heading.prepend(art);
    document.body.append(root); panel = root.querySelector(".audio-center-panel"); music = new Audio(); music.preload = "auto"; music.volume = volume; loadTrack();
  }
  function loadTrack() { if (!music) return; music.src = audioBase + TRACKS[trackIndex].file; music.load(); write(TRACK_KEY, trackIndex); render(); }
  function playMusic() { write(MUSIC_KEY, "on"); musicState = "Playing"; music.play().catch(() => { musicState = "Audio unavailable"; render(); }); render(); }
  function bindWelcome() {
    root.querySelector("[data-welcome-play]").addEventListener("click", speakWelcome); root.querySelector("[data-welcome-stop]").addEventListener("click", stopNarration); root.querySelector("[data-welcome-replay]").addEventListener("click", () => { stopNarration(); speakWelcome(); });
    root.querySelectorAll("[data-language]").forEach((button) => button.addEventListener("click", () => { stopNarration(); lang = button.dataset.language; render(); })); window.speechSynthesis?.addEventListener?.("voiceschanged", render); window.setInterval(() => { if (utterance && narrationState === "Playing") render(); }, 250); render();
  }
  function bindMusic() {
    const q = (selector) => root.querySelector(selector), trigger = q(".audio-center-trigger"), open = (state) => { panel.hidden = !state; trigger.setAttribute("aria-expanded", String(state)); if (state) q("[data-close]").focus(); };
    trigger.addEventListener("click", () => open(panel.hidden)); q("[data-close]").addEventListener("click", () => open(false)); document.addEventListener("pointerdown", (event) => { if (!root.contains(event.target)) open(false); }); q("[data-music-play]").addEventListener("click", () => music.paused ? playMusic() : stopMusic()); q("[data-stop]").addEventListener("click", stopMusic);
    q("[data-prev]").addEventListener("click", () => { trackIndex = (trackIndex + TRACKS.length - 1) % TRACKS.length; loadTrack(); }); q("[data-next]").addEventListener("click", () => { trackIndex = (trackIndex + 1) % TRACKS.length; loadTrack(); });
    q("[data-volume]").value = volume; q("[data-volume]").addEventListener("input", (event) => { volume = Number(event.target.value); music.volume = volume; write(VOLUME_KEY, volume); });
    music.addEventListener("timeupdate", () => { const progress = q("[data-music-progress]"); progress.max = music.duration || 1; progress.value = music.currentTime; }); q("[data-music-progress]").addEventListener("input", (event) => { if (music.duration) music.currentTime = Number(event.target.value); }); music.addEventListener("ended", () => { trackIndex = (trackIndex + 1) % TRACKS.length; loadTrack(); playMusic(); });
    document.addEventListener("english-arena:timed-exam-start", stopMusic); document.addEventListener("english-arena:logout", stopMusic); window.addEventListener("pagehide", stopMusic, { once: true }); render();
  }
  function init() {
    if (publicHome) { welcomeMarkup(); bindWelcome(); return; }
    if (appPage && window.EnglishArena.storage?.getUser?.()) { document.body.classList.add("has-audio-center"); musicMarkup(); bindMusic(); }
  }
  return { init, stopMusic, stopNarration, tracks: TRACKS, narrations: NARRATIONS };
})();
document.addEventListener("DOMContentLoaded", () => window.EnglishArena.audioExperience.init());
