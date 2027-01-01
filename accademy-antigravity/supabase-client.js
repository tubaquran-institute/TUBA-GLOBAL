/* ============================================================
 * TUBA Global Quranic Institute — Supabase Client Helper
 * 1. Add CDN in HTML before this file:
 *    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
 * 2. Paste your Project URL & Publishable Key below.
 * ============================================================ */
(function (global) {
  const SUPABASE_URL = "https://aghlicpechtajpfvesqz.supabase.co";
  const SUPABASE_KEY = "sb_publishable_V85KszeKI6nKOSv1d5bhXA_TuUeV6Fi";

  const isConfigured =
    typeof SUPABASE_URL === "string" &&
    SUPABASE_URL.startsWith("https://") &&
    typeof SUPABASE_KEY === "string" &&
    !SUPABASE_KEY.includes("YOUR_SUPABASE");

  const sb =
    isConfigured && global.supabase && typeof global.supabase.createClient === "function"
      ? global.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
      : null;

  async function fetchAll(table, orderCol, ascending = false) {
    if (!sb) return null;
    let query = sb.from(table).select("*");
    if (orderCol) query = query.order(orderCol, { ascending });
    const { data, error } = await query;
    if (error) {
      console.error(`[Supabase fetchAll ${table}]`, error.message);
      return null;
    }
    return data;
  }

  async function upsertRow(table, row, onConflict) {
    if (!sb) return null;
    const opts = onConflict ? { onConflict } : undefined;
    const { data, error } = await sb.from(table).upsert(row, opts).select();
    if (error) {
      console.error(`[Supabase upsert ${table}]`, error.message);
      return null;
    }
    return data && data[0] ? data[0] : true;
  }

  async function deleteBy(table, col, val) {
    if (!sb) return false;
    const { error } = await sb.from(table).delete().eq(col, val);
    if (error) {
      console.error(`[Supabase delete ${table}]`, error.message);
      return false;
    }
    return true;
  }

  global.TUBA_DB = {
    sb,
    isConfigured: Boolean(sb),
    fetchAll,
    upsertRow,
    deleteBy
  };
})(window);
