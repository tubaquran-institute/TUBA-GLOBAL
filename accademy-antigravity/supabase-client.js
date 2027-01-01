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
  }
};
