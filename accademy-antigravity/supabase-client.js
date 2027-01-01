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
  }
};
