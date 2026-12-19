// English Arena Audio Center: one coordinated, accessible controller for music and narration.
window.EnglishArena = window.EnglishArena || {};
window.EnglishArena.audioExperience = (() => {
  const MUSIC_KEY = "english_arena_music_preference_v1", VOLUME_KEY = "english_arena_music_volume_v1", TRACK_KEY = "english_arena_music_track_v1";
  const NARRATIONS = {
    en: `Welcome to English Arena!\n\nYour journey towards academic success starts here.\n\nEnglish Arena is an online learning platform developed by Thomas Tadege Eshibel to support Grade 12 students across North Shewa in preparing for their English and aptitude examinations.\n\nHere, you can explore learning notes, practise hundreds of questions, strengthen your understanding, and build the confidence you need for your examinations.\n\nWhether you are improving your English, developing your reasoning skills, or preparing for your next examination, English Arena is here to support your learning journey.\n\nLearn at your own pace, practise consistently, and believe in your ability to succeed.\n\nWelcome to English Arena — Learn, Practise, and Succeed!`,
    am: `ወደ English Arena እንኳን በደህና በመጡ!\n\nየትምህርት ስኬት ጉዞዎ ከዚህ ይጀምራል።\n\nEnglish Arena በቶማስ ታደገ እሸብል የተዘጋጀ፣ በሰሜን ሸዋ የሚገኙ የ12ኛ ክፍል ተማሪዎች ለእንግሊዝኛና ለችሎታ ፈተናዎቻቸው እንዲዘጋጁ የሚደግፍ የመማሪያ መድረክ ነው።\n\nበዚህ መድረክ የትምህርት ማስታወሻዎችን ማንበብ፣ በብዙ የእንግሊዝኛና የችሎታ ጥያቄዎች ላይ መለማመድ፣ እውቀታችሁን ማጠናከር እና ለፈተናዎቻችሁ የሚያስፈልጋችሁን በራስ መተማመን ማዳበር ትችላላችሁ።\n\nየእንግሊዝኛ ቋንቋ ክህሎታችሁን ለማሻሻልም ሆነ የማስተዋልና የማሰብ ችሎታችሁን ለማዳበር፣ English Arena በትምህርት ጉዟችሁ አጋዥ ይሆናል።\n\nበራሳችሁ ፍጥነት ተማሩ፣ በቋሚነት ተለማመዱ፣ በራሳችሁ እመኑ፣ ወደ ስኬትም በቁርጠኝነት ቀጥሉ።\n\nEnglish Arena — ተማሩ፣ ተለማመዱ፣ ስኬታማ ይሁኑ!`
  };
  const TRACKS = [
    ["Reverie · Piano", "Soft classical piano", "reverie.ogg", "https://commons.wikimedia.org/wiki/File:Reverie.ogg"],
    ["Pleasant Moments", "Gentle piano study music", "pleasant-moments.ogg", "https://commons.wikimedia.org/wiki/File:Pleasant_Moments_Piano_Roll.ogg"],
    ["Clementi · Sonatina", "Gentle instrumental classical", "clementi-sonatina.ogg", "https://commons.wikimedia.org/wiki/File:Clementi,_Sonatina_N.1_-_3_Mov._Vivace.ogg"]
  ];
  const icon = (name) => `<i data-lucide="${name}" aria-hidden="true"></i>`;
  const storage = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { localStorage.setItem(key, String(value)); } catch { /* optional */ } };
  const publicHome = document.body.classList.contains("public-home"), audioBase = publicHome ? "assets/audio/" : "../assets/audio/";
  let root, panel, music, trackIndex = Number(storage(TRACK_KEY, 0)) || 0, narrationLang = "en", utterance = null;
  let narrationState = "Ready", narrationStartedAt = 0, musicState = storage(MUSIC_KEY, "off") === "on" ? "Ready" : "Off", volume = Number(storage(VOLUME_KEY, 0.28));
  const hasVoice = (lang) => !!(window.speechSynthesis && window.speechSynthesis.getVoices().some((v) => v.lang?.toLowerCase().startsWith(lang)));
  function stopNarration() { window.speechSynthesis?.cancel(); utterance = null; narrationStartedAt = 0; narrationState = "Ready"; render(); }
  function stopMusic() { music?.pause(); musicState = "Stopped"; save(MUSIC_KEY, "off"); render(); }
  function render() {
    if (!root) return; const t = TRACKS[trackIndex];
    root.querySelector("[data-track-title]").textContent = t[0]; root.querySelector("[data-track-mood]").textContent = t[1]; root.querySelector("[data-music-status]").textContent = musicState;
    const mp = root.querySelector("[data-music-play]"); mp.innerHTML = icon(music && !music.paused ? "pause" : "play"); mp.setAttribute("aria-label", music && !music.paused ? "Pause background music" : "Play background music");
    root.querySelector("[data-narration-status]").textContent = narrationState; root.querySelector("[data-narration-text]").textContent = NARRATIONS[narrationLang];
    const narrationProgress = root.querySelector("[data-narration-progress]"); if (narrationProgress) { const duration = Math.max(30, NARRATIONS[narrationLang].length / 13); narrationProgress.max = duration; narrationProgress.value = narrationStartedAt ? Math.min(duration, (Date.now() - narrationStartedAt) / 1000) : 0; }
    root.querySelectorAll("[data-language]").forEach((b) => b.classList.toggle("is-active", b.dataset.language === narrationLang));
    const unavailable = narrationLang === "am" && !hasVoice("am"), np = root.querySelector("[data-narration-play]"); np.disabled = unavailable; np.innerHTML = icon(utterance && narrationState === "Playing" ? "pause" : "play");
    root.querySelector("[data-voice-note]").textContent = unavailable ? "Amharic transcript is available. A genuine Amharic voice is not installed in this browser." : "Narration uses your browser's available speech voice.";
    if (window.lucide) window.lucide.createIcons();
  }
  function loadTrack() { if (!music) return; music.src = audioBase + TRACKS[trackIndex][2]; music.load(); save(TRACK_KEY, trackIndex); render(); }
  function playMusic() { stopNarration(); save(MUSIC_KEY, "on"); musicState = "Playing"; music.play().catch(() => { musicState = "Audio unavailable"; render(); }); render(); }
  function speak() {
    if (narrationLang === "am" && !hasVoice("am")) return;
    if (!window.speechSynthesis) { narrationState = "Narration unavailable"; render(); return; }
    if (utterance && narrationState === "Playing") { window.speechSynthesis.pause(); narrationState = "Paused"; render(); return; }
    if (utterance && narrationState === "Paused") { window.speechSynthesis.resume(); narrationState = "Playing"; render(); return; }
    stopMusic(); const u = new SpeechSynthesisUtterance(NARRATIONS[narrationLang]); u.lang = narrationLang === "am" ? "am-ET" : "en-US"; u.rate = 0.92; u.volume = 0.88;
    const voices = window.speechSynthesis.getVoices(); u.voice = voices.find((v) => v.lang?.toLowerCase().startsWith(narrationLang === "am" ? "am" : "en-us")) || null;
    utterance = u; narrationStartedAt = Date.now(); narrationState = "Playing"; u.onend = () => { utterance = null; narrationStartedAt = 0; narrationState = "Ready"; render(); }; u.onerror = () => { utterance = null; narrationStartedAt = 0; narrationState = "Narration unavailable"; render(); }; window.speechSynthesis.speak(u); render();
  }
  function markup() {
    root = document.createElement("aside"); root.className = "audio-center-shell"; root.setAttribute("aria-label", "English Arena Audio Center");
    root.innerHTML = `<button class="audio-center-trigger" type="button" aria-expanded="false" aria-controls="audio-center-panel">${icon("headphones")}<span>Audio Center</span></button><section class="audio-center-panel" id="audio-center-panel" hidden><header class="audio-center-header"><div><strong>Audio Center</strong><span>Focus, listen, and learn</span></div><button type="button" data-close aria-label="Close Audio Center">${icon("x")}</button></header><div class="audio-center-section"><div class="audio-center-section-heading"><div><strong>Study Atmosphere</strong><span data-track-title></span></div><span data-music-status>Off</span></div><span class="audio-center-mood" data-track-mood></span><input class="audio-center-progress" data-music-progress type="range" min="0" max="1" step="0.01" value="0" aria-label="Music progress"><div class="audio-center-controls"><button type="button" data-prev aria-label="Previous track">${icon("skip-back")}</button><button class="is-primary" type="button" data-music-play aria-label="Play background music">${icon("play")}</button><button type="button" data-next aria-label="Next track">${icon("skip-forward")}</button><button type="button" data-stop aria-label="Stop background music">${icon("square")}</button><label class="audio-center-volume" title="Music volume">${icon("volume-2")}<input data-volume type="range" min="0" max="1" step="0.01" aria-label="Music volume"></label></div></div><div class="audio-center-section"><div class="audio-center-section-heading"><div><strong>Welcome Narration</strong><span>Choose a language</span></div><span data-narration-status>Ready</span></div><div class="audio-center-languages"><button type="button" data-language="en" class="is-active">English</button><button type="button" data-language="am">አማርኛ</button></div><input class="audio-center-progress" data-narration-progress type="range" min="0" max="30" step="0.1" value="0" aria-label="Narration progress" disabled><div class="audio-center-controls"><button class="is-primary" type="button" data-narration-play aria-label="Play narration">${icon("play")}</button><button type="button" data-narration-stop aria-label="Stop narration">${icon("square")}</button><button type="button" data-narration-replay aria-label="Replay narration">${icon("rotate-ccw")}</button></div><p class="audio-center-voice-note" data-voice-note></p><details><summary>Read transcript</summary><p class="audio-center-transcript" data-narration-text></p></details></div></section>`;
    document.body.append(root); panel = root.querySelector(".audio-center-panel"); music = new Audio(); music.preload = "auto"; music.volume = volume; loadTrack();
  }
  function bind() {
    const q = (s) => root.querySelector(s), trigger = q(".audio-center-trigger"), open = (state) => { panel.hidden = !state; trigger.setAttribute("aria-expanded", String(state)); root.classList.toggle("is-open", state); if (state) q("[data-close]").focus(); };
    trigger.addEventListener("click", () => open(panel.hidden)); q("[data-close]").addEventListener("click", () => open(false)); q("[data-music-play]").addEventListener("click", () => music.paused ? playMusic() : stopMusic()); q("[data-stop]").addEventListener("click", stopMusic);
    q("[data-prev]").addEventListener("click", () => { trackIndex = (trackIndex + TRACKS.length - 1) % TRACKS.length; loadTrack(); }); q("[data-next]").addEventListener("click", () => { trackIndex = (trackIndex + 1) % TRACKS.length; loadTrack(); });
    q("[data-volume]").value = volume; q("[data-volume]").addEventListener("input", (e) => { volume = Number(e.target.value); music.volume = volume; save(VOLUME_KEY, volume); }); music.addEventListener("timeupdate", () => { const p = q("[data-music-progress]"); if (p) { p.max = music.duration || 1; p.value = music.currentTime; } }); music.addEventListener("ended", () => { trackIndex = (trackIndex + 1) % TRACKS.length; loadTrack(); playMusic(); }); q("[data-music-progress]").addEventListener("input", (e) => { if (music.duration) music.currentTime = Number(e.target.value); });
    q("[data-narration-play]").addEventListener("click", speak); q("[data-narration-stop]").addEventListener("click", stopNarration); q("[data-narration-replay]").addEventListener("click", () => { stopNarration(); speak(); }); root.querySelectorAll("[data-language]").forEach((b) => b.addEventListener("click", () => { stopNarration(); narrationLang = b.dataset.language; render(); }));
    document.addEventListener("english-arena:timed-exam-start", stopMusic); window.addEventListener("pagehide", () => { stopMusic(); stopNarration(); }, { once: true }); window.speechSynthesis?.addEventListener?.("voiceschanged", render); window.setInterval(() => { if (utterance && narrationState === "Playing") render(); }, 250); render();
  }
  function init() { if (!document.querySelector(".audio-center-shell")) { document.body.classList.toggle("has-audio-center", document.body.classList.contains("app-page")); markup(); bind(); } }
  return { init, stopMusic, stopNarration, tracks: TRACKS, narrations: NARRATIONS };
})();
document.addEventListener("DOMContentLoaded", () => window.EnglishArena.audioExperience.init());
