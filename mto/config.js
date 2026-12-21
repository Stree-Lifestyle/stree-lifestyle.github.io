// =====================================================================
// MTO FMS — Config
// SETUP.md के हिसाब से ये 4 values भरें। खाली छोड़ने पर ऐप "Demo mode" में
// चलेगा (डेटा सिर्फ इसी ब्राउज़र में, Supabase पर नहीं जाएगा)।
// =====================================================================
window.MTO_CONFIG = {
  // Supabase → Project Settings → API
  SUPABASE_URL: "https://qijcsqirxrzcabqhkagb.supabase.co",         // e.g. "https://abcdxyz.supabase.co"
  SUPABASE_ANON_KEY: "sb_publishable__cDl4W9E5CrW4jXJX0X9aA_wyQfNuwk",    // "anon public" key (service_role key यहाँ कभी न डालें)

  // Google Apps Script web app (photo → Drive, founder email)
  APPS_SCRIPT_URL: "",       // e.g. "https://script.google.com/macros/s/XXXX/exec"
  APPS_SCRIPT_TOKEN: "",     // वही token जो Apps Script की Script Properties में APP_TOKEN है

  COMPANY_NAME: "Stree Lifestyle",
  USER_LABEL: "Komal Shah",
};
