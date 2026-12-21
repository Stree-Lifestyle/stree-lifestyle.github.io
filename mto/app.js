/* =====================================================================
   MTO FMS — app.js
   Data: Supabase (live)  |  Photos + Founder email: Google Apps Script
   ===================================================================== */
(() => {
"use strict";

const C = window.MTO_CONFIG || {};
const DEMO = !C.SUPABASE_URL || !C.SUPABASE_ANON_KEY;
const STATUSES = ["Pending", "In Production", "Ready", "Dispatched", "Cancelled"];
const COLORS = [
  ["Red","#c62828"],["Maroon","#6d1b2a"],["Wine","#5b1a33"],["Rani Pink","#d81b78"],["Pink","#f48fb1"],
  ["Peach","#ffcba4"],["Orange","#ef6c00"],["Mustard","#d4a017"],["Yellow","#fdd835"],["Lemon","#f4f19c"],
  ["Mint","#98e2c6"],["Pista","#b5d99c"],["Green","#2e7d32"],["Bottle Green","#0b4f2f"],["Sea Green","#2e8b57"],
  ["Sky Blue","#81c7f5"],["Firozi","#30b5b5"],["Royal Blue","#1e40af"],["Navy","#1b2a4e"],["Purple","#6a1b9a"],
  ["Lavender","#c7b6e6"],["Onion","#c99ba3"],["Black","#111111"],["White","#ffffff"],["Off White","#f4efe3"],
  ["Cream","#f3e5c0"],["Beige","#d9c7a5"],["Grey","#8d8d8d"],["Brown","#6d4c41"],["Gold","#c9a227"],["Silver","#c0c0c0"],
];
const SHADES = { "off-white": "#f4efe3", "off white": "#f4efe3", "off-black": "#2b2b2b", "sea green": "#2e8b57", "bottle green": "#0b5d3b", "parrot green": "#4caf2f",
  "olive": "#7a7a2a", "sage": "#9caf88", "mint": "#9fe0c1", "pista": "#b5d99c", "mehndi": "#7a8b2a", "mahendi": "#7a8b2a", "liril": "#8fd14f", "lime": "#b7e33b", "neon": "#39ff14",
  "rama": "#0f9d9a", "teal": "#0f7c80", "turquoise": "#30c9c0", "aqua": "#5fd3d3", "cyan": "#22c1dc", "firozi": "#19a7b8", "sky": "#7ec8f0", "navy": "#1c2a55", "royal blue": "#2447b5",
  "indigo": "#3f3d99", "denim": "#3f6aa8", "blue": "#2f6fd0", "lavender": "#b7a6e0", "lilac": "#c8a8d8", "violet": "#7a3fb0", "purple": "#6a2fa0", "orchid": "#c66bc0", "magenta": "#c2188b",
  "wine": "#6d1f3c", "burgundy": "#6b1030", "maroon": "#6e1f2b", "rani": "#d81b84", "onion": "#c98aa0", "strawberry": "#e8455f", "rose": "#e06a8a", "blush": "#f1b8c0", "pink": "#ef7fa8",
  "coral": "#f47c6c", "tomato": "#e8503a", "ruby": "#b0123f", "lava": "#cf1020", "chili": "#c21807", "brick": "#a8442f", "red": "#d32f2f", "rust": "#b5532a", "saffron": "#f2952a",
  "carrot": "#ef8a2a", "orange": "#f57c00", "mango": "#f7b02a", "peach": "#f7b99a", "mustard": "#d49a1f", "gold": "#c9a227", "lemon": "#f2e45a", "yellow": "#f4c900", "butter": "#f5e6a0",
  "vanilla": "#f3e9c0", "cream": "#f3e8c8", "ivory": "#f6f1df", "bone": "#e8dfc8", "beige": "#d9c3a0", "biscuit": "#d8b98a", "sand": "#d9c49a", "skin": "#e8c0a0", "chiku": "#b88a60", "khaki": "#bfae7a",
  "camel": "#bf9358", "tan": "#c49a6c", "buff": "#e0c080", "copper": "#b5683a", "bronze": "#a87532", "coffee": "#5a3a28", "chocolate": "#4e2c1e", "wood": "#7a5230", "brown": "#7a4b2a", "taupe": "#8a7f78",
  "mouse": "#8d8780", "charcoal": "#3a3a3a", "ash": "#b8b8b0", "silver": "#bdbdbd", "grey": "#8e8e8e", "gray": "#8e8e8e", "black": "#111111", "white": "#ffffff", "green": "#2e9b46",
  "variyali": "#a9c77a", "erin": "#2ee06a", "army": "#4b5320" };
const SHADE_KEYS = Object.keys(SHADES).sort((a, b) => b.length - a.length);
const mixHex = (hex, to, p) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - p) + to * p).toString(16).padStart(2, "0")).join("");
function shadeOf(name) {
  const n = String(name).toLowerCase().replace(/\(.*?\)/g, " ");
  const k = SHADE_KEYS.find(x => n.includes(x)); if (!k) return "#ddd";
  if (/\b(light|pale|pastel|baby)\b/.test(n)) return mixHex(SHADES[k], 255, 0.45);
  if (/\b(dark|deep)\b/.test(n)) return mixHex(SHADES[k], 0, 0.3);
  return SHADES[k];
}
/* "Red & white" जैसे दो-रंग नाम आधा-आधा दिखते हैं */
const colorHex = n => { const p = String(n).split(/\s*&\s*/); return p.length === 2 ? `linear-gradient(90deg, ${shadeOf(p[0])} 50%, ${shadeOf(p[1])} 50%)` : shadeOf(n); };

/* ---------------- small helpers ---------------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const todayISO = () => new Date().toLocaleDateString("en-CA");
const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return d.toLocaleDateString("en-CA"); };
const fmtD = iso => (iso ? iso.slice(0, 10).split("-").reverse().join("-") : "");
const inr = n => (n == null || n === "" || isNaN(n) ? "" : Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 }));
const norm = s => String(s ?? "").trim().toUpperCase();
const toast = (msg, ms = 2600) => { const t = $("#toast"); t.textContent = msg; t.style.display = "block"; clearTimeout(t._h); t._h = setTimeout(() => (t.style.display = "none"), ms); };

/* =====================================================================
   DATA LAYER — same functions for live Supabase and local demo
   ===================================================================== */
function makeSupabaseApi() {
  const sb = supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: true } });
  const ck = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  return {
    async session() { return (await sb.auth.getSession()).data.session; },
    async signIn(email, password) { ck(await sb.auth.signInWithPassword({ email, password })); },
    async signOut() { await sb.auth.signOut(); },
    async token() { return (await sb.auth.getSession()).data.session?.access_token || ""; },
    async syncDesigns(list) { return ck(await sb.rpc("mto_sync_designs", { p: list })); },
    async designs() { return ck(await sb.from("mto_design_options").select("design_no,design_name,stage,price").order("design_no")); },
    async clients() { return ck(await sb.from("mto_clients").select("id,name,phone,city").order("name")); },
    async colors() { return ck(await sb.from("mto_color_options").select("name").order("pos")).map(x => x.name); },
    async orders(from) {
      // Supabase एक बार में 1000 rows देता है — इसलिए पन्ने-दर-पन्ने लाते हैं
      const out = [], page = 1000;
      for (let i = 0; ; i += page) {
        const rows = ck(await sb.from("mto_orders")
          .select("id,order_date,remarks,photo_urls,client:mto_clients(id,name,phone,city),items:mto_order_items(*)")
          .gte("order_date", from).order("order_date", { ascending: false }).order("id", { ascending: false })
          .range(i, i + page - 1));
        out.push(...rows);
        if (rows.length < page) break;
      }
      return out;
    },
    async saveOrder(p) { return ck(await sb.rpc("mto_save_order", { p })); },
    async updateItem(id, patch) { ck(await sb.from("mto_order_items").update(patch).eq("id", id)); },
  };
}

function makeDemoApi() {
  const KEY = "mto_demo_v1";
  const designs = Array.from({ length: 40 }, (_, i) => ({
    design_no: "D-" + (101 + i), design_name: ["Anarkali", "Kurti Set", "Lehenga", "Co-ord", "Sharara"][i % 5] + " " + (101 + i),
    stage: ["Design", "Production", "Ready"][i % 3], price: 650 + ((i * 137) % 2400),
  }));
  const seed = () => {
    const db = { seq: 1, clients: [], orders: [], items: [] };
    const names = [["Shree Fashion", "Surat"], ["Riya Boutique", "Jaipur"], ["Kavya Collection", "Indore"], ["Navkar Textiles", "Mumbai"], ["Pooja Creations", "Delhi"]];
    names.forEach(([name, city]) => db.clients.push({ id: db.seq++, name, phone: "", city }));
    const t = todayISO(); let k = 0;
    [[0, -60], [1, -45], [0, -20], [2, -15], [3, -9], [1, -5], [4, -2], [0, -1]].forEach(([ci, d]) => {
      const oid = db.seq++;
      db.orders.push({ id: oid, client_id: db.clients[ci].id, order_date: addDays(t, d), remarks: "", photo_urls: [] });
      const n = 2 + (k % 4);
      for (let j = 0; j < n; j++) {
        const ds = designs[(k * 7 + j * 3) % 18]; k++;
        db.items.push({ id: db.seq++, order_id: oid, design_no: ds.design_no, is_manual: false, verified: true,
          colors: [COLORS[(k * 5) % COLORS.length][0], COLORS[(k * 11) % COLORS.length][0]].slice(0, 1 + (k % 2)),
          qty: 2 + ((k * 3) % 9), rate: ds.price, status: STATUSES[k % 4], dispatched_on: null, note: "" });
      }
    });
    db.items[1].design_no = "X-900"; db.items[1].is_manual = true; db.items[1].verified = false;
    return db;
  };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { return seed(); } };
  const save = db => localStorage.setItem(KEY, JSON.stringify(db));
  let db = load(); save(db);
  return {
    async session() { return { user: { email: "demo@local" } }; },
    async token() { return ""; }, async syncDesigns() {},
    async signIn() {}, async signOut() { localStorage.removeItem(KEY); db = load(); save(db); },
    async designs() { return designs; },
    async clients() { return [...db.clients].sort((a, b) => a.name.localeCompare(b.name)); },
    async colors() { return COLORS.map(c => c[0]); },
    async orders(from) {
      return db.orders.filter(o => o.order_date >= from)
        .sort((a, b) => b.order_date.localeCompare(a.order_date) || b.id - a.id)
        .map(o => ({ ...o, client: db.clients.find(c => c.id === o.client_id), items: db.items.filter(i => i.order_id === o.id) }));
    },
    async saveOrder(p) {
      let c = db.clients.find(x => x.name.trim().toLowerCase() === p.client_name.trim().toLowerCase());
      if (!c) { c = { id: db.seq++, name: p.client_name.trim(), phone: p.phone, city: p.city }; db.clients.push(c); }
      else { c.phone = p.phone || c.phone; c.city = p.city || c.city; }
      const oid = db.seq++;
      db.orders.push({ id: oid, client_id: c.id, order_date: p.order_date, remarks: p.remarks, photo_urls: p.photo_urls });
      p.items.forEach(x => db.items.push({ id: db.seq++, order_id: oid, design_no: norm(x.design_no), is_manual: x.is_manual, verified: !x.is_manual,
        colors: x.colors, qty: Math.max(1, +x.qty || 1), rate: x.rate === "" ? null : +x.rate, status: "Pending", dispatched_on: null, note: x.note }));
      save(db); return oid;
    },
    async updateItem(id, patch) { Object.assign(db.items.find(i => i.id === id), patch); save(db); },
  };
}

const api = DEMO ? makeDemoApi() : makeSupabaseApi();

/* =====================================================================
   STATE
   ===================================================================== */
const S = { designs: [], designMap: new Map(), clients: [], colors: [], orders: [], loadedFrom: null, rows: [], view: "entry" };

async function loadMasters() {
  const [d, c, col] = await Promise.all([api.designs(), api.clients(), api.colors()]);
  S.colors = col;
  S.designs = d; S.designMap = new Map(d.map(x => [norm(x.design_no), x]));
  S.clients = c;
  $("#dlDesigns").innerHTML = d.map(x => `<option value="${esc(x.design_no)}">${esc([x.design_name, x.stage, x.price ? "₹" + inr(x.price) : ""].filter(Boolean).join(" · "))}</option>`).join("");
  $("#dlClients").innerHTML = c.map(x => `<option value="${esc(x.name)}">${esc(x.city || "")}</option>`).join("");
}

async function loadOrders(from) {
  S.orders = await api.orders(from);
  S.loadedFrom = from;
}

/* Flatten: one row per order item, with its order + client attached */
function allItems() {
  const out = [];
  for (const o of S.orders) for (const it of o.items || [])
    out.push({ ...it, design_no: norm(it.design_no), order_id: o.id, order_date: o.order_date, client_id: o.client?.id,
      client_name: o.client?.name || "", city: o.client?.city || "", phone: o.client?.phone || "", order: o,
      rate: it.rate ?? S.designMap.get(norm(it.design_no))?.price ?? null });
  return out;
}

/* =====================================================================
   FILTERS — Supabase से सिर्फ "From" तारीख बदलने पर (और वो भी पीछे जाने पर) दोबारा लोड;
   बाकी सारे फ़िल्टर ब्राउज़र में पहले से लोड डेटा पर — कोई backend call नहीं।
   ===================================================================== */
const F = () => ({ from: $("#fFrom").value, to: $("#fTo").value, client: $("#fClient").value.trim().toLowerCase(),
  design: norm($("#fDesign").value), status: $("#fStatus").value, manual: $("#fManual").value });

function filtered() {
  const f = F();
  return allItems().filter(r =>
    (!f.from || r.order_date >= f.from) && (!f.to || r.order_date <= f.to) &&
    (!f.client || r.client_name.toLowerCase().includes(f.client)) &&
    (!f.design || r.design_no.includes(f.design)) &&
    (!f.status || r.status === f.status) &&
    (!f.manual || (f.manual === "manual" ? r.is_manual : r.is_manual && !r.verified)));
}

async function onFilterChange(e) {
  const f = F();
  if (e?.target?.id === "fFrom" && f.from && f.from < S.loadedFrom) {
    $("#fInfo").textContent = "Loading older data from Supabase…";
    await loadOrders(f.from);
  }
  renderCurrent();
}

function filterInfo(rows) {
  $("#fInfo").textContent = `${S.orders.length} visits since ${fmtD(S.loadedFrom)} loaded once · ${rows.length} lines after filters · changing a filter sends no new request to Supabase`;
}

/* =====================================================================
   ENTRY FORM
   ===================================================================== */
let entryRows = [];
const blankRow = () => ({ design_no: "", colors: [], qty: 1, rate: "", note: "" });

function rowState(r) {
  const dn = norm(r.design_no);
  if (!dn) return "";
  return S.designMap.has(dn) ? `<span class="badge ok" title="Found in Design FMS">● ${esc(S.designMap.get(dn).stage || "OK")}</span>`
                              : `<span class="badge bad" title="Not in Design FMS (manual)">● Manual</span>`;
}

function renderEntryRows() {
  $("#itemsBody").innerHTML = entryRows.map((r, i) => `
    <tr data-i="${i}">
      <td data-label="Design No." class="wide"><button type="button" class="btn sm designbtn" data-pickdesign>${r.design_no
          ? `<b>${esc(r.design_no)}</b> <span class="muted small">${esc(S.designMap.get(norm(r.design_no))?.design_name || "")}</span>`
          : `<span class="muted">Select design…</span>`}</button>
          <div class="small" data-st style="margin-top:3px">${rowState(r)}</div></td>
      <td data-label="Colours" class="wide"><button type="button" class="btn sm colorbtn" data-color>${r.colors.length
          ? `<span class="chips">${r.colors.map(c => `<span class="chip"><i class="dot" style="background:${colorHex(c)}"></i>${esc(c)}</span>`).join("")}</span>`
          : `<span class="muted">Select colours…</span>`}</button></td>
      <td data-label="Qty"><input data-k="qty" type="number" min="1" value="${esc(r.qty)}" style="text-align:right"></td>
      <td data-label="Rate ₹"><input data-k="rate" type="number" min="0" step="0.01" value="${esc(r.rate)}" style="text-align:right"></td>
      <td data-label="Note" class="wide"><input data-k="note" value="${esc(r.note)}"></td>
      <td class="wide delcell"><button type="button" class="btn sm" data-del title="Remove">✕<span class="dellabel"> Remove this line</span></button></td>
    </tr>`).join("");
  updateTotals();
}

function updateTotals() {
  const used = entryRows.filter(r => r.design_no.trim());
  const qty = used.reduce((s, r) => s + (+r.qty || 0), 0);
  const val = used.reduce((s, r) => s + (+r.qty || 0) * (+r.rate || 0), 0);
  const manual = used.filter(r => !S.designMap.has(norm(r.design_no))).length;
  $("#enTotals").textContent = `${used.length} designs · ${qty} pcs · ₹${inr(val)}${manual ? ` · ${manual} manual` : ""}`;
}

function wireEntry() {
  $("#enDate").value = todayISO();
  entryRows = [blankRow()]; renderEntryRows();

  $("#itemsBody").addEventListener("input", e => {
    const tr = e.target.closest("tr"), k = e.target.dataset.k; if (!tr || !k) return;
    const r = entryRows[+tr.dataset.i]; r[k] = e.target.value;
    if (k === "design_no") {
      const d = S.designMap.get(norm(r.design_no));
      if (d && d.price != null && (r.rate === "" || r._autoRate)) { r.rate = d.price; r._autoRate = true; tr.querySelector('[data-k="rate"]').value = d.price; }
      tr.querySelector("[data-st]").innerHTML = rowState(r);
    }
    if (k === "rate") r._autoRate = false;
    updateTotals();
  });
  $("#itemsBody").addEventListener("click", e => {
    const tr = e.target.closest("tr"); if (!tr) return; const i = +tr.dataset.i;
    if (e.target.closest("[data-del]")) { entryRows.splice(i, 1); if (!entryRows.length) entryRows.push(blankRow()); renderEntryRows(); }
    if (e.target.closest("[data-pickdesign]")) pickRowDesign(i);
    if (e.target.closest("[data-color]")) pickColors(entryRows[i].colors, c => { entryRows[i].colors = c; renderEntryRows(); });
  });
  $("#btnAddRow").onclick = () => { if (entryRows[entryRows.length - 1].design_no.trim()) { entryRows.push(blankRow()); renderEntryRows(); } pickRowDesign(entryRows.length - 1); };
  $("#btnColorAll").onclick = () => pickColors([], c => { entryRows.forEach(r => (r.colors = [...c])); renderEntryRows(); }, "Colours for all lines");
  $("#btnBulk").onclick = bulkAdd;
  $("#btnClear").onclick = clearEntry;

  $("#enClient").addEventListener("change", () => {
    const c = S.clients.find(x => x.name.toLowerCase() === $("#enClient").value.trim().toLowerCase());
    if (!c) { $("#enClientInfo").textContent = $("#enClient").value.trim() ? "🆕 New customer" : ""; return; }
    if (!$("#enPhone").value) $("#enPhone").value = c.phone || "";
    if (!$("#enCity").value) $("#enCity").value = c.city || "";
    const visits = S.orders.filter(o => o.client?.id === c.id);
    $("#enClientInfo").innerHTML = `🔁 Returning customer · ${visits.length} visits${visits[0] ? ` · last ${fmtD(visits[0].order_date)}` : ""} · <a href="#" id="lnkHist">View full history</a>`;
    $("#lnkHist").onclick = ev => { ev.preventDefault(); showTimeline(c.id); };
  });

  $("#entryForm").addEventListener("submit", saveEntry);
}

/* A design number is never typed: it is always picked from the Design/Production FMS list.
   single = one design for one line (picked on click); otherwise tick several. */
function designPicker({ single = false, exclude = new Set(), onDone }) {
  const sel = new Set();
  openDialog(single ? "Select design" : "Select multiple designs", `
    <div class="row" style="gap:8px;align-items:center">
      <input id="bkSearch" placeholder="🔍 Search by number or name (e.g. 817 or JAMDHANI)" autocomplete="off" style="flex:1">
      ${single ? "" : `<button type="button" class="btn sm" id="bkAll">Select all shown</button>
      <button type="button" class="btn sm" id="bkNone">Clear</button>`}
    </div>
    <div class="picklist" id="bkPick"></div>
    ${single ? "" : `<div class="row" style="margin-top:10px;align-items:center;gap:12px">
      <label class="f" style="width:140px">Qty per design<input id="bkQty" type="number" min="1" value="1"></label>
      <b id="bkCount" style="margin-left:auto"></b>
    </div>`}
    <div class="hint">Only Design / Production FMS numbers are listed. If a number is missing, get it added to the Design FMS first, then refresh this page.</div>`,
    single ? [] : [["Add", "pri", () => {
      if (!sel.size) { toast("No design selected"); return; }
      const qty = Math.max(1, +$("#bkQty").value || 1);
      closeDialog(); onDone(S.designs.filter(d => sel.has(norm(d.design_no))), qty);
    }]]);

  const shown = () => {
    const q = $("#bkSearch").value.trim().toLowerCase();
    return S.designs.filter(d => !q || [d.design_no, d.design_name, d.stage].some(v => String(v || "").toLowerCase().includes(q)));
  };
  const draw = () => {
    const list = shown();
    $("#bkPick").innerHTML = list.length ? list.map(d => {
      const k = norm(d.design_no), used = exclude.has(k);
      return `<label class="${used ? "used" : ""}"><input type="${single ? "radio" : "checkbox"}" name="bkOne" value="${esc(k)}" ${sel.has(k) ? "checked" : ""} ${used ? "disabled" : ""}>
        <b>${esc(d.design_no)}</b><span class="muted small">${esc([d.design_name, d.stage, d.price ? "₹" + inr(d.price) : ""].filter(Boolean).join(" · "))}</span>
        ${used ? '<span class="badge mut">Already added</span>' : ""}</label>`;
    }).join("") : `<div class="muted" style="padding:14px">No design found${S.designs.length ? "" : " (the Design FMS list is empty)"}</div>`;
    if (!single) $("#bkCount").textContent = `${sel.size} selected · ${list.length} shown`;
  };
  $("#bkSearch").oninput = draw;
  $("#bkPick").onchange = e => {
    const v = e.target.value; if (!v) return;
    if (single) { closeDialog(); onDone([S.designMap.get(v)], 1); return; }
    e.target.checked ? sel.add(v) : sel.delete(v); draw();
  };
  if (!single) {
    $("#bkAll").onclick = () => { shown().forEach(d => { const k = norm(d.design_no); if (!exclude.has(k)) sel.add(k); }); draw(); };
    $("#bkNone").onclick = () => { sel.clear(); draw(); };
  }
  draw(); $("#bkSearch").focus();
}

const usedDesigns = skip => new Set(entryRows.filter((r, i) => i !== skip).map(r => norm(r.design_no)).filter(Boolean));

function bulkAdd() {
  designPicker({ exclude: usedDesigns(-1), onDone: (list, qty) => {
    entryRows = entryRows.filter(r => r.design_no.trim());
    list.forEach(d => entryRows.push({ ...blankRow(), design_no: d.design_no, qty, rate: d.price ?? "", _autoRate: true }));
    renderEntryRows(); toast(`${list.length} designs added`);
  } });
}

function pickRowDesign(i) {
  designPicker({ single: true, exclude: usedDesigns(i), onDone: ([d]) => {
    const r = entryRows[i]; if (!r || !d) return;
    r.design_no = d.design_no;
    if (d.price != null && (r.rate === "" || r._autoRate)) { r.rate = d.price; r._autoRate = true; }
    renderEntryRows();
  } });
}

/* Colours come from the Production FMS colour list (prod_lists → mto_color_options): pick only, never typed. */
function pickColors(current, done, title = "Select colours (one or more)") {
  const sel = new Set(current);
  const all = [...S.colors, ...current.filter(c => !S.colors.includes(c))];   // old entries may hold a colour no longer in the list
  openDialog(title, `
    <div class="row" style="gap:8px;align-items:center">
      <input id="cpSearch" placeholder="🔍 Search colour (e.g. pink, navy, off-white)" autocomplete="off" style="flex:1">
      <b id="cpCount" class="small"></b>
    </div>
    <div class="chips" id="cpSel" style="margin-top:8px"></div>
    <div class="colorgrid" id="cpGrid" style="margin-top:10px">${all.map(n => `<label data-n="${esc(n.toLowerCase())}"><input type="checkbox" value="${esc(n)}" ${sel.has(n) ? "checked" : ""}><i class="dot" style="background:${colorHex(n)}"></i>${esc(n)}</label>`).join("")
      || `<div class="muted">The Production FMS colour list is empty</div>`}</div>
    <div class="hint">Colours come from the Production FMS colour list. If one is missing, add it there, then refresh this page.</div>`,
    [["Clear", "", () => { sel.clear(); $$("#cpGrid input").forEach(x => (x.checked = false)); sync(); }, true],
     ["OK", "pri", () => { done(all.filter(n => sel.has(n))); closeDialog(); }]]);
  const sync = () => {
    $("#cpCount").textContent = `${sel.size} selected`;
    $("#cpSel").innerHTML = all.filter(n => sel.has(n)).map(n => `<span class="chip"><i class="dot" style="background:${colorHex(n)}"></i>${esc(n)}</span>`).join("");
  };
  $("#cpSearch").oninput = () => { const q = $("#cpSearch").value.trim().toLowerCase(); $$("#cpGrid label").forEach(l => (l.hidden = !!q && !l.dataset.n.includes(q))); };
  $("#cpGrid").onchange = e => { e.target.checked ? sel.add(e.target.value) : sel.delete(e.target.value); sync(); };
  sync(); $("#cpSearch").focus();
}

function clearEntry() {
  $("#entryForm").reset(); $("#enDate").value = todayISO(); $("#enClientInfo").textContent = "";
  entryRows = [blankRow()]; renderEntryRows(); $("#enMsg").textContent = "";
}

async function saveEntry(e) {
  e.preventDefault();
  const msg = $("#enMsg"); msg.className = "err";
  const items = entryRows.filter(r => r.design_no.trim());
  if (!items.length) { msg.textContent = "Select at least one design"; return; }
  const bad = items.filter(r => !S.designMap.has(norm(r.design_no))).map(r => r.design_no);
  if (bad.length) { msg.textContent = "These numbers are not in the Design FMS list. Remove them and pick from the list: " + bad.join(", "); return; }
  if (items.some(r => !(+r.qty > 0))) { msg.textContent = "Qty must be 1 or more on every line"; return; }
  const files = [...$("#enPhotos").files];
  const btn = $("#btnSave"); btn.disabled = true;
  try {
    let photo_urls = [];
    if (files.length) {
      if (!C.APPS_SCRIPT_URL) throw new Error("Photo upload needs APPS_SCRIPT_URL in config.js");
      for (let i = 0; i < files.length; i++) {
        msg.className = "muted"; msg.textContent = `Uploading photo ${i + 1}/${files.length} to Drive…`;
        photo_urls.push(await uploadPhoto(files[i], $("#enClient").value.trim(), $("#enDate").value));
      }
    }
    msg.textContent = "Saving…";
    await api.saveOrder({
      client_name: $("#enClient").value.trim(), phone: $("#enPhone").value.trim(), city: $("#enCity").value.trim(),
      order_date: $("#enDate").value, remarks: $("#enRemarks").value.trim(), photo_urls,
      items: items.map(r => ({ design_no: norm(r.design_no), is_manual: !S.designMap.has(norm(r.design_no)), colors: r.colors,
        qty: +r.qty, rate: r.rate === "" ? "" : +r.rate, note: r.note.trim() })),
    });
    await Promise.all([loadMasters(), loadOrders(S.loadedFrom)]);
    clearEntry(); msg.className = "okmsg"; msg.textContent = `✅ Saved (${items.length} designs)`;
    toast("Entry saved");
  } catch (err) { msg.className = "err"; msg.textContent = "❌ " + err.message; }
  finally { btn.disabled = false; }
}

/* ---------- Google Drive upload through Apps Script ---------- */
async function shrinkImage(file, max = 1600) {
  if (!file.type.startsWith("image/")) return { b64: await fileB64(file), type: file.type };
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const cv = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
  return { b64: cv.toDataURL("image/jpeg", 0.85).split(",")[1], type: "image/jpeg" };
}
const fileB64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(f); });

async function callScript(payload) {
  // text/plain body → browser preflight नहीं करता, Apps Script के साथ CORS आसान रहता है
  const res = await fetch(C.APPS_SCRIPT_URL, { method: "POST", body: JSON.stringify({ accessToken: await api.token(), ...payload }) });
  const j = await res.json().catch(() => ({ ok: false, error: "Bad response from Apps Script" }));
  if (!j.ok) throw new Error(j.error || "Apps Script error");
  return j;
}
async function uploadPhoto(file, client, date) {
  const { b64, type } = await shrinkImage(file);
  const name = `${date}_${client.replace(/[^\w\u0900-\u097F-]+/g, "_")}_${file.name.replace(/\.[^.]+$/, "")}.jpg`;
  return (await callScript({ action: "upload", filename: name, mimeType: type, data: b64, client, date })).url;
}

/* =====================================================================
   CUSTOMERS
   ===================================================================== */
function customerSummary(rows) {
  const m = new Map();
  for (const r of rows) {
    const c = m.get(r.client_id) || { id: r.client_id, name: r.client_name, phone: r.phone, city: r.city, visits: new Set(), first: r.order_date, last: r.order_date, qty: 0, value: 0, pending: 0 };
    c.visits.add(r.order_id);
    if (r.order_date < c.first) c.first = r.order_date;
    if (r.order_date > c.last) c.last = r.order_date;
    if (r.status !== "Cancelled") { c.qty += r.qty; c.value += r.qty * (r.rate || 0); }
    if (!["Dispatched", "Cancelled"].includes(r.status)) c.pending += r.qty;
    m.set(r.client_id, c);
  }
  return [...m.values()].map(c => ({ ...c, visits: c.visits.size })).sort((a, b) => b.last.localeCompare(a.last));
}

function renderCustomers() {
  const rows = filtered(); filterInfo(rows);
  const list = customerSummary(rows);
  $("#custBody").innerHTML = list.map(c => `
    <tr class="client-row" data-cid="${c.id}">
      <td><b>${esc(c.name)}</b></td><td class="small">${esc([c.phone, c.city].filter(Boolean).join(" · "))}</td>
      <td class="n">${c.visits}${c.visits > 1 ? " 🔁" : ""}</td><td>${fmtD(c.first)}</td><td>${fmtD(c.last)}</td>
      <td class="n">${c.qty}</td><td class="n">${inr(c.value)}</td>
      <td class="n">${c.pending ? `<span class="badge warn">${c.pending}</span>` : `<span class="badge ok">0</span>`}</td>
    </tr>`).join("") || `<tr><td colspan="8" class="muted">No data</td></tr>`;
}

/* एक लाइन = एक विज़िट: तारीख · डिज़ाइन (कलर ×qty), … · स्टेटस */
const visitLine = o => (o.items || []).map(i => `${norm(i.design_no)}${i.colors?.length ? " (" + i.colors.join("/") + ")" : ""} ×${i.qty}`).join(", ");

function timelineReport(cid) {
  const visits = S.orders.filter(o => o.client?.id === cid);
  const c = visits[0]?.client || S.clients.find(x => x.id === cid) || { name: "" };
  return {
    title: `Customer history — ${c.name}`,
    subtitle: `${visits.length} visits${c.city ? " · " + c.city : ""}${c.phone ? " · " + c.phone : ""}`,
    columns: [{ h: "Date", w: 12 }, { h: "Order (design, colours × qty)", w: 70 }, { h: "Qty", w: 8, n: 1 }, { h: "Value ₹", w: 12, n: 1 }, { h: "Status", w: 22 }],
    rows: visits.map(o => {
      const it = o.items || [];
      const st = {}; it.forEach(i => (st[i.status] = (st[i.status] || 0) + i.qty));
      return [fmtD(o.order_date), visitLine(o), it.reduce((s, i) => s + i.qty, 0),
        it.reduce((s, i) => s + i.qty * (i.rate ?? S.designMap.get(norm(i.design_no))?.price ?? 0), 0),
        Object.entries(st).map(([k, v]) => `${k} ${v}`).join(", ")];
    }),
    _visits: visits,
  };
}

function showTimeline(cid) {
  const rep = timelineReport(cid);
  openDialog(rep.title, `
    <div class="muted small" style="margin-bottom:8px">${esc(rep.subtitle)}</div>
    ${rep._visits.map((o, k) => `
      <div class="visit"><span class="d">${fmtD(o.order_date)}</span>
        <span class="muted small"> · ${rep.rows[k][2]} pcs · ₹${inr(rep.rows[k][3])} · ${esc(rep.rows[k][4])}</span>
        <div>${esc(visitLine(o))}</div>
        ${o.remarks ? `<div class="small muted">📝 ${esc(o.remarks)}</div>` : ""}
        ${o.photo_urls?.length ? `<div class="photos">${o.photo_urls.map((u, j) => `<a href="${esc(u)}" target="_blank" rel="noopener">📷 Photo ${j + 1}</a>`).join("")}</div>` : ""}
      </div>`).join("") || `<div class="muted">No visits</div>`}`,
    [["⬇ PDF", "", () => exportPdf(rep), true], ["⬇ Excel", "", () => exportXlsx(rep), true]]);
}

/* =====================================================================
   ORDERS / DISPATCH
   ===================================================================== */
function manualBadge(r) {
  if (!r.is_manual) return "";
  return r.verified ? `<span class="badge ok" title="Manual — verified">● Verified</span>`
    : `<span class="badge bad" title="Manual, not verified yet">● Manual</span> <button class="btn sm" data-verify="${r.id}" title="Correct: mark verified">✔</button>`;
}

function renderOrders() {
  const rows = filtered(); filterInfo(rows);
  const sum = (f) => rows.filter(f).reduce((s, r) => s + r.qty, 0);
  $("#ordKpis").innerHTML = [
    ["Total pcs", sum(() => true)], ["Pending", sum(r => r.status === "Pending")], ["In Production", sum(r => r.status === "In Production")],
    ["Ready", sum(r => r.status === "Ready")], ["Dispatched", sum(r => r.status === "Dispatched")],
    ["🔴 Unverified manual", rows.filter(r => r.is_manual && !r.verified).length],
  ].map(([k, v]) => `<div class="kpi"><b>${v}</b><span>${k}</span></div>`).join("");
  $("#ordBody").innerHTML = rows.map(r => `
    <tr>
      <td>${fmtD(r.order_date)}</td><td><a href="#" data-cid="${r.client_id}">${esc(r.client_name)}</a></td>
      <td><b>${esc(r.design_no)}</b> ${manualBadge(r)}</td>
      <td><span class="chips">${(r.colors || []).map(c => `<span class="chip"><i class="dot" style="background:${colorHex(c)}"></i>${esc(c)}</span>`).join("")}</span></td>
      <td class="n">${r.qty}</td><td class="n">${inr(r.rate)}</td>
      <td><select data-status="${r.id}">${STATUSES.map(s => `<option ${s === r.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
      <td><input type="date" data-disp="${r.id}" value="${esc(r.dispatched_on || "")}"></td>
    </tr>`).join("") || `<tr><td colspan="8" class="muted">No data</td></tr>`;
}

function findItem(id) { for (const o of S.orders) { const i = (o.items || []).find(x => x.id === id); if (i) return i; } }

async function patchItem(id, patch) {
  try { await api.updateItem(id, patch); Object.assign(findItem(id), patch); renderCurrent(); toast("Updated"); }
  catch (e) { toast("❌ " + e.message, 4000); renderCurrent(); }
}

function wireOrders() {
  $("#ordBody").addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.status) {
      const st = t.value, id = +t.dataset.status, cur = findItem(id);
      patchItem(id, { status: st, dispatched_on: st === "Dispatched" ? (cur.dispatched_on || todayISO()) : cur.dispatched_on });
    }
    if (t.dataset.disp) patchItem(+t.dataset.disp, t.value ? { dispatched_on: t.value, status: "Dispatched" } : { dispatched_on: null });
  });
  document.addEventListener("click", e => {
    const v = e.target.closest("[data-verify]"); if (v) patchItem(+v.dataset.verify, { verified: true });
    const a = e.target.closest("[data-cid]"); if (a) { e.preventDefault(); showTimeline(+a.dataset.cid); }
    const d = e.target.closest("[data-design]"); if (d) { e.preventDefault(); showDesign(d.dataset.design); }
  });
}

/* =====================================================================
   DESIGN DEMAND
   ===================================================================== */
function computeDemand(rows) {
  const m = new Map();
  for (const r of rows) {
    if (r.status === "Cancelled") continue;
    const d = m.get(r.design_no) || { design_no: r.design_no, name: S.designMap.get(r.design_no)?.design_name || "", is_manual: !S.designMap.has(r.design_no),
      orders: new Set(), clients: new Set(), total_qty: 0, total_value: 0, rateQty: 0, rateSum: 0, dispatched: 0, pending: 0, last: "" };
    d.orders.add(r.order_id); d.clients.add(r.client_id);
    d.total_qty += r.qty;
    if (r.rate != null) { d.total_value += r.qty * r.rate; d.rateSum += r.qty * r.rate; d.rateQty += r.qty; }
    if (r.status === "Dispatched") d.dispatched += r.qty; else d.pending += r.qty;
    if (r.order_date > d.last) d.last = r.order_date;
    m.set(r.design_no, d);
  }
  const list = [...m.values()].map(d => ({ ...d, orders: d.orders.size, clients: d.clients.size, avg_rate: d.rateQty ? d.rateSum / d.rateQty : null }));
  list.forEach(d => (d.score = hitScore(d, list)));
  return list;
}

/* ---------------------------------------------------------------------
   Hit score: तय करता है कि कौन सी डिज़ाइन "हिट" है।
   d    = { total_qty, orders, clients, avg_rate, total_value, pending, last }
   list = सारी डिज़ाइनें (max/min निकालने के लिए)
   बड़ा नंबर = ज़्यादा हिट। Top / Low / फाउंडर ईमेल — सब इसी से sort होते हैं।
   --------------------------------------------------------------------- */
function hitScore(d, list) {
  // नियम: ग्राहक संख्या सबसे ज़रूरी, बराबर हो तो Qty से फ़ैसला।
  // ग्राहक संख्या को (सबसे बड़ी Qty + 1) से गुणा करते हैं, ताकि एक ज़्यादा ग्राहक
  // हमेशा किसी भी Qty के फ़र्क से भारी पड़े।
  const maxQty = Math.max(...list.map(x => x.total_qty), 0);
  return d.clients * (maxQty + 1) + d.total_qty;
}

const percentile = (arr, p) => { const a = arr.filter(x => x != null).sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : 0; };
const SORTS = { score: (a, b) => b.score - a.score, qty: (a, b) => b.total_qty - a.total_qty, rate: (a, b) => (b.avg_rate || 0) - (a.avg_rate || 0),
  value: (a, b) => b.total_value - a.total_value, clients: (a, b) => b.clients - a.clients, pending: (a, b) => b.pending - a.pending };

function demandSets(rows) {
  const list = computeDemand(rows);
  const byScore = [...list].sort(SORTS.score);
  const p75 = percentile(list.map(d => d.avg_rate), 0.75);
  return { list, top: byScore.slice(0, 10), low: [...byScore].reverse().slice(0, 10),
    premium: list.filter(d => d.avg_rate != null && d.avg_rate >= p75).sort(SORTS.qty).slice(0, 10), p75 };
}

function renderDesigns() {
  const rows = filtered(); filterInfo(rows);
  const { list, top, low, premium } = demandSets(rows);
  $("#dsKpis").innerHTML = [["Designs", list.length], ["Total pcs", list.reduce((s, d) => s + d.total_qty, 0)],
    ["Total ₹", inr(list.reduce((s, d) => s + d.total_value, 0))], ["Pcs pending dispatch", list.reduce((s, d) => s + d.pending, 0)]]
    .map(([k, v]) => `<div class="kpi"><b>${v}</b><span>${k}</span></div>`).join("");
  const li = (d, k) => `<li data-design="${esc(d.design_no)}"><b>${esc(d.design_no)}</b><span class="muted small">${esc(d.name)}</span><span class="k">${k}</span></li>`;
  $("#rkTop").innerHTML = top.map(d => li(d, `${d.total_qty} pcs · ${d.clients} customers`)).join("") || "<li class=muted>—</li>";
  $("#rkPremium").innerHTML = premium.map(d => li(d, `₹${inr(d.avg_rate)} · ${d.total_qty} pcs`)).join("") || "<li class=muted>—</li>";
  $("#rkLow").innerHTML = low.map(d => li(d, `${d.total_qty} pcs`)).join("") || "<li class=muted>—</li>";
  const sorted = [...list].sort(SORTS[$("#dsSort").value]);
  $("#dsBody").innerHTML = sorted.map((d, i) => `
    <tr class="client-row" data-design="${esc(d.design_no)}">
      <td>${i + 1}</td><td><b>${esc(d.design_no)}</b> ${d.is_manual ? '<span class="badge bad">Manual</span>' : ""}<div class="small muted">${esc(d.name)}</div></td>
      <td class="n">${d.clients}</td><td class="n">${d.orders}</td><td class="n"><b>${d.total_qty}</b></td><td class="n">${inr(d.avg_rate)}</td>
      <td class="n">${inr(d.total_value)}</td><td class="n">${d.dispatched}</td><td class="n">${d.pending ? `<span class="badge warn">${d.pending}</span>` : 0}</td>
      <td class="n">${inr(d.score)}</td><td>${fmtD(d.last)}</td>
    </tr>`).join("") || `<tr><td colspan="11" class="muted">No data</td></tr>`;
}

function designReport(dn) {
  const rows = filtered().filter(r => r.design_no === dn);
  const m = S.designMap.get(dn);
  return {
    title: `Design ${dn}${m?.design_name ? " — " + m.design_name : ""}`,
    subtitle: `${new Set(rows.map(r => r.client_id)).size} customers · ${rows.reduce((s, r) => s + r.qty, 0)} pcs${m?.price ? " · Master price ₹" + inr(m.price) : ""}`,
    columns: [{ h: "Date", w: 12 }, { h: "Customer", w: 28 }, { h: "Colours", w: 28 }, { h: "Qty", w: 8, n: 1 }, { h: "Rate ₹", w: 10, n: 1 }, { h: "Status", w: 14 }, { h: "Dispatched", w: 12 }],
    rows: rows.map(r => [fmtD(r.order_date), r.client_name, (r.colors || []).join(", "), r.qty, r.rate ?? "", r.status, fmtD(r.dispatched_on)]),
  };
}
function showDesign(dn) {
  const rep = designReport(dn);
  openDialog(rep.title, `<div class="muted small" style="margin-bottom:8px">${esc(rep.subtitle)}</div>
    <div class="tbl-wrap"><table><thead><tr>${rep.columns.map(c => `<th class="${c.n ? "n" : ""}">${c.h}</th>`).join("")}</tr></thead>
    <tbody>${rep.rows.map(r => `<tr>${r.map((v, i) => `<td class="${rep.columns[i].n ? "n" : ""}">${esc(rep.columns[i].n ? inr(v) : v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
    [["⬇ PDF", "", () => exportPdf(rep), true], ["⬇ Excel", "", () => exportXlsx(rep), true]]);
}

/* =====================================================================
   REPORTS (same object feeds PDF, Excel and founder email)
   ===================================================================== */
function periodText() { const f = F(); return `Period: ${fmtD(f.from || S.loadedFrom)} to ${fmtD(f.to || todayISO())}`; }

const REPORTS = {
  customers() {
    const list = customerSummary(filtered());
    return { title: "Customer Report", subtitle: periodText(),
      columns: [{ h: "Customer", w: 28 }, { h: "Phone", w: 14 }, { h: "City", w: 14 }, { h: "Visits", w: 8, n: 1 }, { h: "First visit", w: 12 }, { h: "Last visit", w: 12 }, { h: "Total qty", w: 10, n: 1 }, { h: "Total ₹", w: 14, n: 1 }, { h: "Pending qty", w: 11, n: 1 }],
      rows: list.map(c => [c.name, c.phone, c.city, c.visits, fmtD(c.first), fmtD(c.last), c.qty, c.value, c.pending]) };
  },
  orders() {
    return { title: "Order & Dispatch Report", subtitle: periodText(),
      columns: [{ h: "Date", w: 11 }, { h: "Customer", w: 24 }, { h: "Design", w: 12 }, { h: "Check", w: 10 }, { h: "Colours", w: 26 }, { h: "Qty", w: 7, n: 1 }, { h: "Rate ₹", w: 10, n: 1 }, { h: "Status", w: 13 }, { h: "Dispatched", w: 11 }],
      rows: filtered().map(r => [fmtD(r.order_date), r.client_name, r.design_no, r.is_manual ? (r.verified ? "Verified" : "MANUAL") : "", (r.colors || []).join(", "), r.qty, r.rate ?? "", r.status, fmtD(r.dispatched_on)]) };
  },
  designs(limit) {
    const list = computeDemand(filtered()).sort(SORTS[$("#dsSort").value]);
    return { title: limit ? `Hit Designs — Top ${limit}` : "Design Demand Report", subtitle: periodText() + ` · sorted by ${$("#dsSort").selectedOptions[0].text}`,
      columns: [{ h: "#", w: 5, n: 1 }, { h: "Design", w: 12 }, { h: "Name", w: 22 }, { h: "Customers", w: 10, n: 1 }, { h: "Orders", w: 8, n: 1 }, { h: "Qty", w: 8, n: 1 }, { h: "Avg rate ₹", w: 11, n: 1 }, { h: "Total ₹", w: 13, n: 1 }, { h: "Dispatched", w: 10, n: 1 }, { h: "Pending", w: 9, n: 1 }, { h: "Last order", w: 11 }],
      rows: (limit ? list.slice(0, limit) : list).map((d, i) => [i + 1, d.design_no, d.name, d.clients, d.orders, d.total_qty, d.avg_rate == null ? "" : Math.round(d.avg_rate), d.total_value, d.dispatched, d.pending, fmtD(d.last)]) };
  },
};

const fileName = rep => `${rep.title.replace(/[^\w-]+/g, "_")}_${todayISO()}`;

async function exportXlsx(rep) {
  const wb = new ExcelJS.Workbook(); wb.creator = C.COMPANY_NAME;
  const ws = wb.addWorksheet("Report", {
    pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.6, header: 0.3, footer: 0.3 }, printTitlesRow: "4:4", horizontalCentered: true },
    headerFooter: { oddFooter: `&L${C.COMPANY_NAME}&C${rep.title}&RPage &P of &N` },
    views: [{ state: "frozen", ySplit: 4 }],
  });
  const n = rep.columns.length;
  ws.columns = rep.columns.map(c => ({ width: c.w || 14 }));
  ws.mergeCells(1, 1, 1, n); ws.getCell(1, 1).value = `${C.COMPANY_NAME} — ${rep.title}`; ws.getCell(1, 1).font = { bold: true, size: 14 };
  ws.mergeCells(2, 1, 2, n); ws.getCell(2, 1).value = `${rep.subtitle} · Generated ${fmtD(todayISO())}`; ws.getCell(2, 1).font = { italic: true, color: { argb: "FF666666" } };
  const head = ws.getRow(4); head.values = rep.columns.map(c => c.h);
  head.eachCell(c => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF8C6B3A" } }; c.alignment = { vertical: "middle", wrapText: true }; });
  rep.rows.forEach((r, i) => {
    const row = ws.addRow(r);
    row.eachCell({ includeEmpty: true }, (c, j) => {
      c.border = { bottom: { style: "hair", color: { argb: "FFCCCCCC" } } };
      c.alignment = { vertical: "top", wrapText: true, horizontal: rep.columns[j - 1]?.n ? "right" : "left" };
      if (rep.columns[j - 1]?.n && typeof c.value === "number") c.numFmt = "#,##0";
      if (i % 2) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFBF5E9" } };
      if (c.value === "MANUAL") c.font = { bold: true, color: { argb: "FFB42318" } };
    });
  });
  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + rep.rows.length, column: n } };
  const buf = await wb.xlsx.writeBuffer();
  download(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), fileName(rep) + ".xlsx");
}

function buildPdf(rep) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  // jsPDF के default font में हिंदी अक्षर नहीं होते, इसलिए PDF में ₹ की जगह Rs.
  const clean = v => String(v ?? "").replace(/₹/g, "Rs.");
  doc.setFontSize(14); doc.setFont("helvetica", "bold"); doc.text(clean(`${C.COMPANY_NAME} — ${rep.title}`), 12, 14);
  doc.setFontSize(9); doc.setFont("helvetica", "normal"); doc.setTextColor(100); doc.text(clean(`${rep.subtitle} · Generated ${fmtD(todayISO())}`), 12, 20);
  doc.autoTable({
    startY: 25, head: [rep.columns.map(c => clean(c.h))],
    body: rep.rows.map(r => r.map((v, i) => (rep.columns[i].n && typeof v === "number" ? inr(v) : clean(v)))),
    styles: { fontSize: 8, cellPadding: 1.6, overflow: "linebreak", valign: "top" },
    headStyles: { fillColor: [140, 107, 58], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [251, 245, 233] },
    columnStyles: Object.fromEntries(rep.columns.map((c, i) => [i, { halign: c.n ? "right" : "left" }])),
    margin: { left: 10, right: 10, bottom: 14 }, showHead: "everyPage",
    didParseCell: h => { if (h.section === "body" && h.cell.raw === "MANUAL") { h.cell.styles.textColor = [180, 35, 24]; h.cell.styles.fontStyle = "bold"; } },
    didDrawPage: () => { doc.setFontSize(8); doc.setTextColor(120); doc.text(`Page ${doc.internal.getNumberOfPages()}`, W - 22, H - 6); doc.text(C.COMPANY_NAME, 10, H - 6); },
  });
  return doc;
}
const exportPdf = rep => buildPdf(rep).save(fileName(rep) + ".pdf");

function download(blob, name) { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }

/* ---------- Founder email (one click, no AI needed — Apps Script MailApp) ---------- */
function founderEmail() {
  const rep = REPORTS.designs(20);
  rep.subtitle = periodText() + " · sorted by Hit score";
  const prevSort = $("#dsSort").value; $("#dsSort").value = "score";
  const fresh = REPORTS.designs(20); $("#dsSort").value = prevSort;
  fresh.subtitle = rep.subtitle;
  const table = `<table style="border-collapse:collapse;font:13px Arial">
    <tr>${fresh.columns.map(c => `<th style="background:#8c6b3a;color:#fff;padding:6px;text-align:${c.n ? "right" : "left"}">${esc(c.h)}</th>`).join("")}</tr>
    ${fresh.rows.map((r, k) => `<tr style="background:${k % 2 ? "#fbf5e9" : "#fff"}">${r.map((v, i) => `<td style="padding:5px 6px;border-bottom:1px solid #eee;text-align:${fresh.columns[i].n ? "right" : "left"}">${esc(fresh.columns[i].n && typeof v === "number" ? inr(v) : v)}</td>`).join("")}</tr>`).join("")}</table>`;
  const subject = `${C.COMPANY_NAME}: Hit Designs report (${fmtD(todayISO())})`;
  openDialog("Send hit design report to founder", `
    <div class="small muted" style="margin-bottom:8px">Subject: <b>${esc(subject)}</b><br>The email address comes from the Apps Script setting (FOUNDER_EMAIL). A PDF is attached.</div>
    <div class="tbl-wrap">${table}</div>`,
    [["Send 📧", "pri", async (btn) => {
      if (!C.APPS_SCRIPT_URL) { toast("APPS_SCRIPT_URL is missing in config.js. Downloading the PDF instead.", 4500); exportPdf(fresh); return; }
      btn.disabled = true; btn.textContent = "Sending…";
      try {
        const pdf = buildPdf(fresh).output("datauristring").split(",")[1];
        const r = await callScript({ action: "email", subject, html: `<p>Hit designs (${esc(fresh.subtitle)})</p>${table}<p style="color:#888;font-size:12px">Sent from MTO FMS by ${esc(C.USER_LABEL || "")}</p>`, pdfBase64: pdf, filename: fileName(fresh) + ".pdf" });
        closeDialog(); toast(`✅ Email sent (${r.to || "founder"})`, 4000);
      } catch (e) { btn.disabled = false; btn.textContent = "Send 📧"; toast("❌ " + e.message, 5000); }
    }]]);
}

/* =====================================================================
   DIALOG + NAV + BOOT
   ===================================================================== */
function openDialog(title, html, actions = []) {
  $("#dlgTitle").textContent = title; $("#dlgBody").innerHTML = html; $("#dlgTools").innerHTML = ""; $("#dlgFoot").innerHTML = "";
  actions.forEach(([label, cls, fn]) => {
    const b = Object.assign(document.createElement("button"), { type: "button", className: `btn ${cls}`, textContent: label });
    b.onclick = () => fn(b); $("#dlgFoot").append(b);
  });
  if (!$("#dlg").open) $("#dlg").showModal();
}
const closeDialog = () => $("#dlg").close();

function renderCurrent() {
  ({ customers: renderCustomers, orders: renderOrders, designs: renderDesigns })[S.view]?.();
}

const HERO = {
  entry: ["New Entry", "Visit date, client name and every design of the order in a single entry."],
  customers: ["Customers", "Who came how many times, and what they ordered on each visit."],
  orders: ["Orders / Dispatch", "Status and dispatch date of every order line."],
  designs: ["Design Demand", "Which designs are hits, which are slow, and what is pending dispatch."],
};

function showView(v) {
  $("#heroTitle").textContent = HERO[v][0]; $("#heroSub").textContent = HERO[v][1];
  S.view = v;
  $$("nav.tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === v));
  $$("section.view").forEach(s => s.classList.toggle("on", s.id === "v-" + v));
  const fb = $("#filterBar"); fb.hidden = v === "entry";
  if (v !== "entry") $("#v-" + v).prepend(fb);
  renderCurrent();
}

/* Design FMS Sheet के नए नंबर पीछे-पीछे (background में) ले आओ; फ़ेल हो तो ऐप चलता रहे */
async function syncDesignsFromSheet() {
  if (DEMO || !C.APPS_SCRIPT_URL) return;
  try {
    const r = await callScript({ action: "designs" });
    if (r.designs?.length) { await api.syncDesigns(r.designs); await loadMasters(); }
  } catch (e) { console.warn("Design sync:", e.message); }
}

async function startApp() {
  $("#login").hidden = true; $("#app").hidden = false;
  $("#modeTag").textContent = DEMO ? "DEMO: data stays in this browser" : "LIVE · Supabase";
  const sess = await api.session(); $("#whoami").textContent = `${C.USER_LABEL || ""} · ${sess?.user?.email || ""}`;
  $("#fStatus").innerHTML = `<option value="">All</option>` + STATUSES.map(s => `<option>${s}</option>`).join("");
  const from = addDays(todayISO(), -365);
  $("#fFrom").value = from;
  try { await Promise.all([loadMasters(), loadOrders(from)]); }
  catch (e) { toast("❌ Could not load data: " + e.message, 6000); }
  wireEntry(); wireOrders(); showView("entry"); syncDesignsFromSheet();
  $$("nav.tabs button").forEach(b => (b.onclick = () => showView(b.dataset.tab)));
  ["fFrom", "fTo", "fClient", "fDesign", "fStatus", "fManual"].forEach(id => $("#" + id).addEventListener(id.match(/fClient|fDesign/) ? "input" : "change", onFilterChange));
  $("#btnReset").onclick = () => { ["fTo", "fClient", "fDesign", "fStatus", "fManual"].forEach(id => ($("#" + id).value = "")); $("#fFrom").value = S.loadedFrom; renderCurrent(); };
  $("#dsSort").onchange = renderDesigns;
  $$("[data-export]").forEach(b => (b.onclick = () => { const rep = REPORTS[b.dataset.export](); b.dataset.fmt === "pdf" ? exportPdf(rep) : exportXlsx(rep); }));
  $("#btnFounder").onclick = founderEmail;
  $("#dlg").addEventListener("click", e => { if (e.target.closest("[data-close]") || e.target === $("#dlg")) closeDialog(); });
  $("#btnLogout").onclick = async () => { await api.signOut(); location.reload(); };
}

async function boot() {
  if (await api.session()) return startApp();
  $("#login").hidden = false;
  $("#loginForm").onsubmit = async e => {
    e.preventDefault(); $("#lgMsg").textContent = "";
    try { await api.signIn($("#lgEmail").value.trim(), $("#lgPass").value); startApp(); }
    catch (err) { $("#lgMsg").textContent = "Login failed: " + err.message; }
  };
}
boot();
})();
