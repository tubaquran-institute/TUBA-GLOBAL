/* Shared password helper for TUBA portals (client-side localStorage demo mode).
 * NOTE: For real multi-device security & cloud sync, upgrade to Supabase Auth. */
(function (global) {
  const ADMIN_AUTH_RECORD_KEY = "tuba_admin_auth_v1";
  const DEFAULT_ADMIN_PASS = "tuba2026";

  function makeSalt() {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let s = "";
    if (global.crypto && global.crypto.getRandomValues) {
      const buf = new Uint8Array(16);
      global.crypto.getRandomValues(buf);
      for (let i = 0; i < buf.length; i++) s += chars[buf[i] % chars.length];
      return s;
    }
    for (let i = 0; i < 16; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  // Fallback non-cryptographic digest ONLY for insecure file:// origins where crypto.subtle is unavailable
  function fallbackHash(input) {
    let h1 = 0xdeadbeef ^ input.length;
    let h2 = 0x41c6ce57 ^ input.length;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return `fb_${(h2 >>> 0).toString(16).padStart(8, "0")}${(h1 >>> 0).toString(16).padStart(8, "0")}`;
  }

  async function hashPassword(password, salt) {
    const combined = `${salt}:${String(password || "")}`;
    if (global.crypto && global.crypto.subtle && global.TextEncoder) {
      try {
        const data = new TextEncoder().encode(combined);
        const buf = await global.crypto.subtle.digest("SHA-256", data);
        const hex = Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        return `sha256_${hex}`;
      } catch {}
    }
    return fallbackHash(combined);
  }

  async function createPasswordRecord(password) {
    const salt = makeSalt();
    const hash = await hashPassword(password, salt);
    return { passwordSalt: salt, passwordHash: hash, passwordSetAt: new Date().toISOString() };
  }

  async function verifyPasswordRecord(record, password) {
    if (!record || !record.passwordHash || !record.passwordSalt) return false;
    const computed = await hashPassword(password, record.passwordSalt);
    return computed === record.passwordHash;
  }

  function hasPassword(record) {
    return Boolean(record && record.passwordHash && record.passwordSalt);
  }

  function validateNewPassword(pw, confirmPw) {
    const p = String(pw || "");
    if (p.length < 4) return "Password must be at least 4 characters.";
    if (confirmPw !== undefined && p !== String(confirmPw || "")) return "Passwords do not match.";
    return "";
  }

  async function getOrInitAdminRecord() {
    try {
      const saved = JSON.parse(localStorage.getItem(ADMIN_AUTH_RECORD_KEY));
      if (hasPassword(saved)) return saved;
    } catch {}
    const initRec = await createPasswordRecord(DEFAULT_ADMIN_PASS);
    localStorage.setItem(ADMIN_AUTH_RECORD_KEY, JSON.stringify(initRec));
    return initRec;
  }

  async function verifyAdminPassword(password) {
    const rec = await getOrInitAdminRecord();
    return verifyPasswordRecord(rec, password);
  }

  async function updateAdminPassword(currentPw, newPw, confirmPw) {
    const ok = await verifyAdminPassword(currentPw);
    if (!ok) return { ok: false, error: "Current admin password is incorrect." };
    const err = validateNewPassword(newPw, confirmPw);
    if (err) return { ok: false, error: err };
    const rec = await createPasswordRecord(newPw);
    localStorage.setItem(ADMIN_AUTH_RECORD_KEY, JSON.stringify(rec));
    return { ok: true };
  }

  global.TUBA_AUTH = {
    ADMIN_AUTH_RECORD_KEY,
    createPasswordRecord,
    verifyPasswordRecord,
    hasPassword,
    validateNewPassword,
    verifyAdminPassword,
    updateAdminPassword
  };
})(window);
