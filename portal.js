/* =====================================================================
   Stree Lifestyle's Systems — one login for every page of this site.
   Uses the same Supabase project and the same saved session as MTO FMS
   (mto/config.js), so signing in once covers every system.

   LOGIN
     Employee code + password  -> checked by the ERP itself through the
                                  "ERP Login Bridge" (MTO_CONFIG.LOGIN_BRIDGE_URL)
     Email + password          -> the older Supabase login (still works)

   ACCESS  (who may open which system)
     Admin                      -> everything
     Employee code login        -> only the systems ticked for that code on
                                   the Access page (table portal_access)
     Older email login          -> MTO FMS and Tools, exactly as before
   ===================================================================== */
(function () {
  const C = window.MTO_CONFIG || {};
  const ready = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY && window.supabase);
  const sb = ready ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: true } }) : null;

  /* Every system of the site. Add a new FMS here and it appears on the
     dashboard and on the Access page. */
  const SYSTEMS = [
    { key: "mto",   name: "MTO FMS",        tag: "Orders",    href: "mto/",       text: "Made-to-order entries, deadlines, dispatch and reports." },
    { key: "crm",   name: "CRM FMS",        tag: "CRM",       href: "crm/",       text: "Stree CRM Desk: order follow-up, stock check, goods return." },
    { key: "invoices", name: "Invoice Desk", tag: "Accounts", href: "invoices/", text: "Roz ki sales invoice PDF order number ke saath attach karein; CRM ko apne aap dikhegi." },
    { key: "sales", name: "Sales Desk",     tag: "Sales",     href: "sales/",     text: "Data center, enquiry, appointment, repeat order and MeCA report." },
    { key: "assets", name: "Asset Desk",    tag: "Admin",     href: "assets/",    text: "Inventory, department-wise and employee-wise assets, damage and reports." },
    { key: "ims",   name: "IMS",            tag: "Stock",     href: "ims/",       text: "Design-wise stock, sales, and fast, slow and dead movement (Vastra and Rizabella stock)." },
    /* Warehouse is a separate tick from IMS (her decision of 31 Dec 2026): it opens only Stock Counting */
    { key: "warehouse", name: "Warehouse Stock Counting", tag: "Warehouse", href: "ims/?tab=count", text: "Warehouse ka Inward aur Outward: design, colour, size aur rack ke hisaab se." },
    /* open: true = har employee login ko apne aap milta hai (Manage me koi tick nahi) */
    { key: "help",  name: "Help Desk",      tag: "Missshally", href: "help/",     text: "Kaam me dikkat ho ya kisi se madad chahiye: Missshally ko bataiye.", open: true },
    { key: "training", name: "Training Desk", tag: "Training", href: "training/", text: "Aapko di gayi training: padhna, audio, video aur test.", open: true },
    { key: "tools", name: "Other Tools",   tag: "Tools",     href: "tools.html", text: "Barcode studio, fabric codes, chat cleaner and link library." },
  ];
  const LEGACY_EMAIL_ACCESS = ["mto", "tools"];

  async function session() {
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    return data.session || null;
  }
  async function signIn(id, password) {
    if (!sb) throw new Error("Login is not set up (mto/config.js is empty).");
    id = String(id || "").trim();
    if (id.includes("@")) {
      const { error } = await sb.auth.signInWithPassword({ email: id, password });
      if (error) throw new Error("Email or password is not correct.");
      return;
    }
    if (!C.LOGIN_BRIDGE_URL) throw new Error("Employee code login is not switched on yet. Ask the admin.");
    // text/plain: an Apps Script web app cannot answer the browser's preflight question.
    const res = await fetch(C.LOGIN_BRIDGE_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ code: id, password }) });
    const r = await res.json();
    if (!r.ok) throw new Error(r.locked ? "Too many wrong tries. Please try again after 15 minutes." : (r.error || "Employee code or password is not correct."));
    const { error } = await sb.auth.verifyOtp({ token_hash: r.token_hash, type: "email" });
    if (error) throw new Error("Could not finish signing in. Please try again.");
  }
  /* Coming from the ERP employee portal (already signed in there): the link ends in "#th=<one-time ticket>".
     The ticket is made by the ERP for that employee, works once, and is taken out of the address at once. */
  async function linkLogin() {
    const m = /^#th=([A-Za-z0-9_-]{16,200})$/.exec(location.hash || "");
    if (!m || !sb) return false;
    history.replaceState(null, "", location.pathname + location.search);
    const { error } = await sb.auth.verifyOtp({ token_hash: m[1], type: "email" });
    return !error;
  }
  async function signOut() { if (sb) await sb.auth.signOut(); }

  function meta(sess) { return (sess && sess.user && sess.user.app_metadata) || {}; }
  function isAdmin(sess) { return meta(sess).role === "admin"; }
  function who(sess) {
    const m = meta(sess);
    return { code: (m.erp_code || "").toUpperCase(), name: m.erp_name || (sess && sess.user && sess.user.email) || "", department: m.erp_department || "" };
  }
  /* The list of system keys this login may open. */
  async function access(sess) {
    if (!sess) return [];
    if (isAdmin(sess)) return SYSTEMS.map(s => s.key).concat("access");
    const code = meta(sess).erp_code;
    if (!code) return LEGACY_EMAIL_ACCESS.slice();
    const { data } = await sb.from("portal_access").select("systems").eq("code", String(code).toLowerCase()).maybeSingle();
    return (data && data.systems) || [];
  }
  function canSeeIMS(sess) { return isAdmin(sess); }   // kept for ims/index.html

  window.Portal = { ready, db: sb, session, signIn, linkLogin, signOut, isAdmin, canSeeIMS, access, who, SYSTEMS, company: C.COMPANY_NAME || "Stree Lifestyle" };
})();
