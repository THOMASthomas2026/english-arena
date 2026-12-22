// Student session, progress, mistake review, streaks, XP, and achievements storage
window.EnglishArena = window.EnglishArena || {};

window.EnglishArena.storage = (() => {
  const KEYS = {
    USER: "english_arena_user_v2",
    PROGRESS: "english_arena_progress_v2",
    PROFILES: "english_arena_student_profiles_v1",
    THEME: "english_arena_theme",
    FONT_SIZE: "english_arena_font_size",
    FEEDBACK: "english_arena_feedback_v1"
  };
  const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

  const DEFAULT_PROGRESS = {
    xp: 0,
    dailyGoal: 20,
    streakDays: 0,
    lastStudyDate: null,
    dailyCounts: {},
    history: [],
    mistakes: {},
    masteredMistakesCount: 0,
    lessonsCompleted: [],
    bookmarks: [],
    flaggedQuestions: [],
    vocabularyStats: {},
    libraryActivity: {
      openedResources: [],
      completedTopics: [],
      practiceSessions: 0,
      questionsAnswered: 0,
      questionsCorrect: 0,
      conversationsPracticed: 0,
      lastResourceId: "",
      lastTopicId: ""
    },
    lastActivity: null
  };

  const BADGES = [
    {
      id: "first_quiz",
      title: "First Arena Step",
      description: "Complete your first quiz.",
      check: (p) => p.history.length >= 1
    },
    {
      id: "five_quizzes",
      title: "Dedicated Learner",
      description: "Complete 5 quizzes.",
      check: (p) => p.history.length >= 5
    },
    {
      id: "sharp_shooter",
      title: "Sharp Scorer",
      description: "Score 80% or higher on any quiz.",
      check: (p) => p.history.some((h) => h.percentage >= 80)
    },
    {
      id: "grammar_explorer",
      title: "Grammar Explorer",
      description: "Complete at least 3 grammar lessons.",
      check: (p) => p.lessonsCompleted.length >= 3
    },
    {
      id: "streak_3",
      title: "3-Day Streak",
      description: "Study or take quizzes on 3 consecutive days.",
      check: (p) => p.streakDays >= 3
    },
    {
      id: "daily_goal_hit",
      title: "Goal Achiever",
      description: "Meet your daily question goal in a single day.",
      check: (p) => Object.values(p.dailyCounts).some((count) => count >= p.dailyGoal)
    },
    {
      id: "mistake_crusher",
      title: "Mistake Crusher",
      description: "Master and clear at least 3 previously missed questions.",
      check: (p) => (p.masteredMistakesCount || 0) >= 3
    },
    {
      id: "exam_finisher",
      title: "Full Exam Finisher",
      description: "Complete the 105-question Self-Test Exam.",
      check: (p) => p.history.some((h) => h.mode === "full_exam" && h.totalQuestions >= 100)
    }
  ];

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function safeSave(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      // Ignore storage quota errors gracefully
    }
  }

  function sanitizeProgress(raw) {
    const base = { ...DEFAULT_PROGRESS };
    if (!raw || typeof raw !== "object") return base;

    base.xp = Number.isFinite(Number(raw.xp)) && Number(raw.xp) >= 0 ? Number(raw.xp) : 0;
    base.dailyGoal =
      Number.isFinite(Number(raw.dailyGoal)) && Number(raw.dailyGoal) >= 5
        ? Math.min(100, Number(raw.dailyGoal))
        : 20;
    base.streakDays =
      Number.isFinite(Number(raw.streakDays)) && Number(raw.streakDays) >= 0
        ? Number(raw.streakDays)
        : 0;
    base.lastStudyDate = typeof raw.lastStudyDate === "string" ? raw.lastStudyDate : null;
    base.dailyCounts =
      raw.dailyCounts && typeof raw.dailyCounts === "object" && !Array.isArray(raw.dailyCounts)
        ? raw.dailyCounts
        : {};
    base.history = Array.isArray(raw.history)
      ? raw.history.filter((item) => item && typeof item === "object" && Number.isFinite(item.totalQuestions))
      : [];
    base.mistakes =
      raw.mistakes && typeof raw.mistakes === "object" && !Array.isArray(raw.mistakes)
        ? raw.mistakes
        : {};
    base.lessonsCompleted = Array.isArray(raw.lessonsCompleted)
      ? raw.lessonsCompleted.filter((id) => typeof id === "string")
      : [];
    base.bookmarks = Array.isArray(raw.bookmarks)
      ? Array.from(new Set(raw.bookmarks.filter((id) => typeof id === "string")))
      : [];
    base.flaggedQuestions = Array.isArray(raw.flaggedQuestions)
      ? Array.from(new Set(raw.flaggedQuestions.filter((id) => typeof id === "string")))
      : [];
    base.vocabularyStats =
      raw.vocabularyStats && typeof raw.vocabularyStats === "object" && !Array.isArray(raw.vocabularyStats)
        ? raw.vocabularyStats
        : {};
    base.libraryActivity =
      raw.libraryActivity && typeof raw.libraryActivity === "object" && !Array.isArray(raw.libraryActivity)
        ? {
            openedResources: Array.isArray(raw.libraryActivity.openedResources)
              ? Array.from(new Set(raw.libraryActivity.openedResources.filter((id) => typeof id === "string")))
              : [],
            completedTopics: Array.isArray(raw.libraryActivity.completedTopics)
              ? Array.from(new Set(raw.libraryActivity.completedTopics.filter((id) => typeof id === "string")))
              : [],
            practiceSessions: Math.max(0, Number(raw.libraryActivity.practiceSessions) || 0),
            questionsAnswered: Math.max(0, Number(raw.libraryActivity.questionsAnswered) || 0),
            questionsCorrect: Math.max(0, Number(raw.libraryActivity.questionsCorrect) || 0),
            conversationsPracticed: Math.max(0, Number(raw.libraryActivity.conversationsPracticed) || 0),
            lastResourceId: typeof raw.libraryActivity.lastResourceId === "string" ? raw.libraryActivity.lastResourceId : "",
            lastTopicId: typeof raw.libraryActivity.lastTopicId === "string" ? raw.libraryActivity.lastTopicId : ""
          }
        : { ...DEFAULT_PROGRESS.libraryActivity };
    base.lastActivity =
      raw.lastActivity && typeof raw.lastActivity === "object" ? raw.lastActivity : null;
    base.masteredMistakesCount = Number.isFinite(Number(raw.masteredMistakesCount))
      ? Number(raw.masteredMistakesCount)
      : 0;
    return base;
  }

  function normalizeDisplayName(rawName) {
    const collapsed = String(rawName || "").trim().replace(/\s+/g, " ");
    if (!collapsed) return "";
    return collapsed
      .split(" ")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(" ");
  }

  function getStudentId(rawName) {
    return String(rawName || "").trim().replace(/\s+/g, " ").toLowerCase();
  }

  function getProfilesMap() {
    const stored = safeParse(localStorage.getItem(KEYS.PROFILES), null);
    if (stored && typeof stored === "object" && !Array.isArray(stored)) {
      return stored;
    }
    // Non-destructive migration of legacy single-profile progress if present
    const map = {};
    const legacy = safeParse(localStorage.getItem(KEYS.PROGRESS), null);
    if (legacy && typeof legacy === "object") {
      map["thomas"] = sanitizeProgress(legacy);
      safeSave(KEYS.PROFILES, map);
    }
    return map;
  }

  function getCurrentStudentId() {
    const user = getUser();
    if (!user) return "";
    return user.studentId || getStudentId(user.username);
  }

  function getProgress() {
    const studentId = getCurrentStudentId();
    if (!studentId) return sanitizeProgress(null);
    const profiles = getProfilesMap();
    return sanitizeProgress(profiles[studentId] || null);
  }

  function saveProgress(progress) {
    const studentId = getCurrentStudentId();
    if (!studentId) return;
    const profiles = getProfilesMap();
    profiles[studentId] = sanitizeProgress(progress);
    safeSave(KEYS.PROFILES, profiles);
  }

  function getLocalDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function getYesterdayKey(date = new Date()) {
    const prev = new Date(date);
    prev.setDate(prev.getDate() - 1);
    return getLocalDateKey(prev);
  }

  function touchStreak(progress, questionsAdded = 0) {
    const today = getLocalDateKey();
    const yesterday = getYesterdayKey();

    if (progress.lastStudyDate !== today) {
      if (progress.lastStudyDate === yesterday) {
        progress.streakDays += 1;
      } else {
        progress.streakDays = 1;
      }
      progress.lastStudyDate = today;
    }

    const prevCount = Number(progress.dailyCounts[today]) || 0;
    progress.dailyCounts[today] = prevCount + questionsAdded;
  }

  // Browser-local session identification (no backend database)
  function getUser() {
    const user = safeParse(localStorage.getItem(KEYS.USER), null);
    if (!user || typeof user.username !== "string" || !user.username.trim()) return null;
    if (user.expiresAt) {
      const expiresAt = Date.parse(user.expiresAt);
      if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
        localStorage.removeItem(KEYS.USER);
        return null;
      }
    }
    const displayName = normalizeDisplayName(user.username);
    const studentId = user.studentId || getStudentId(displayName);
    return { ...user, username: displayName, studentId };
  }

  function setUser(fullName) {
    const displayName = normalizeDisplayName(fullName);
    const studentId = getStudentId(displayName);
    if (!studentId) return null;

    const profiles = getProfilesMap();
    if (!profiles[studentId]) {
      profiles[studentId] = sanitizeProgress(null);
      safeSave(KEYS.PROFILES, profiles);
    }

    const sessionUser = {
      username: displayName,
      studentId,
      authType: "shared-class-password",
      loggedInAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString()
    };
    safeSave(KEYS.USER, sessionUser);
    return sessionUser;
  }

  function clearUser() {
    // Only clears active session; per-student history in KEYS.PROFILES stays preserved
    localStorage.removeItem(KEYS.USER);
  }

  function requireAuth(loginPath = "../index.html") {
    const user = getUser();
    if (!user) {
      const inPages = /\/pages\//i.test(window.location.pathname);
      const currentPath = `${inPages ? "pages/" : ""}${window.location.pathname.split("/").pop() || "dashboard.html"}${window.location.search}${window.location.hash}`;
      const safeReturnTo = /^[-a-z0-9_/\.]+\.html(?:[?#].*)?$/i.test(currentPath)
        ? currentPath.replace(/^\.\//, "")
        : "pages/dashboard.html";
      const separator = loginPath.includes("?") ? "&" : "?";
      window.location.href = `${loginPath}${separator}returnTo=${encodeURIComponent(safeReturnTo)}`;
      return null;
    }
    return user;
  }

  function setDailyGoal(goal) {
    const parsed = Number(goal);
    if (!Number.isFinite(parsed) || parsed < 5 || parsed > 100) return getProgress();
    const progress = getProgress();
    progress.dailyGoal = Math.round(parsed);
    saveProgress(progress);
    return progress;
  }

  function toggleLessonCompleted(lessonId, topicTitle) {
    const progress = getProgress();
    const idx = progress.lessonsCompleted.indexOf(lessonId);
    let completed = false;
    if (idx === -1) {
      progress.lessonsCompleted.push(lessonId);
      progress.xp += 15;
      touchStreak(progress, 0);
      completed = true;
    } else {
      progress.lessonsCompleted.splice(idx, 1);
      progress.xp = Math.max(0, progress.xp - 15);
    }
    progress.lastActivity = {
      type: "lesson",
      id: lessonId,
      label: topicTitle || lessonId,
      href: `grammar.html?lesson=${encodeURIComponent(lessonId)}`,
      at: new Date().toISOString()
    };
    saveProgress(progress);
    return { completed, progress };
  }

  function setLastActivity(activity) {
    const progress = getProgress();
    progress.lastActivity = {
      ...activity,
      at: new Date().toISOString()
    };
    saveProgress(progress);
  }

  function recordLibraryActivity({ resourceId, topicId, type = "opened", correct = null } = {}) {
    const progress = getProgress();
    const activity = progress.libraryActivity || { ...DEFAULT_PROGRESS.libraryActivity };
    if (resourceId && !activity.openedResources.includes(resourceId)) activity.openedResources.push(resourceId);
    if (resourceId) activity.lastResourceId = resourceId;
    if (topicId) activity.lastTopicId = topicId;
    if (topicId && type === "topic-complete" && !activity.completedTopics.includes(topicId)) {
      activity.completedTopics.push(topicId);
    }
    if (type === "practice-start") activity.practiceSessions += 1;
    if (type === "question-answer") {
      activity.questionsAnswered += 1;
      if (correct === true) activity.questionsCorrect += 1;
    }
    if (type === "conversation-practice") activity.conversationsPracticed += 1;
    progress.libraryActivity = activity;
    progress.lastActivity = {
      type: "library",
      id: resourceId || topicId || "study-library",
      label: resourceId || topicId || "Study Library",
      href: "library.html",
      at: new Date().toISOString()
    };
    saveProgress(progress);
    return progress;
  }

  function recordVocabularyReview(entryId, correct) {
    if (!entryId) return getProgress();
    const progress = getProgress();
    const existing = progress.vocabularyStats[entryId] || { studied: 0, correct: 0, incorrect: 0 };
    existing.studied += 1;
    if (correct) existing.correct += 1;
    else existing.incorrect += 1;
    existing.lastStudiedAt = new Date().toISOString();
    progress.vocabularyStats[entryId] = existing;
    progress.xp += correct ? 10 : 2;
    touchStreak(progress, 1);
    progress.lastActivity = {
      type: "vocabulary",
      id: entryId,
      label: "Vocabulary Learning Center",
      href: "vocabulary.html",
      at: new Date().toISOString()
    };
    saveProgress(progress);
    return progress;
  }

  function getVocabularyStats() {
    return getProgress().vocabularyStats || {};
  }

  // Save completed quiz + update mistakes with repeat-practice mastery (requires 2 correct retries)
  function recordQuizAttempt(attempt) {
    const progress = getProgress();
    const answeredCount = attempt.correctCount + attempt.incorrectCount;
    const xpEarned =
      attempt.correctCount * 10 +
      (attempt.percentage >= 80 ? 25 : attempt.percentage >= 50 ? 10 : 5);

    const record = {
      id: `quiz_${Date.now()}`,
      quizName: attempt.quizName,
      subject: attempt.subject,
      mode: attempt.mode,
      date: new Date().toISOString(),
      totalQuestions: attempt.totalQuestions,
      correctCount: attempt.correctCount,
      incorrectCount: attempt.incorrectCount,
      unansweredCount: attempt.unansweredCount,
      percentage: attempt.percentage,
      timeSpentSeconds: attempt.timeSpentSeconds,
      questionIds: attempt.questionIds || [],
      incorrectQuestionIds: attempt.incorrectQuestionIds || [],
      xpEarned
    };

    progress.history.unshift(record);
    progress.history = progress.history.slice(0, 50);
    progress.xp += xpEarned;
    touchStreak(progress, answeredCount);

    // Track mistakes: wrong answer resets masteryCount to 0
    (attempt.incorrectQuestionIds || []).forEach((qId) => {
      const existing = progress.mistakes[qId];
      progress.mistakes[qId] = {
        questionId: qId,
        wrongCount: (existing ? existing.wrongCount : 0) + 1,
        masteryCount: 0,
        lastMissedAt: new Date().toISOString()
      };
    });

    // If a previously missed question is answered right during mistake-retry (or any quiz), increment masteryCount (2 needed to clear)
    (attempt.correctQuestionIds || []).forEach((qId) => {
      const existing = progress.mistakes[qId];
      if (!existing) return;
      const nextMastery = (existing.masteryCount || 0) + 1;
      if (nextMastery >= 2) {
        delete progress.mistakes[qId];
        progress.masteredMistakesCount = (progress.masteredMistakesCount || 0) + 1;
      } else {
        existing.masteryCount = nextMastery;
      }
    });

    progress.lastActivity = {
      type: "quiz",
      label: attempt.quizName,
      href: attempt.resumeHref || "quiz.html",
      at: new Date().toISOString()
    };

    saveProgress(progress);
    return { record, progress };
  }

  function removeMistakeManually(questionId) {
    const progress = getProgress();
    if (progress.mistakes[questionId]) {
      delete progress.mistakes[questionId];
      progress.masteredMistakesCount = (progress.masteredMistakesCount || 0) + 1;
      saveProgress(progress);
    }
    return progress;
  }

  function resetAllProgress() {
    const studentId = getCurrentStudentId();
    if (!studentId) return sanitizeProgress(null);
    const profiles = getProfilesMap();
    profiles[studentId] = sanitizeProgress(null);
    safeSave(KEYS.PROFILES, profiles);
    return profiles[studentId];
  }

  // Theme preference ("light" | "dark")
  function getTheme() {
    try {
      const saved = localStorage.getItem(KEYS.THEME);
      return saved === "light" ? "light" : "dark";
    } catch (e) {
      return "dark";
    }
  }

  function applyTheme(theme) {
    const valid = theme === "dark" ? "dark" : "light";
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.setAttribute("data-theme", valid);
    }
    return valid;
  }

  function setTheme(theme) {
    const valid = applyTheme(theme);
    try {
      localStorage.setItem(KEYS.THEME, valid);
    } catch (e) {
      // Ignore storage errors
    }
    return valid;
  }

  function toggleTheme() {
    return setTheme(getTheme() === "dark" ? "light" : "dark");
  }

  // Adjustable reading text size ("small" | "normal" | "large")
  function getReadingSize() {
    try {
      const saved = localStorage.getItem(KEYS.FONT_SIZE);
      return ["small", "normal", "large"].includes(saved) ? saved : "normal";
    } catch (e) {
      return "normal";
    }
  }

  function applyReadingSize(size) {
    const valid = ["small", "normal", "large"].includes(size) ? size : "normal";
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.setAttribute("data-reading-size", valid);
    }
    return valid;
  }

  function setReadingSize(size) {
    const valid = applyReadingSize(size);
    try {
      localStorage.setItem(KEYS.FONT_SIZE, valid);
    } catch (e) {
      // Ignore storage errors
    }
    return valid;
  }

  function resetReadingSize() {
    return setReadingSize("normal");
  }

  // Question bookmarks
  function getBookmarks() {
    return getProgress().bookmarks;
  }

  function isBookmarked(questionId) {
    if (!questionId) return false;
    return getProgress().bookmarks.includes(questionId);
  }

  function toggleBookmark(questionId) {
    if (!questionId) return { bookmarked: false, bookmarks: getBookmarks() };
    const progress = getProgress();
    const idx = progress.bookmarks.indexOf(questionId);
    let bookmarked = false;
    if (idx === -1) {
      progress.bookmarks.unshift(questionId);
      bookmarked = true;
    } else {
      progress.bookmarks.splice(idx, 1);
      bookmarked = false;
    }
    saveProgress(progress);
    return { bookmarked, bookmarks: progress.bookmarks };
  }

  function getFlaggedQuestions() {
    return getProgress().flaggedQuestions;
  }

  function isFlagged(questionId) {
    return Boolean(questionId) && getFlaggedQuestions().includes(questionId);
  }

  function toggleFlag(questionId) {
    if (!questionId) return { flagged: false, flaggedQuestions: getFlaggedQuestions() };
    const progress = getProgress();
    const idx = progress.flaggedQuestions.indexOf(questionId);
    let flagged = false;
    if (idx === -1) {
      progress.flaggedQuestions.unshift(questionId);
      flagged = true;
    } else {
      progress.flaggedQuestions.splice(idx, 1);
    }
    saveProgress(progress);
    return { flagged, flaggedQuestions: progress.flaggedQuestions };
  }

  // Feedback / Issue reports (frontend localStorage persistence)
  function getFeedbackList() {
    const parsed = safeParse(localStorage.getItem(KEYS.FEEDBACK), []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function addFeedback({ category, questionId = "", questionText = "", message }) {
    const list = getFeedbackList();
    const entry = {
      id: `fb_${Date.now()}`,
      category: String(category || "Other feedback"),
      questionId: String(questionId || "").trim(),
      questionText: String(questionText || "").trim(),
      message: String(message || "").trim(),
      createdAt: new Date().toISOString()
    };
    list.unshift(entry);
    safeSave(KEYS.FEEDBACK, list.slice(0, 50));
    return entry;
  }

  function clearFeedbackHistory() {
    try {
      localStorage.removeItem(KEYS.FEEDBACK);
    } catch (e) {
      // Ignore storage errors
    }
    return [];
  }

  // Apply persisted appearance preferences immediately
  applyTheme(getTheme());
  applyReadingSize(getReadingSize());

  function computeAnalytics(allQuestions = []) {
    const progress = getProgress();
    const todayKey = getLocalDateKey();
    const todayQuestions = Number(progress.dailyCounts[todayKey]) || 0;

    // Effective streak: reset display to 0 if last study date was neither today nor yesterday
    const yesterdayKey = getYesterdayKey();
    const effectiveStreak =
      progress.lastStudyDate === todayKey || progress.lastStudyDate === yesterdayKey
        ? progress.streakDays
        : 0;

    const totalQuizzes = progress.history.length;
    const totalCorrect = progress.history.reduce((s, h) => s + (h.correctCount || 0), 0);
    const totalIncorrect = progress.history.reduce((s, h) => s + (h.incorrectCount || 0), 0);
    const totalAnswered = totalCorrect + totalIncorrect;
    const overallAccuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
    const bestScore = totalQuizzes > 0 ? Math.max(...progress.history.map((h) => h.percentage)) : 0;

    // Topic breakdown using mistake counts + subject history
    const questionTopicMap = new Map();
    allQuestions.forEach((q) => questionTopicMap.set(q.id, q.topic || q.category));

    const topicStats = {};
    progress.history.forEach((h) => {
      const key = h.subject || "General";
      if (key === "Mixed Topics" || key === "Full 105-Question Self-Test" || key === "Mistake Review") {
        return;
      }
      if (!topicStats[key]) {
        topicStats[key] = { topic: key, attempts: 0, bestPercentage: 0, totalCorrect: 0, totalAnswered: 0 };
      }
      topicStats[key].attempts += 1;
      topicStats[key].bestPercentage = Math.max(topicStats[key].bestPercentage, h.percentage);
      topicStats[key].totalCorrect += h.correctCount || 0;
      topicStats[key].totalAnswered += (h.correctCount || 0) + (h.incorrectCount || 0);
    });

    const mistakeTopicCounts = {};
    Object.keys(progress.mistakes).forEach((qId) => {
      const topic = questionTopicMap.get(qId) || "Other";
      mistakeTopicCounts[topic] = (mistakeTopicCounts[topic] || 0) + 1;
    });

    const topicsList = Object.values(topicStats).map((t) => ({
      ...t,
      accuracy: t.totalAnswered > 0 ? Math.round((t.totalCorrect / t.totalAnswered) * 100) : t.bestPercentage,
      activeMistakes: mistakeTopicCounts[t.topic] || 0
    }));

    const topicsMastered = topicsList.filter((t) => t.accuracy >= 80 && t.activeMistakes === 0);
    const weakTopics = topicsList
      .filter((t) => t.accuracy < 75 || t.activeMistakes > 0)
      .sort((a, b) => a.accuracy - b.accuracy || b.activeMistakes - a.activeMistakes);

    // Also include any topic that has active mistakes even if only missed in mixed/full exams
    Object.entries(mistakeTopicCounts).forEach(([topic, count]) => {
      if (!weakTopics.some((w) => w.topic === topic)) {
        weakTopics.push({
          topic,
          attempts: 0,
          accuracy: 0,
          activeMistakes: count
        });
      }
    });

    const unlockedBadges = BADGES.map((badge) => ({
      ...badge,
      unlocked: badge.check(progress)
    }));

    return {
      progress,
      todayQuestions,
      effectiveStreak,
      totalQuizzes,
      totalCorrect,
      totalIncorrect,
      totalAnswered,
      overallAccuracy,
      bestScore,
      topicsMastered,
      weakTopics,
      unlockedBadges,
      mistakeCount: Object.keys(progress.mistakes).length
    };
  }

  return {
    getUser,
    setUser,
    clearUser,
    normalizeDisplayName,
    getStudentId,
    requireAuth,
    getProgress,
    setDailyGoal,
    toggleLessonCompleted,
    setLastActivity,
    recordLibraryActivity,
    recordVocabularyReview,
    getVocabularyStats,
    recordQuizAttempt,
    removeMistakeManually,
    resetAllProgress,
    computeAnalytics,
    getTheme,
    setTheme,
    toggleTheme,
    applyTheme,
    getReadingSize,
    setReadingSize,
    resetReadingSize,
    applyReadingSize,
    getBookmarks,
    isBookmarked,
    toggleBookmark,
    getFlaggedQuestions,
    isFlagged,
    toggleFlag,
    getFeedbackList,
    addFeedback,
    clearFeedbackHistory
  };
})();
