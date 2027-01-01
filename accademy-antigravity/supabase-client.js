const SUPABASE_URL = "https://aghlicpechtajpfvesqz.supabase.co";
const SUPABASE_KEY = "sb_publishable_V85KszeKI6nKOSv1d5bhXA_TuUeV6Fi";

window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

window.TUBA_DB = {
  isConfigured: Boolean(window.sb && SUPABASE_URL && SUPABASE_KEY),

  async pushAdmission(data) {
    if (!window.sb) return { error: "Supabase not initialized" };
    try {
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

      const { data: result, error } = await window.sb
        .from("admissions")
        .insert([payload])
        .select();

      if (error) {
        console.error("Supabase admission insert error:", error);
        return { error };
      }
      return { data: result };
    } catch (err) {
      console.error("pushAdmission exception:", err);
      return { error: err };
    }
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
  }
};
