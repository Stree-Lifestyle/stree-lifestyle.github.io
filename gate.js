/* Doorkeeper for a page of Stree Lifestyle's Systems.
   Put ONE line in the page's <head>:
     <script src="gate.js" data-need="tools"></script>            (page beside index.html)
     <script src="../gate.js" data-need="mto" data-root="../"></script>   (page in a folder)
   Not signed in            -> sent to the dashboard login.
   Signed in, no access     -> "no access" message, the page is not shown.
   The page stays hidden until the check is done. */
(function () {
  var me = document.currentScript, need = me.dataset.need, root = me.dataset.root || "./";
  var css = document.createElement("style");
  css.textContent = "html.gate-wait body{visibility:hidden}";
  document.head.appendChild(css);
  document.documentElement.classList.add("gate-wait");

  function load(src) {
    return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  function block(msg) {
    var show = function () {
      document.body.innerHTML = '<div style="font:16px/1.5 \'Open Sans\',system-ui,sans-serif;max-width:420px;margin:14vh auto;padding:26px;background:#fffdf9;border:1px solid #e8d9bb;border-radius:18px;color:#2a2017;text-align:center">' +
        '<p style="margin:0 0 16px">' + msg + '</p><a href="' + root + '" style="display:inline-block;background:#f1dfb8;border:1px solid #e3cb96;border-radius:10px;padding:8px 14px;font-weight:600;color:#4b3516;text-decoration:none">← Dashboard</a></div>';
      document.body.style.background = "#f6efe2";
      document.documentElement.classList.remove("gate-wait");
    };
    document.body ? show() : document.addEventListener("DOMContentLoaded", show);
  }

  (window.supabase ? Promise.resolve() : load("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"))
    .then(function () { return window.MTO_CONFIG ? 0 : load(root + "mto/config.js"); })
    .then(function () { return window.Portal ? 0 : load(root + "portal.js"); })
    .then(function () { return Portal.linkLogin ? Portal.linkLogin() : 0; })
    .then(function () { return Portal.session(); })
    .then(function (sess) {
      if (!sess) { location.replace(root); return; }
      return Portal.access(sess).then(function (list) {
        if (!need.split("|").some(function (k) { return list.indexOf(k) >= 0; })) block("Is system ka access aapko nahi mila hai. Admin se access maangein.");
        else document.documentElement.classList.remove("gate-wait");
      });
    })
    .catch(function () { block("Login jaanch nahi ho payi. Internet dekh kar page dobara kholein."); });
})();
