/* =====================================================================
   Stree Lifestyle's Systems — one login for every page of this site.
   Uses the same Supabase project and the same saved session as MTO FMS
   (mto/config.js), so signing in once covers the dashboard, MTO FMS and
   Warehouse IMS.
   ===================================================================== */
(function () {
  const C = window.MTO_CONFIG || {};
  const ready = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY && window.supabase);
  const sb = ready ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: true } }) : null;

  async function session() {
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    return data.session || null;
  }
  async function signIn(email, password) {
    if (!sb) throw new Error("Login is not set up (mto/config.js is empty).");
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }
  async function signOut() { if (sb) await sb.auth.signOut(); }

  /* Who may open Warehouse IMS. Empty list in config = every signed-in user. */
  function canSeeIMS(email) {
    const list = (C.IMS_ALLOWED_EMAILS || []).map(e => String(e).trim().toLowerCase()).filter(Boolean);
    return !list.length || list.includes(String(email || "").toLowerCase());
  }

  window.Portal = { ready, session, signIn, signOut, canSeeIMS, company: C.COMPANY_NAME || "Stree Lifestyle" };
})();
