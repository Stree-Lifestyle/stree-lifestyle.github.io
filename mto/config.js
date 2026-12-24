// =====================================================================
// MTO FMS — Config
// SETUP.md के हिसाब से ये values भरें। खाली छोड़ने पर ऐप "Demo mode" में
// चलेगा (डेटा सिर्फ इसी ब्राउज़र में, Supabase पर नहीं जाएगा)।
// =====================================================================
window.MTO_CONFIG = {
  // Supabase → Project Settings → API
  SUPABASE_URL: "https://qijcsqirxrzcabqhkagb.supabase.co",         // e.g. "https://abcdxyz.supabase.co"
  SUPABASE_ANON_KEY: "sb_publishable__cDl4W9E5CrW4jXJX0X9aA_wyQfNuwk",    // "anon public" key (service_role key यहाँ कभी न डालें)

  // Google Apps Script web app (photo → Drive, founder email)
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzq3A7bGvQk2hwzoHzMOyhHRh1-FzC8v28ytqij2y-Vef4Vg1X338OxB-278lqF4Ssc/exec",       // e.g. "https://script.google.com/macros/s/XXXX/exec"

  // "ERP Login Bridge" Apps Script ka Web app URL (Deploy > Manage deployments, ant me /exec).
  // Bharte hi sab log ERP wale Employee code + password se login kar payenge.
  LOGIN_BRIDGE_URL: "https://script.google.com/macros/s/AKfycbxSx-qbRWTgblnFlFvqiL2I9uu5sspJkQfI4XxXk7lJ082vJIPnY_xyumAfP_uYoxj7gA/exec",

  COMPANY_NAME: "Stree Lifestyle",
  USER_LABEL: "Komal Shah",
};
