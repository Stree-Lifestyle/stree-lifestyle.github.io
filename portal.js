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

  /* Roles. A login is an admin only when its Supabase user carries
     app_metadata.role = "admin" (set in the Supabase dashboard, never from
     the browser). Every other login is an employee login.
     Warehouse IMS is for admins only. */
  function isAdmin(sess) {
    return !!(sess && sess.user && sess.user.app_metadata && sess.user.app_metadata.role === "admin");
  }
  function canSeeIMS(sess) { return isAdmin(sess); }

  window.Portal = { ready, db: sb, session, signIn, signOut, isAdmin, canSeeIMS, company: C.COMPANY_NAME || "Stree Lifestyle" };
})();
