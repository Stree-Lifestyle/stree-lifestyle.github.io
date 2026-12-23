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
  // Employee code + ERP password. The ERP itself checks the password (through the login bridge);
  // the bridge answers with a one-time token that becomes a normal session here.
  const ERP_BRIDGE_URL = "https://script.google.com/macros/s/AKfycbxSx-qbRWTgblnFlFvqiL2I9uu5sspJkQfI4XxXk7lJ082vJIPnY_xyumAfP_uYoxj7gA/exec";
  async function signInWithCode(code, password) {
    if (!sb || !ERP_BRIDGE_URL) throw new Error("Employee-code login is not set up yet.");
    let res;
    try { res = await fetch(ERP_BRIDGE_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ code, password }) }); }
    catch (e) { throw new Error("Could not reach the login service. Check the internet connection and try again."); }
    const out = await res.json();
    if (!out.ok) {
      if (out.locked) throw new Error("Too many wrong attempts. Wait 15 minutes and try again.");
      throw new Error(out.error || "Employee code or password is not correct.");
    }
    let { error } = await sb.auth.verifyOtp({ token_hash: out.token_hash, type: "magiclink" });
    if (error) ({ error } = await sb.auth.verifyOtp({ token_hash: out.token_hash, type: "email" }));
    if (error) throw new Error("Sign-in token was not accepted: " + error.message);
  }
  function label(sess) {
    const u = (sess && sess.user) || {}, m = u.app_metadata || {};
    return m.erp_code ? (m.erp_name || m.erp_code) + " (" + m.erp_code + ")" : (u.email || "");
  }
  async function signOut() { if (sb) await sb.auth.signOut(); }

  /* Roles. A login is an admin only when its Supabase user carries
     app_metadata.role = "admin" (set in the Supabase dashboard, never from
     the browser). Every other login is an employee login.
     Warehouse IMS is for admins only. */
  function isAdmin(sess) {
    return !!(sess && sess.user && sess.user.app_metadata && sess.user.app_metadata.role === "admin");
  }
  function isErpUser(sess) { return !!(sess && sess.user && sess.user.app_metadata && sess.user.app_metadata.erp_code); }
  // True only when this login is on the MTO allow-list (the same check the MTO tables use).
  async function mtoAllowed() {
    if (!sb) return false;
    try { const { data, error } = await sb.rpc("mto_is_allowed"); return !error && data === true; } catch (e) { return false; }
  }
  function canSeeIMS(sess) { return isAdmin(sess); }

  window.Portal = { ready, session, signIn, signInWithCode, label, isErpUser, mtoAllowed, signOut, isAdmin, canSeeIMS, company: C.COMPANY_NAME || "Stree Lifestyle" };
})();
