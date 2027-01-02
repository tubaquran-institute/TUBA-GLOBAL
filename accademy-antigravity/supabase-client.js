const SUPABASE_URL = "https://aghlicpechtajpfvesqz.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFnaGxpY3BlY2h0YWpwZnZlc3F6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg3ODkxNjUsImV4cCI6MjExNDM2NTE2NX0.YRNUjfQAuuG5C8CNks4WEzf8bL_ks-rxPYM9MPoA6cI";

window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

window.TUBA_DB = {
  isConfigured: Boolean(window.sb && SUPABASE_URL && SUPABASE_KEY),

  // Generic upsert helper (app.js വിളിക്കുന്ന ഫംഗ്ഷൻ)
  async upsertRow(table, row, onConflict) {
    if (!window.sb) return { error: "Supabase not initialized" };
    try {
      const options = onConflict ? { onConflict } : undefined;
      const { data, error } = await window.sb
        .from(table)
        .upsert([row], options)
        .select();

      if (error) {
        console.error(`Supabase upsertRow error (${table}):`, error);
        return { error };
      }
      return { data };
    } catch (err) {
      console.error(`upsertRow exception (${table}):`, err);
      return { error: err };
    }
  },

  async pushAdmission(data) {
    const payload = {
      student_code: data.studentCode,
      student_name: data.studentName,
      age_group: data.ageGroup || null,
      course: data.course,
      plan: data.plan || null,
      country: data.country || null,
      phone: data.phone,
      notes: data.notes || null,
      status: data.status || "Pending",
      assigned_tutor: data.assignedTutor || null,
      assigned_tutor_code: data.assignedTutorCode || null,
      meet_link: data.meetLink || null,
      meet_updated_at: data.meetUpdatedAt || null,
      tutor_note: data.tutorNote || null,
      password_hash: data.passwordHash || null,
      password_salt: data.passwordSalt || null,
      password_set_at: data.passwordSetAt || null,
      submitted_at: data.submittedAt || new Date().toISOString()
    };
    return this.upsertRow("admissions", payload, "student_code");
  },

  async syncSiteConfigToLocal() {
    if (!window.sb) return false;
    try {
      const { data, error } = await window.sb
        .from("site_config")
        .select("*")
        .eq("id", "main")
        .single();

      if (error || !data) return false;

      const cfg = {
        phone1: data.phone1 || "",
        phone2: data.phone2 || "",
        email: data.email || "",
        availability: data.availability || "",
        heroSubtitle: data.hero_subtitle || "",
        courses: Array.isArray(data.courses) ? data.courses : [],
        syllabus: data.syllabus || {}
      };
      localStorage.setItem("tuba_site_config", JSON.stringify(cfg));
      if (data.syllabus && typeof data.syllabus === "object" && Object.keys(data.syllabus).length) {
        localStorage.setItem("tuba_syllabus_config", JSON.stringify(data.syllabus));
      }
      return true;
    } catch (err) {
      console.error("syncSiteConfigToLocal error:", err);
      return false;
    }
  },

  async syncAdmissionsToLocal() {
    if (!window.sb) return false;
    try {
      const { data, error } = await window.sb
        .from("admissions")
        .select("*")
        .order("submitted_at", { ascending: false });

      if (error) {
        console.error("syncAdmissionsToLocal error:", error);
        return false;
      }

      const mapped = (data || []).map((row) => ({
        studentCode: row.student_code,
        studentName: row.student_name,
        ageGroup: row.age_group || "",
        course: row.course,
        plan: row.plan || "",
        country: row.country || "",
        phone: row.phone,
        notes: row.notes || "",
        status: row.status || "Pending",
        assignedTutor: row.assigned_tutor || "",
        assignedTutorCode: row.assigned_tutor_code || "",
        meetLink: row.meet_link || "",
        meetUpdatedAt: row.meet_updated_at || "",
        tutorNote: row.tutor_note || "",
        passwordHash: row.password_hash || undefined,
        passwordSalt: row.password_salt || undefined,
        passwordSetAt: row.password_set_at || undefined,
        submittedAt: row.submitted_at
      }));

      localStorage.setItem("tuba_trial_requests", JSON.stringify(mapped));
      return true;
    } catch (err) {
      console.error("syncAdmissionsToLocal exception:", err);
      return false;
    }
  },

  async syncTutorsToLocal() {
    if (!window.sb) return false;
    try {
      const { data, error } = await window.sb
        .from("tutors")
        .select("*");

      if (error) {
        console.error("syncTutorsToLocal error:", error);
        return false;
      }

      const mapped = (data || []).map((row) => ({
        code: row.code,
        name: row.name || "",
        phone: row.phone || "",
        specialization: row.specialization || "",
        languages: row.languages || "",
        passwordHash: row.password_hash || undefined,
        passwordSalt: row.password_salt || undefined,
        passwordSetAt: row.password_set_at || undefined
      }));

      localStorage.setItem("tuba_external_tutors", JSON.stringify(mapped));
      return true;
    } catch (err) {
      console.error("syncTutorsToLocal exception:", err);
      return false;
    }
  },

  async pushTutors(tutorsList) {
    if (!window.sb || !Array.isArray(tutorsList)) return { error: "Invalid data" };
    try {
      const rows = tutorsList
        .filter((t) => t.code && t.name)
        .map((t) => ({
          code: t.code,
          name: t.name,
          phone: t.phone || null,
          specialization: t.specialization || null,
          languages: t.languages || null,
          password_hash: t.passwordHash || null,
          password_salt: t.passwordSalt || null,
          password_set_at: t.passwordSetAt || null
        }));

      if (rows.length === 0) return { data: [] };

      const { data, error } = await window.sb
        .from("tutors")
        .upsert(rows, { onConflict: "code" })
        .select();

      if (error) {
        console.error("pushTutors error:", error);
        return { error };
      }
      return { data };
    } catch (err) {
      console.error("pushTutors exception:", err);
      return { error: err };
    }
  },

  async deleteTutor(code) {
    if (!window.sb || !code) return { error: "Missing code" };
    try {
      const { error } = await window.sb
        .from("tutors")
        .delete()
        .eq("code", code);

      if (error) {
        console.error("deleteTutor error:", error);
        return { error };
      }
      return { ok: true };
    } catch (err) {
      console.error("deleteTutor exception:", err);
      return { error: err };
    }
  },
  async deleteAdmission(studentCode) {
    if (!window.sb || !studentCode) return { error: "Missing code" };
    try {
      const { error } = await window.sb
        .from("admissions")
        .delete()
        .eq("student_code", studentCode);
      if (error) {
        console.error("deleteAdmission error:", error);
        return { error };
      }
      return { ok: true };
    } catch (err) {
      console.error("deleteAdmission exception:", err);
      return { error: err };
    }
  },
  async pushQuiz(entry) {
    const id = `${entry.studentCode}_${entry.date}`;
    const payload = {
      id,
      student_code: entry.studentCode,
      student_name: entry.studentName || null,
      tutor_code: entry.tutorCode || null,
      quiz_date: entry.date,
      questions: entry.questions || [],
      published: Boolean(entry.published),
      published_at: entry.publishedAt || null,
      updated_at: entry.updatedAt || new Date().toISOString()
    };
    return this.upsertRow("quizzes", payload, "id");
  },

  async syncQuizzesToLocal() {
    if (!window.sb) return false;
    try {
      const { data, error } = await window.sb.from("quizzes").select("*");
      if (error) {
        console.error("syncQuizzesToLocal error:", error);
        return false;
      }
      const mapped = (data || []).map((row) => ({
        studentCode: row.student_code,
        studentName: row.student_name || "",
        tutorCode: row.tutor_code || "",
        date: row.quiz_date,
        questions: Array.isArray(row.questions) ? row.questions : [],
        published: Boolean(row.published),
        publishedAt: row.published_at || "",
        updatedAt: row.updated_at || ""
      }));
      localStorage.setItem("tuba_quizzes", JSON.stringify(mapped));
      return true;
    } catch (err) {
      console.error("syncQuizzesToLocal exception:", err);
      return false;
    }
  },

  async pushSiteConfig(cfg, syllabus) {
    if (!window.sb) return { error: "Supabase not initialized" };
    let currentCfg = cfg;
    if (!currentCfg) {
      try { currentCfg = JSON.parse(localStorage.getItem("tuba_site_config") || "{}"); } catch { currentCfg = {}; }
    }
    let currentSyl = syllabus;
    if (!currentSyl) {
      try { currentSyl = JSON.parse(localStorage.getItem("tuba_syllabus_config") || "{}"); } catch { currentSyl = {}; }
    }
    return this.upsertRow("site_config", {
      id: "main",
      phone1: currentCfg.phone1 || null,
      phone2: currentCfg.phone2 || null,
      email: currentCfg.email || null,
      availability: currentCfg.availability || null,
      hero_subtitle: currentCfg.heroSubtitle || null,
      courses: Array.isArray(currentCfg.courses) ? currentCfg.courses : [],
      syllabus: currentSyl && typeof currentSyl === "object" ? currentSyl : {},
      updated_at: new Date().toISOString()
    }, "id");
  },

  async clearAdmissions() {
    if (!window.sb) return { error: "Supabase not initialized" };
    try {
      const { error } = await window.sb.from("admissions").delete().neq("student_code", "");
      if (error) { console.error("clearAdmissions error:", error); return { error }; }
      return { ok: true };
    } catch (err) {
      console.error("clearAdmissions exception:", err);
      return { error: err };
    }
  },

  async pushAttendance(entry) {
    if (!entry || !entry.studentCode || !entry.date) return { error: "Missing fields" };
    return this.upsertRow("attendance", {
      student_code: entry.studentCode,
      student_name: entry.studentName || null,
      tutor_code: entry.tutorCode || null,
      tutor_name: entry.tutorName || null,
      date: entry.date,
      status: entry.status,
      created_at: entry.createdAt || new Date().toISOString(),
      updated_at: entry.updatedAt || new Date().toISOString()
    }, "student_code,date");
  },

  async syncAttendanceToLocal() {
    if (!window.sb) return false;
    try {
      const { data, error } = await window.sb.from("attendance").select("*").order("date", { ascending: false });
      if (error) { console.error("syncAttendanceToLocal error:", error); return false; }
      const mapped = (data || []).map((a) => ({
        studentCode: a.student_code,
        studentName: a.student_name || "",
        tutorCode: a.tutor_code || "",
        tutorName: a.tutor_name || "",
        date: a.date,
        status: a.status,
        createdAt: a.created_at,
        updatedAt: a.updated_at
      }));
      localStorage.setItem("tuba_attendance", JSON.stringify(mapped));
      return true;
    } catch (err) {
      console.error("syncAttendanceToLocal exception:", err);
      return false;
    }
  },

  async pushHifzLog(entry) {
    if (!entry || !entry.studentCode || !entry.date) return { error: "Missing fields" };
    return this.upsertRow("hifz_logs", {
      student_code: entry.studentCode,
      student_name: entry.studentName || null,
      course: entry.course || null,
      tutor_code: entry.tutorCode || null,
      tutor_name: entry.tutorName || null,
      date: entry.date,
      surah: entry.surah || null,
      sabaq: entry.sabaq || null,
      thakrar: entry.thakrar || null,
      murajaah: entry.murajaah || null,
      grade: entry.grade || null,
      created_at: entry.createdAt || new Date().toISOString(),
      updated_at: entry.updatedAt || new Date().toISOString()
    }, "student_code,date");
  },

  async syncHifzLogsToLocal() {
    if (!window.sb) return false;
    try {
      const { data, error } = await window.sb.from("hifz_logs").select("*").order("date", { ascending: false });
      if (error) { console.error("syncHifzLogsToLocal error:", error); return false; }
      const mapped = (data || []).map((h) => ({
        studentCode: h.student_code,
        studentName: h.student_name || "",
        course: h.course || "",
        tutorCode: h.tutor_code || "",
        tutorName: h.tutor_name || "",
        date: h.date,
        surah: h.surah || "",
        sabaq: h.sabaq || "",
        thakrar: h.thakrar || "",
        murajaah: h.murajaah || "",
        grade: h.grade || "",
        createdAt: h.created_at,
        updatedAt: h.updated_at
      }));
      localStorage.setItem("tuba_hifz_logs", JSON.stringify(mapped));
      return true;
    } catch (err) {
      console.error("syncHifzLogsToLocal exception:", err);
      return false;
    }
  },

  async pushMasterProgress(studentCode, prog) {
    if (!studentCode || !prog) return { error: "Missing fields" };
    return this.upsertRow("master_progress", {
      student_code: studentCode.trim().toUpperCase(),
      lesson_status: prog.lessonStatus || {},
      juz_pages: prog.juzPages || {},
      key_surah_ayahs: prog.keySurahAyahs || {},
      updated_at: new Date().toISOString()
    }, "student_code");
  },

  async syncMasterProgressToLocal() {
    if (!window.sb) return false;
    try {
      const { data, error } = await window.sb.from("master_progress").select("*");
      if (error) { console.error("syncMasterProgressToLocal error:", error); return false; }
      const map = {};
      (data || []).forEach((p) => {
        map[(p.student_code || "").toUpperCase()] = {
          lessonStatus: p.lesson_status || {},
          juzPages: p.juz_pages || {},
          keySurahAyahs: p.key_surah_ayahs || {},
          updatedAt: p.updated_at || ""
        };
      });
      localStorage.setItem("tuba_master_progress", JSON.stringify(map));
      return true;
    } catch (err) {
      console.error("syncMasterProgressToLocal exception:", err);
      return false;
    }
  },

  async pushQuizResult(res) {
    if (!res || !res.studentCode || !res.date) return { error: "Missing fields" };
    return this.upsertRow("quiz_results", {
      student_code: res.studentCode,
      date: res.date,
      answers: Array.isArray(res.answers) ? res.answers : [],
      score: Number(res.score) || 0,
      total: Number(res.total) || 0,
      submitted_at: res.submittedAt || new Date().toISOString()
    }, "student_code,date");
  },

  async syncQuizResultsToLocal() {
    if (!window.sb) return false;
    try {
      const { data, error } = await window.sb.from("quiz_results").select("*").order("date", { ascending: false });
      if (error) { console.error("syncQuizResultsToLocal error:", error); return false; }
      const mapped = (data || []).map((r) => ({
        studentCode: r.student_code,
        date: r.date,
        answers: Array.isArray(r.answers) ? r.answers : [],
        score: Number(r.score) || 0,
        total: Number(r.total) || 0,
        submittedAt: r.submitted_at || ""
      }));
      localStorage.setItem("tuba_quiz_results", JSON.stringify(mapped));
      return true;
    } catch (err) {
      console.error("syncQuizResultsToLocal exception:", err);
      return false;
    }
  },

  async pushMonthlyReport(rep) {
    if (!rep || !rep.studentCode || !rep.month) return { error: "Missing fields" };
    return this.upsertRow("monthly_reports", {
      student_code: rep.studentCode,
      student_name: rep.studentName || null,
      month: rep.month,
      accuracy: rep.accuracy || "Good",
      next_goal: rep.nextGoal || null,
      remark: rep.remark || null,
      updated_by: rep.updatedBy || null,
      updated_at: rep.updatedAt || new Date().toISOString()
    }, "student_code,month");
  },

  async syncMonthlyReportsToLocal() {
    if (!window.sb) return false;
    try {
      const { data, error } = await window.sb.from("monthly_reports").select("*").order("month", { ascending: false });
      if (error) { console.error("syncMonthlyReportsToLocal error:", error); return false; }
      const mapped = (data || []).map((r) => ({
        studentCode: r.student_code,
        studentName: r.student_name || "",
        month: r.month,
        accuracy: r.accuracy || "Good",
        nextGoal: r.next_goal || "",
        remark: r.remark || "",
        updatedBy: r.updated_by || "",
        updatedAt: r.updated_at || ""
      }));
      localStorage.setItem("tuba_monthly_reports", JSON.stringify(mapped));
      return true;
    } catch (err) {
      console.error("syncMonthlyReportsToLocal exception:", err);
      return false;
    }
  },

  async pushDuaLog(entry) {
    if (!entry || !entry.studentCode || !entry.date) return { error: "Missing fields" };
    return this.upsertRow("dua_logs", {
      student_code: entry.studentCode,
      date: entry.date,
      checked_at: entry.checkedAt || new Date().toISOString()
    }, "student_code,date");
  },

  async syncDuaLogsToLocal() {
    if (!window.sb) return false;
    try {
      const { data, error } = await window.sb.from("dua_logs").select("*").order("date", { ascending: false });
      if (error) { console.error("syncDuaLogsToLocal error:", error); return false; }
      const mapped = (data || []).map((d) => ({
        studentCode: d.student_code,
        date: d.date,
        checkedAt: d.checked_at || ""
      }));
      localStorage.setItem("tuba_dua_logs", JSON.stringify(mapped));
      return true;
    } catch (err) {
      console.error("syncDuaLogsToLocal exception:", err);
      return false;
    }
  },

  async syncAllDataToLocal() {
    if (!window.sb) return false;
    const results = await Promise.all([
      this.syncSiteConfigToLocal(),
      this.syncAdmissionsToLocal(),
      this.syncTutorsToLocal(),
      this.syncAttendanceToLocal(),
      this.syncHifzLogsToLocal(),
      this.syncMasterProgressToLocal(),
      this.syncQuizzesToLocal(),
      this.syncQuizResultsToLocal(),
      this.syncMonthlyReportsToLocal(),
      this.syncDuaLogsToLocal()
    ]);
    return results.some(Boolean);
  }
};
