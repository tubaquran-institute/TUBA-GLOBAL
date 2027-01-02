/* Shared syllabus & master progress data for TUBA Global Quranic Institute */
(function (global) {
  const SYLLABUS_CONFIG_KEY = "tuba_syllabus_config";
  const MASTER_PROGRESS_KEY = "tuba_master_progress";

  // Standard 15-line Madani Mushaf: 30 Juz, 604 pages total
  // Juz 1 = 21 pages (1-21), Juz 2..29 = 20 pages each (22-581), Juz 30 = 23 pages (582-604)
  const JUZ_PAGE_COUNTS = [
    21, 20, 20, 20, 20, 20, 20, 20, 20, 20,
    20, 20, 20, 20, 20, 20, 20, 20, 20, 20,
    20, 20, 20, 20, 20, 20, 20, 20, 20, 23
  ];
  const TOTAL_MUSHAF_PAGES = 604;

  function getJuzPageRange(juzNum) {
    const idx = Number(juzNum) - 1;
    let start = 1;
    for (let i = 0; i < idx; i++) start += JUZ_PAGE_COUNTS[i];
    const count = JUZ_PAGE_COUNTS[idx] || 20;
    return { juz: Number(juzNum), start, end: start + count - 1, count };
  }

  const DEFAULT_KEY_SURAHS = [
    { id: 1, name: "As-Sajdah", arabic: "السَّجْدَة", ayahs: 30 },
    { id: 2, name: "Ya-Sin", arabic: "يس", ayahs: 83 },
    { id: 3, name: "Ad-Dukhan", arabic: "الدُّخَان", ayahs: 59 },
    { id: 4, name: "Al-Fatihah", arabic: "الْفَاتِحَة", ayahs: 7 },
    { id: 5, name: "Ar-Rahman", arabic: "الرَّحْمَٰن", ayahs: 78 },
    { id: 6, name: "Al-Waqi'ah", arabic: "الْوَاقِعَة", ayahs: 96 },
    { id: 7, name: "Al-Mulk", arabic: "الْمُلْك", ayahs: 30 },
    { id: 8, name: "Ad-Duha", arabic: "الضُّحَى", ayahs: 11 },
    { id: 9, name: "Ash-Sharh", arabic: "الشَّرْح", ayahs: 8 },
    { id: 10, name: "At-Tin", arabic: "التِّين", ayahs: 8 },
    { id: 11, name: "Al-Alaq", arabic: "الْعَلَق", ayahs: 19 },
    { id: 12, name: "Al-Qadr", arabic: "الْقَدْر", ayahs: 5 },
    { id: 13, name: "Al-Bayyinah", arabic: "الْبَيِّنَة", ayahs: 8 },
    { id: 14, name: "Az-Zalzalah", arabic: "الزَّلْزَلَة", ayahs: 8 },
    { id: 15, name: "Al-Adiyat", arabic: "الْعَادِيَات", ayahs: 11 },
    { id: 16, name: "Al-Qari'ah", arabic: "الْقَارِعَة", ayahs: 11 },
    { id: 17, name: "At-Takathur", arabic: "التَّكَاثُر", ayahs: 8 },
    { id: 18, name: "Al-Asr", arabic: "الْعَصْر", ayahs: 3 },
    { id: 19, name: "Al-Humazah", arabic: "الْهُمَزَة", ayahs: 9 },
    { id: 20, name: "Al-Fil", arabic: "الْفِيل", ayahs: 5 },
    { id: 21, name: "Quraysh", arabic: "قُرَيْش", ayahs: 4 },
    { id: 22, name: "Al-Ma'un", arabic: "الْمَاعُون", ayahs: 7 },
    { id: 23, name: "Al-Kawthar", arabic: "الْكَوْثَر", ayahs: 3 },
    { id: 24, name: "Al-Kafirun", arabic: "الْكَافِرُون", ayahs: 6 },
    { id: 25, name: "An-Nasr", arabic: "النَّصْر", ayahs: 3 },
    { id: 26, name: "Al-Masad", arabic: "الْمَسَد", ayahs: 5 },
    { id: 27, name: "Al-Ikhlas", arabic: "الْإِخْلَاص", ayahs: 4 },
    { id: 28, name: "Al-Falaq", arabic: "الْفَلَق", ayahs: 5 },
    { id: 29, name: "An-Nas", arabic: "النَّاس", ayahs: 6 }
  ];

  const DEFAULT_READING_LESSONS = [
    "1. Arabic Alphabets (Mufradat)",
    "2. Joining Letters (Murakkabat)",
    "3. Harakat (Fatha, Kasra, Damma)",
    "4. Tanween (Double Harakat)",
    "5. Madd Letters (Alif, Waw, Ya)",
    "6. Sukoon & Jazm",
    "7. Tashdeed (Shaddah)",
    "8. Simple Qur'an Reading Practice"
  ];

  const DEFAULT_TAJWEED_TOPICS = [
    "1. Makharij al-Huruf (Articulation)",
    "2. Ghunnah & Nasalization",
    "3. Noon Sakinah & Tanween",
    "4. Meem Sakinah Rules",
    "5. Qalqalah (Echo Letters)",
    "6. Rules of Madd (Elongation)",
    "7. Waqf & Ibtida (Stopping Rules)",
    "8. Guided Surah Recitation"
  ];

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getSyllabusConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(SYLLABUS_CONFIG_KEY));
      if (saved && typeof saved === "object") {
        return {
          readingLessons: Array.isArray(saved.readingLessons) && saved.readingLessons.length
            ? saved.readingLessons : clone(DEFAULT_READING_LESSONS),
          tajweedTopics: Array.isArray(saved.tajweedTopics) && saved.tajweedTopics.length
            ? saved.tajweedTopics : clone(DEFAULT_TAJWEED_TOPICS),
          keySurahs: Array.isArray(saved.keySurahs) && saved.keySurahs.length
            ? saved.keySurahs : clone(DEFAULT_KEY_SURAHS)
        };
      }
    } catch {}
    return {
      readingLessons: clone(DEFAULT_READING_LESSONS),
      tajweedTopics: clone(DEFAULT_TAJWEED_TOPICS),
      keySurahs: clone(DEFAULT_KEY_SURAHS)
    };
  }

  function saveSyllabusConfig(cfg) {
    localStorage.setItem(SYLLABUS_CONFIG_KEY, JSON.stringify(cfg));
    if (global.TUBA_DB && typeof global.TUBA_DB.pushSiteConfig === "function") {
      global.TUBA_DB.pushSiteConfig(null, cfg);
    }
  }

  function resetSyllabusConfig() {
    localStorage.removeItem(SYLLABUS_CONFIG_KEY);
    if (global.TUBA_DB && typeof global.TUBA_DB.pushSiteConfig === "function") {
      global.TUBA_DB.pushSiteConfig(null, {
        readingLessons: clone(DEFAULT_READING_LESSONS),
        tajweedTopics: clone(DEFAULT_TAJWEED_TOPICS),
        keySurahs: clone(DEFAULT_KEY_SURAHS)
      });
    }
  }

  function getCourseType(courseName) {
    const c = (courseName || "").toLowerCase();
    if (/key surah/.test(c)) return "key_surah";
    if (/complete|hifz|memorization/.test(c)) return "complete_hifz";
    if (/tajweed/.test(c)) return "tajweed";
    return "reading";
  }

  function getAllMasterProgress() {
    try {
      const parsed = JSON.parse(localStorage.getItem(MASTER_PROGRESS_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function getStudentProgress(studentCode) {
    const code = (studentCode || "").trim().toUpperCase();
    const all = getAllMasterProgress();
    const existing = all[code] || {};
    return {
      lessonStatus: existing.lessonStatus && typeof existing.lessonStatus === "object" ? existing.lessonStatus : {},
      juzPages: existing.juzPages && typeof existing.juzPages === "object" ? existing.juzPages : {},
      keySurahAyahs: existing.keySurahAyahs && typeof existing.keySurahAyahs === "object" ? existing.keySurahAyahs : {},
      updatedAt: existing.updatedAt || ""
    };
  }

  function saveStudentProgress(studentCode, progressObj) {
    const code = (studentCode || "").trim().toUpperCase();
    if (!code) return;
    const all = getAllMasterProgress();
    const record = {
      lessonStatus: progressObj.lessonStatus || {},
      juzPages: progressObj.juzPages || {},
      keySurahAyahs: progressObj.keySurahAyahs || {},
      updatedAt: new Date().toISOString()
    };
    all[code] = record;
    localStorage.setItem(MASTER_PROGRESS_KEY, JSON.stringify(all));
    if (global.TUBA_DB && typeof global.TUBA_DB.pushMasterProgress === "function") {
      global.TUBA_DB.pushMasterProgress(code, record);
    }
  }

  function getCompletedPagesCount(progress) {
    let total = 0;
    for (let j = 1; j <= 30; j++) {
      const arr = progress.juzPages[String(j)];
      if (Array.isArray(arr)) total += arr.length;
    }
    return total;
  }

  function getCompletedJuzCount(progress) {
    let done = 0;
    for (let j = 1; j <= 30; j++) {
      const range = getJuzPageRange(j);
      const arr = progress.juzPages[String(j)];
      if (Array.isArray(arr) && arr.length >= range.count) done += 1;
    }
    return done;
  }

  function computeStudentProgressStats(courseName, studentCode) {
    const type = getCourseType(courseName);
    const cfg = getSyllabusConfig();
    const prog = getStudentProgress(studentCode);

    if (type === "key_surah") {
      const surahs = cfg.keySurahs;
      const totalAyahs = surahs.reduce((sum, s) => sum + (Number(s.ayahs) || 0), 0);
      let doneAyahs = 0;
      let doneSurahs = 0;
      surahs.forEach((s) => {
        const maxA = Number(s.ayahs) || 0;
        const val = Math.min(maxA, Math.max(0, Number(prog.keySurahAyahs[String(s.id)] || 0)));
        doneAyahs += val;
        if (maxA > 0 && val >= maxA) doneSurahs += 1;
      });
      const pct = totalAyahs > 0 ? Math.round((doneAyahs / totalAyahs) * 100) : 0;
      return {
        type,
        pct,
        doneSurahs,
        totalSurahs: surahs.length,
        doneAyahs,
        totalAyahs,
        label: `${doneSurahs} / ${surahs.length} Surahs · ${doneAyahs} / ${totalAyahs} Ayahs`
      };
    }

    if (type === "complete_hifz") {
      const donePages = Math.min(TOTAL_MUSHAF_PAGES, getCompletedPagesCount(prog));
      const doneJuz = getCompletedJuzCount(prog);
      const pct = Math.round((donePages / TOTAL_MUSHAF_PAGES) * 100);
      return {
        type,
        pct,
        doneJuz,
        totalJuz: 30,
        donePages,
        totalPages: TOTAL_MUSHAF_PAGES,
        label: `${doneJuz} / 30 Juz · ${donePages} / ${TOTAL_MUSHAF_PAGES} Pages`
      };
    }

    const list = type === "tajweed" ? cfg.tajweedTopics : cfg.readingLessons;
    const total = list.length;
    let completed = 0;
    let inProgress = 0;
    list.forEach((_, idx) => {
      const st = prog.lessonStatus[String(idx)] || "not_started";
      if (st === "completed") completed += 1;
      else if (st === "in_progress") inProgress += 1;
    });
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return {
      type,
      pct,
      completed,
      inProgress,
      total,
      label: `${completed} / ${total} ${type === "tajweed" ? "Topics" : "Lessons"} completed`
    };
  }

  function formatSurahOption(s) {
    return `${s.id}. ${s.name} – ${s.arabic}`;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  global.TUBA_SYLLABUS = {
    SYLLABUS_CONFIG_KEY,
    MASTER_PROGRESS_KEY,
    JUZ_PAGE_COUNTS,
    TOTAL_MUSHAF_PAGES,
    DEFAULT_KEY_SURAHS,
    DEFAULT_READING_LESSONS,
    DEFAULT_TAJWEED_TOPICS,
    getJuzPageRange,
    getSyllabusConfig,
    saveSyllabusConfig,
    resetSyllabusConfig,
    getCourseType,
    getAllMasterProgress,
    getStudentProgress,
    saveStudentProgress,
    computeStudentProgressStats,
    formatSurahOption,
    escapeHtml
  };
})(window);
