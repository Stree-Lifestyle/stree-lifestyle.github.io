/* =====================================================================
   MTO FMS — app.js
   Data: Supabase (live)  |  Photos + Founder email: Google Apps Script
   ===================================================================== */
(() => {
"use strict";

const C = window.MTO_CONFIG || {};
const DEMO = !C.SUPABASE_URL || !C.SUPABASE_ANON_KEY;
const STATUSES = ["Pending", "In Production", "Ready", "Dispatched", "Cancelled"];
const MAX_DEADLINE_DAYS = 60;   // a deadline can be at most 60 days after the order date
const BUFFER_DAYS = 10;         // production must finish this many days before the deadline
const DEMO_SIZES = ["S TO XL", "S TO 2XL", "S TO 3XL", "M TO 2XL", "M TO 3XL", "L TO 3XL", "L TO 5XL", "XL TO 6XL", "3XL TO 5XL"];
const DISCLAIMER = "Style No. mentioned as per Program Sheet & approved by Production only.";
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
          .select("id,order_date,remarks,photo_urls,client:mto_clients(id,name,phone,city),items:mto_order_items(*,photos:mto_item_photos(id,pos,drive_url))")
          .gte("order_date", from).order("order_date", { ascending: false }).order("id", { ascending: false })
          .range(i, i + page - 1));
        out.push(...rows);
        if (rows.length < page) break;
      }
      return out;
    },
    async saveOrder(p) { return ck(await sb.rpc("mto_save_order", { p })); },
    async updateItem(id, patch) { ck(await sb.from("mto_order_items").update(patch).eq("id", id)); },
    async sizes() { return ck(await sb.from("mto_size_options").select("name").order("pos")).map(x => x.name); },
    async thumbs(ids) { return ck(await sb.from("mto_item_photos").select("id,thumb").in("id", ids)); },
    async setDeadline(id, date) { return ck(await sb.rpc("mto_set_deadline", { p_item_id: id, p_date: date })); },
    async deleteItem(id) { return ck(await sb.rpc("mto_delete_item", { p_item_id: id })); },
    async deleteOrder(id) { return ck(await sb.rpc("mto_delete_order", { p_order_id: id })); },
    async deleteLog() { return ck(await sb.from("mto_delete_log").select("*").order("deleted_at", { ascending: false }).limit(1000)); },
    async register() { return ck(await sb.from("mto_style_register").select("style_no,registered_by,registered_at").order("style_no")); },
    async updateOrder(id, p) { return ck(await sb.rpc("mto_update_order", { p_order_id: id, p })); },
    async addPhotos(itemId, list, startPos = 0) { ck(await sb.from("mto_item_photos").insert(list.map((ph, k) => ({ item_id: itemId, pos: startPos + k, drive_url: ph.url || null, thumb: ph.thumb })))); },
    async removePhoto(id) { ck(await sb.from("mto_item_photos").delete().eq("id", id)); },
    async news() { return ck(await sb.from("portal_news").select("id,kind,title,body,created_at").eq("system", "mto").order("id", { ascending: false }).limit(100)); },
    async editLog() { return ck(await sb.from("mto_edit_log").select("*").order("edited_at", { ascending: false }).order("id", { ascending: false }).limit(2000)); },
  };
}

function makeDemoApi() {
  const KEY = "mto_demo_v3";
  const designs = Array.from({ length: 40 }, (_, i) => ({
    design_no: "D-" + (101 + i), design_name: ["Anarkali", "Kurti Set", "Lehenga", "Co-ord", "Sharara"][i % 5] + " " + (101 + i),
    stage: ["Design", "Production", "Ready"][i % 3], price: 650 + ((i * 137) % 2400),
  }));
  const seed = () => {
    const db = { seq: 1, clients: [], orders: [], items: [], photos: [], dellog: [], editlog: [] };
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
          qty: 2 + ((k * 3) % 9), sets: 1 + (k % 3), size: DEMO_SIZES[k % DEMO_SIZES.length], rate: ds.price, status: STATUSES[k % 4], dispatched_on: null, note: "",
          deadline: addDays(t, d + 60 - (k % 3) * 25), deadline_original: addDays(t, d + 60 - (k % 3) * 25), deadline_revisions: k % 7 === 0 ? 1 : 0 });
      }
    });
    db.items[1].design_no = "X-900"; db.items[1].is_manual = true; db.items[1].verified = false;
    return db;
  };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { return seed(); } };
  const save = db => localStorage.setItem(KEY, JSON.stringify(db));
  let db = load(); save(db);
  const txt = v => (v == null ? null : Array.isArray(v) ? v.join(", ") : typeof v === "object" ? JSON.stringify(v) : String(v));
  const elogRaw = row => db.editlog.unshift({ id: db.seq++, edited_at: new Date().toISOString(), edited_by: "demo@local", ...row });
  const elog = (entity, it, field, a, b) => { const o = db.orders.find(x => x.id === it.order_id);
    elogRaw({ entity, order_id: it.order_id, item_id: it.id, client_name: db.clients.find(c => c.id === o.client_id)?.name, order_date: o.order_date, design_no: it.design_no, field, old_value: txt(a), new_value: txt(b) }); };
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
        .map(o => ({ ...o, client: db.clients.find(c => c.id === o.client_id), items: db.items.filter(i => i.order_id === o.id)
          .map(i => ({ ...i, photos: db.photos.filter(p => p.item_id === i.id).map(p => ({ id: p.id, pos: p.pos, drive_url: p.drive_url })) })) }));
    },
    async saveOrder(p) {
      let c = db.clients.find(x => x.name.trim().toLowerCase() === p.client_name.trim().toLowerCase());
      if (!c) { c = { id: db.seq++, name: p.client_name.trim(), phone: p.phone, city: p.city }; db.clients.push(c); }
      else { c.phone = p.phone || c.phone; c.city = p.city || c.city; }
      const oid = db.seq++;
      db.orders.push({ id: oid, client_id: c.id, order_date: p.order_date, remarks: p.remarks, photo_urls: p.photo_urls });
      if (p.deadline && (p.deadline < p.order_date || p.deadline > addDays(p.order_date, MAX_DEADLINE_DAYS))) throw new Error("Deadline must be within 60 days of the order date");
      p.items.forEach(x => {
        const iid = db.seq++;
        db.items.push({ id: iid, order_id: oid, design_no: norm(x.design_no), is_manual: x.is_manual, verified: !x.is_manual,
          colors: x.colors, color_qty: x.color_qty || null, qty: Math.max(1, +x.qty || 1), sets: +x.sets || null, size: x.size || null, rate: x.rate === "" ? null : +x.rate, status: "Pending", dispatched_on: null, note: x.note,
          deadline: p.deadline || null, deadline_original: p.deadline || null, deadline_revisions: 0 });
        (x.photos || []).forEach((ph, k) => db.photos.push({ id: db.seq++, item_id: iid, pos: k, drive_url: ph.url || null, thumb: ph.thumb }));
      });
      save(db); return oid;
    },
    async updateItem(id, patch) {
      const it = db.items.find(i => i.id === id);
      Object.keys(patch).forEach(k => { if (txt(it[k]) !== txt(patch[k])) elog("line", it, k, it[k], patch[k]); });
      Object.assign(it, patch); if ("is_manual" in patch) it.verified = !patch.is_manual; save(db);
    },
    async updateOrder(id, p) {
      const o = db.orders.find(x => x.id === id), oldC = db.clients.find(c => c.id === o.client_id);
      let c = db.clients.find(x => x.name.trim().toLowerCase() === p.client_name.toLowerCase());
      if (!c) { c = { id: db.seq++, name: p.client_name, phone: p.phone, city: p.city }; db.clients.push(c); }
      const base = { order_id: id, client_name: c.name, order_date: p.order_date };
      ["phone", "city"].forEach(k => { if ((c[k] || "") !== p[k]) { elogRaw({ entity: "client", client_name: c.name, field: k, old_value: c[k] || null, new_value: p[k] || null }); c[k] = p[k]; } });
      if (c.id !== oldC.id) elogRaw({ entity: "visit", ...base, field: "client", old_value: oldC.name, new_value: c.name });
      if (o.order_date !== p.order_date) elogRaw({ entity: "visit", ...base, field: "order_date", old_value: o.order_date, new_value: p.order_date });
      if ((o.remarks || "") !== p.remarks) elogRaw({ entity: "visit", ...base, field: "remarks", old_value: o.remarks || null, new_value: p.remarks || null });
      Object.assign(o, { client_id: c.id, order_date: p.order_date, remarks: p.remarks }); save(db); return c.id;
    },
    async addPhotos(itemId, list, startPos = 0) {
      const it = db.items.find(i => i.id === itemId);
      list.forEach((ph, k) => { db.photos.push({ id: db.seq++, item_id: itemId, pos: startPos + k, drive_url: ph.url || null, thumb: ph.thumb }); elog("photo", it, "photo", null, "photo added"); });
      save(db);
    },
    async removePhoto(id) {
      const ph = db.photos.find(p => p.id === id); if (!ph) return;
      elog("photo", db.items.find(i => i.id === ph.item_id), "photo", "photo", "photo removed");
      db.photos = db.photos.filter(p => p.id !== id); save(db);
    },
    async news() { return [
      { id: 2, kind: "New", title: "Har colour ka apna size", body: "Colours me har colour ke aage Sets, Pcs ke saath ab Size ka box bhi hai.", created_at: new Date().toISOString() },
      { id: 1, kind: "New", title: "What's new tab", body: "MTO FMS me jo bhi naya hoga, yahan dikhega.", created_at: new Date(Date.now() - 864e5).toISOString() }]; },
    async editLog() { return db.editlog; },
    async sizes() { return DEMO_SIZES; },
    async thumbs(ids) { return db.photos.filter(p => ids.includes(p.id)).map(p => ({ id: p.id, thumb: p.thumb })); },
    async setDeadline(id, date) {
      const it = db.items.find(i => i.id === id), od = db.orders.find(o => o.id === it.order_id).order_date;
      if (!it.deadline) { if (date < od || date > addDays(od, MAX_DEADLINE_DAYS)) throw new Error("Deadline must be within 60 days of the order date"); it.deadline = it.deadline_original = date; }
      else { if (date < todayISO() || date > addDays(todayISO(), 60)) throw new Error("Revised deadline must be between today and 60 days from today"); elog("line", it, "deadline", it.deadline, date); it.deadline = date; it.deadline_revisions = (it.deadline_revisions || 0) + 1; }
      save(db); return { ...it };
    },
    async deleteItem(id) {
      const it = db.items.find(i => i.id === id), o = db.orders.find(x => x.id === it.order_id);
      db.dellog.unshift({ id: db.seq++, deleted_at: new Date().toISOString(), deleted_by: "demo@local", kind: "line", client_name: db.clients.find(c => c.id === o.client_id)?.name, order_date: o.order_date, design_no: it.design_no, lines: 1, qty: it.qty });
      db.items = db.items.filter(i => i.id !== id); db.photos = db.photos.filter(p => p.item_id !== id);
      if (!db.items.some(i => i.order_id === o.id)) db.orders = db.orders.filter(x => x.id !== o.id);
      save(db); return 1;
    },
    async deleteOrder(id) {
      const o = db.orders.find(x => x.id === id), its = db.items.filter(i => i.order_id === id);
      db.dellog.unshift({ id: db.seq++, deleted_at: new Date().toISOString(), deleted_by: "demo@local", kind: "visit", client_name: db.clients.find(c => c.id === o.client_id)?.name, order_date: o.order_date, design_no: its.map(i => i.design_no).join(", "), lines: its.length, qty: its.reduce((s, i) => s + i.qty, 0) });
      const ids = its.map(i => i.id);
      db.items = db.items.filter(i => i.order_id !== id); db.photos = db.photos.filter(p => !ids.includes(p.item_id)); db.orders = db.orders.filter(x => x.id !== id);
      save(db); return its.length;
    },
    async deleteLog() { return db.dellog; },
    async register() { return [...new Set(db.items.filter(i => i.is_manual).map(i => i.design_no))].sort().map(style_no => ({ style_no, registered_by: "demo@local" })); },
  };
}

const api = DEMO ? makeDemoApi() : makeSupabaseApi();

/* =====================================================================
   STATE
   ===================================================================== */
const S = { designs: [], designMap: new Map(), registered: [], regSet: new Set(), clients: [], colors: [], sizes: [], orders: [], dellog: [], editlog: [], loadedFrom: null, rows: [], view: "entry" };

async function loadMasters() {
  const [d, c, col, sz, reg] = await Promise.all([api.designs(), api.clients(), api.colors(), api.sizes().catch(() => []), api.register().catch(() => [])]);
  S.colors = col; S.sizes = sz;
  S.designs = d; S.designMap = new Map(d.map(x => [norm(x.design_no), x]));
  S.clients = c;
  /* Style Nos. typed by hand earlier: listed again so nobody retypes them, but still Manual
     until Production has the number in its own list. */
  S.registered = reg.map(r => norm(r.style_no)).filter(k => k && !S.designMap.has(k))
    .map(k => ({ design_no: k, design_name: "", stage: REG_LABEL, price: null, registered: true }));
  S.regSet = new Set(S.registered.map(x => x.design_no));
  $("#dlDesigns").innerHTML = [...d, ...S.registered].map(x => `<option value="${esc(x.design_no)}">${esc([x.design_name, x.stage, x.price ? "₹" + inr(x.price) : ""].filter(Boolean).join(" · "))}</option>`).join("");
  $("#dlColors").innerHTML = col.map(x => `<option value="${esc(x)}">`).join("");
  $("#dlClients").innerHTML = c.map(x => `<option value="${esc(x.name)}">${esc(x.city || "")}</option>`).join("");
}

async function loadOrders(from) {
  S.orders = await api.orders(from);
  S.orders.forEach(o => (o.items || []).forEach(i => { if (i.is_manual && !i.verified && S.designMap.has(norm(i.design_no))) i.verified = true; }));
  S.loadedFrom = from;
  S.dellog = await api.deleteLog().catch(() => []);
}

/* =====================================================================
   DEADLINE ZONES
   target = deadline − 10 days (buffer). Green until the target, amber inside the
   buffer, red once the deadline is missed or has ever been revised.
   ===================================================================== */
const dayDiff = (a, b) => Math.round((new Date(a + "T00:00:00") - new Date(b + "T00:00:00")) / 864e5);
const targetDate = dl => (dl ? addDays(dl, -BUFFER_DAYS) : "");

function deadlineZone(it, today = todayISO()) {
  if (it.status === "Cancelled") return { zone: "none", label: "" };
  if (!it.deadline) return { zone: "none", label: "No deadline" };
  const rev = it.deadline_revisions > 0;
  if (it.status === "Dispatched") {
    const late = (it.dispatched_on || today) > (it.deadline_original || it.deadline);
    return late || rev ? { zone: "red", label: late ? "Dispatched late" : "Done (revised)" } : { zone: "green", label: "Done on time" };
  }
  if (today > it.deadline) return { zone: "red", label: `Overdue ${dayDiff(today, it.deadline)}d` };
  if (rev) return { zone: "red", label: `Revised ×${it.deadline_revisions}` };
  if (today > targetDate(it.deadline)) return { zone: "amber", label: `In buffer · ${dayDiff(it.deadline, today)}d left` };
  return { zone: "green", label: `On track · ${dayDiff(targetDate(it.deadline), today)}d to target` };
}
const ZONE_CLASS = { red: "bad", amber: "warn", green: "ok", none: "mut" };

/* The latest date a REVISED deadline may be moved to. */
function revisedDeadlineLimit(it, today = todayISO()) {
  // TODO(human): decide how far a revised deadline may go. Default: 60 days from today.
  return addDays(today, 60);
}

/* =====================================================================
   PHOTOS — small pictures live in Supabase (mto_item_photos.thumb), loaded only when shown
   ===================================================================== */
const thumbCache = new Map();           // photo id → data URL
const okThumb = t => (typeof t === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(t) ? t : "");
async function ensureThumbs(ids) {
  const need = [...new Set(ids)].filter(id => id != null && !thumbCache.has(id));
  for (let i = 0; i < need.length; i += 60) {
    const part = need.slice(i, i + 60);
    try { (await api.thumbs(part)).forEach(r => thumbCache.set(r.id, okThumb(r.thumb))); } catch (e) { console.warn("thumbs:", e.message); }
    part.forEach(id => { if (!thumbCache.has(id)) thumbCache.set(id, ""); });
  }
}
const photoImgs = (photos, max = 3) => (photos || []).slice(0, max).map(p =>
  `<img class="ph" data-ph="${p.id}" data-url="${esc(p.drive_url || "")}" alt="photo" ${thumbCache.get(p.id) ? `src="${thumbCache.get(p.id)}"` : ""}>`).join("")
  + ((photos || []).length > max ? `<span class="small muted">+${photos.length - max}</span>` : "");
async function hydrateThumbs(root) {
  const imgs = [...root.querySelectorAll("img.ph[data-ph]:not([src])")];
  if (!imgs.length) return;
  await ensureThumbs(imgs.map(i => +i.dataset.ph));
  imgs.forEach(i => { const t = thumbCache.get(+i.dataset.ph); if (t) i.src = t; else i.classList.add("nophoto"); });
}
function wirePhotoZoom() {
  const z = $("#phZoom");
  document.addEventListener("mouseover", e => {
    const im = e.target.closest?.("img.ph"); if (!im || !im.src) return;
    z.src = im.src; z.style.display = "block";
    const r = im.getBoundingClientRect(), w = Math.min(420, innerWidth - 24);
    z.style.width = w + "px";
    z.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right + 12 + w > innerWidth ? r.left - w - 12 : r.right + 12)) + "px";
    z.style.top = Math.max(8, Math.min(innerHeight - 440, r.top - 60)) + "px";
  });
  document.addEventListener("mouseout", e => { if (e.target.closest?.("img.ph")) z.style.display = "none"; });
  document.addEventListener("click", e => { const im = e.target.closest?.("img.ph[data-url]"); if (im && im.dataset.url) window.open(im.dataset.url, "_blank", "noopener"); });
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
  design: norm($("#fDesign").value), status: $("#fStatus").value, manual: $("#fManual").value, zone: $("#fZone").value });

function filtered() {
  const f = F();
  return allItems().filter(r =>
    (!f.from || r.order_date >= f.from) && (!f.to || r.order_date <= f.to) &&
    (!f.client || r.client_name.toLowerCase().includes(f.client)) &&
    (!f.design || r.design_no.includes(f.design)) &&
    (!f.status || r.status === f.status) &&
    (!f.manual || (f.manual === "manual" ? r.is_manual : r.is_manual && !r.verified)) &&
    (!f.zone || deadlineZone(r).zone === f.zone));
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
const blankRow = () => ({ design_no: "", colors: [], cq: {}, size: "", sets: "", qty: 1, rate: "", note: "", photos: [] });
/* Size: several can be chosen. They are kept in the one "size" text as "S TO XL, L TO 5XL". */
const sizeList = s => String(s || "").split(/\s*,\s*/).filter(Boolean);
const sizeChips = s => sizeList(s).map(z => `<span class="chip">${esc(z)}</span>`).join("");
/* Colour-wise sets / pcs of one line: color_qty = { "BLACK": { sets: 5, qty: 10 }, … }.
   Only colours of the line that have a number are kept. */
const cqNum = v => (v === "" || v == null ? 0 : +v);
const cqClean = (cq, colors) => {
  const o = {};
  (colors || []).forEach(c => { const st = cqNum(cq?.[c]?.sets), q = cqNum(cq?.[c]?.qty); const z = sizeList(cq?.[c]?.size).join(", "); if (st || q || z) o[c] = { ...(st ? { sets: st } : {}), ...(q ? { qty: q } : {}), ...(z ? { size: z } : {}) }; });
  return Object.keys(o).length ? o : null;
};
const cqSum = (cq, k) => Object.values(cq || {}).reduce((t, v) => t + (+v?.[k] || 0), 0);
const cqPart = (i, c) => { const v = i.color_qty?.[c]; return v ? [v.sets ? v.sets + " set" : "", v.qty ? v.qty + " pcs" : "", v.size ? "size " + v.size : ""].filter(Boolean).join(" · ") : ""; };
/* The size box of ONE colour (same Production size list, one or more). attr = "cq" in the colour picker, "edcq" in Edit. */
const cqSizeBox = (c, cur, attr) => { const sel = sizeList(cur), all = [...S.sizes, ...sel.filter(z => !S.sizes.includes(z))];
  return `<details class="cqsize"><summary>${sel.length ? esc(sel.join(", ")) : "Size…"}</summary><div class="cqsizebox">${all.map(z => `<label><input type="checkbox" data-${attr}="size" data-c="${esc(c)}" value="${esc(z)}" ${sel.includes(z) ? "checked" : ""}>${esc(z)}</label>`).join("") || `<span class="muted">The Production FMS size list is empty</span>`}</div></details>`; };
/* One typed / ticked value of a colour row goes into the store { colour: { sets, qty, size } }. */
const cqInput = (e, attr, store) => { const k = e.target.dataset[attr]; if (!k) return false; const o = (store[e.target.dataset.c] ||= {});
  if (k === "size") { const d = e.target.closest("details"); o.size = [...d.querySelectorAll("input:checked")].map(x => x.value).join(", "); d.querySelector("summary").textContent = o.size || "Size…"; }
  else o[k] = e.target.value;
  return true; };
const colorsText = (i, sep = ", ") => (i.colors || []).map(c => { const p = cqPart(i, c); return p ? `${c}: ${p}` : c; }).join(sep);
const colorChips = i => `<span class="chips">${(i.colors || []).map(c => { const p = cqPart(i, c);
  return `<span class="chip"><i class="dot" style="background:${colorHex(c)}"></i>${esc(c)}${p ? ` <b>${esc(p)}</b>` : ""}</span>`; }).join("")}</span>`;
/* The Production series started at 5900: from there on only Production issues numbers.
   A Style No. typed by hand must therefore be an OLD one (running number below 5900). */
const SERIES_START = 5900;
const runningNo = dn => { const m = /(\d+)\D*$/.exec(norm(dn)); return m ? +m[1] : null; };
const seriesBlock = dn => {
  const n = runningNo(dn);
  return isManualNo(dn) && n != null && n >= SERIES_START
    ? `${norm(dn)} cannot be typed by hand: numbers from ${SERIES_START} are issued only by Production. If Production has just made it, wait a few minutes, reload and pick it from the list.` : "";
};
const REG_LABEL = "Registered in MTO · Production check pending";
const isManualNo = dn => !!norm(dn) && !S.designMap.has(norm(dn));
/* A line may be saved WITHOUT a Style No. It is then "pending": the system makes an
   auto-generated delegation task for it, and the Style No. is added later from Edit. */
const PENDING = "STYLE NO. PENDING";
const dnShow = dn => norm(dn) || PENDING;
const rowUsed = r => !!(r.design_no.trim() || r.colors.length || r.photos.length || String(r.note || "").trim() || r.size || r.sets !== "");
const PENDING_BADGE = '<span class="badge bad" title="Saved without a Style No. Add it from Edit.">● Style No. pending</span>';

function rowState(r) {
  const dn = norm(r.design_no);
  if (!dn) return "";
  return S.designMap.has(dn) ? `<span class="badge ok" title="Found in Design / Production FMS">● ${esc(S.designMap.get(dn).stage || "OK")}</span>`
       : S.regSet.has(dn) ? `<span class="badge bad" title="Typed by hand earlier and registered. Red until Production has it.">● Manual · registered</span>`
                              : `<span class="badge bad" title="Typed by hand. Stays red until Production has this number.">● Manual · not verified</span>`;
}

function renderEntryRows() {
  $("#itemsBody").innerHTML = entryRows.map((r, i) => { const cq = cqClean(r.cq, r.colors), aS = cqSum(cq, "sets") > 0, aQ = cqSum(cq, "qty") > 0; return `
    <tr data-i="${i}" class="${isManualNo(r.design_no) ? "manualrow" : ""}">
      <td data-label="Style No." class="wide"><button type="button" class="btn sm designbtn" data-pickdesign>${r.design_no
          ? `<b>${esc(r.design_no)}</b> <span class="muted small">${esc(S.designMap.get(norm(r.design_no))?.design_name || "")}</span>`
          : `<span class="muted">Select style…</span>`}</button>
          <div class="small" data-st style="margin-top:3px">${rowState(r)}</div></td>
      <td data-label="Colours" class="wide"><button type="button" class="btn sm colorbtn" data-color>${r.colors.length
          ? colorChips({ colors: r.colors, color_qty: cq })
          : `<span class="muted">Select colours…</span>`}</button></td>
      <td data-label="Size"><button type="button" class="btn sm colorbtn" data-size>${sizeList(r.size).length ? `<span class="chips">${sizeChips(r.size)}</span>` : `<span class="muted">Select sizes…</span>`}</button></td>
      <td data-label="Sets"><input data-k="sets" type="number" min="1" step="1" value="${esc(r.sets)}" placeholder="e.g. 2" style="text-align:right" ${aS ? 'readonly title="Total of the colour-wise sets. Change it from Colours."' : ""}></td>
      <td data-label="Qty (pcs)"><input data-k="qty" type="number" min="1" value="${esc(r.qty)}" style="text-align:right" ${aQ ? 'readonly title="Total of the colour-wise pcs. Change it from Colours."' : ""}></td>
      <td data-label="Rate ₹"><input data-k="rate" type="number" min="0" step="0.01" value="${esc(r.rate)}" style="text-align:right"></td>
      <td data-label="Photos" class="wide"><div class="phrow">${r.photos.map((p, j) => `<span class="phbox"><img class="ph" src="${p.url}" alt="photo"><button type="button" data-rmphoto="${j}" title="Remove photo">✕</button></span>`).join("")}
          <label class="btn sm phadd">📷 Add<input type="file" accept="image/*" multiple data-photo hidden></label></div></td>
      <td data-label="Note" class="wide"><input data-k="note" value="${esc(r.note)}"></td>
      <td class="wide delcell"><button type="button" class="btn sm" data-del title="Remove">✕<span class="dellabel"> Remove this line</span></button></td>
    </tr>`; }).join("");
  updateTotals();
}

function updateTotals() {
  const used = entryRows.filter(rowUsed);
  const qty = used.reduce((s, r) => s + (+r.qty || 0), 0);
  const sets = used.reduce((s, r) => s + (+r.sets || 0), 0);
  const val = used.reduce((s, r) => s + (+r.qty || 0) * (+r.rate || 0), 0);
  const manual = used.filter(r => isManualNo(r.design_no)).length, pend = used.filter(r => !r.design_no.trim()).length;
  $("#enTotals").innerHTML = `${used.length} designs · ${sets} sets · ${qty} pcs · ₹${inr(val)}${manual ? ` · <span class="badge bad">${manual} manual</span>` : ""}${pend ? ` · <span class="badge bad">${pend} without Style No.</span>` : ""}`;
}

function syncDeadlineField(reset) {
  const od = $("#enDate").value || todayISO(), dl = $("#enDeadline");
  dl.min = od; dl.max = addDays(od, MAX_DEADLINE_DAYS);
  if (reset || !dl.value || dl.value < dl.min || dl.value > dl.max) dl.value = dl.max;
  $("#enDeadlineInfo").innerHTML = `Deadline can be at most ${MAX_DEADLINE_DAYS} days after the order date (latest ${fmtD(dl.max)}). Production target with the ${BUFFER_DAYS}-day buffer: <b>${fmtD(targetDate(dl.value))}</b>.`;
}

function wireEntry() {
  $("#enDate").value = todayISO(); syncDeadlineField(true);
  $("#enDate").addEventListener("change", () => syncDeadlineField(true));
  $("#enDeadline").addEventListener("change", () => syncDeadlineField(false));
  entryRows = [blankRow()]; renderEntryRows();
  $("#itemsBody").addEventListener("change", e => {
    if (e.target.dataset.photo === undefined) return;
    const r = entryRows[+e.target.closest("tr").dataset.i];
    [...e.target.files].filter(f => f.type.startsWith("image/")).forEach(file => r.photos.push({ file, url: URL.createObjectURL(file) }));
    renderEntryRows();
  });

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
    const rm = e.target.closest("[data-rmphoto]"); if (rm) { entryRows[i].photos.splice(+rm.dataset.rmphoto, 1); renderEntryRows(); return; }
    if (e.target.closest("[data-del]")) { entryRows.splice(i, 1); if (!entryRows.length) entryRows.push(blankRow()); renderEntryRows(); }
    if (e.target.closest("[data-pickdesign]")) pickRowDesign(i);
    if (e.target.closest("[data-color]")) pickColors(entryRows[i].colors, (c, cq) => { const r = entryRows[i]; r.colors = c; r.cq = cq || {}; applyCq(r); renderEntryRows(); }, undefined, entryRows[i].cq || {});
    if (e.target.closest("[data-size]")) pickSizes(entryRows[i].size, v => { entryRows[i].size = v; renderEntryRows(); });
  });
  $("#btnAddRow").onclick = () => { if (rowUsed(entryRows[entryRows.length - 1])) { entryRows.push(blankRow()); renderEntryRows(); } pickRowDesign(entryRows.length - 1); };
  $("#btnColorAll").onclick = () => pickColors([], c => { entryRows.forEach(r => { r.colors = [...c]; r.cq = cqClean(r.cq, r.colors) || {}; }); renderEntryRows(); }, "Colours for all lines");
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

/* A Style No. is normally picked from the Design/Production FMS list. A number missing from
   the list can be typed by hand (single mode); it is then flagged Manual (red) until verified.
   single = one design for one line (picked on click); otherwise tick several. */
function designPicker({ single = false, exclude = new Set(), onDone }) {
  const sel = new Set(), man = [];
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
    ${single ? `<div class="manualbox">
      <b>Style No. not in the list?</b>
      <div class="row" style="margin-top:6px"><input id="bkManual" placeholder="Type the Style No. exactly as on the Program Sheet" autocomplete="off" style="flex:1">
        <button type="button" class="btn sm" id="bkManualBtn">Use this number</button></div>
      <div class="disclaimer">⚠ ${DISCLAIMER}<br>A typed number is marked <b>RED (Manual)</b> everywhere until Production has it in its list. Only old numbers (below ${SERIES_START}) can be typed. Check it before saving: after saving, only Production can change a Style No.</div>
    </div>` : `<div class="manualbox">
      <b>Style numbers not in the list? Type one and press Enter, then the next.</b>
      <div class="row" style="margin-top:6px"><input id="bkManual" placeholder="Type a Style No. and press Enter" autocomplete="off" style="flex:1">
        <button type="button" class="btn sm" id="bkManualBtn">+ Add to list</button></div>
      <div class="chips" id="bkManualList" style="margin-top:8px"></div>
      <div class="disclaimer">⚠ ${DISCLAIMER}<br>Typed numbers are marked <b>RED (Manual)</b> everywhere until Production has them in its list. Only old numbers (below ${SERIES_START}) can be typed. Check them before saving: after saving, only Production can change a Style No.</div>
    </div>`}`,
    single ? [] : [["Add", "pri", () => {
      if ($("#bkManual").value.trim()) addManual();          // a number typed but Enter not pressed yet
      if (!sel.size && !man.length) { toast("No design selected"); return; }
      const qty = Math.max(1, +$("#bkQty").value || 1);
      closeDialog(); onDone([...pool().filter(d => sel.has(norm(d.design_no))), ...man.map(v => ({ design_no: v, design_name: "", price: null }))], qty);
    }]]);

  const pool = () => [...S.designs, ...S.registered];
  const shown = () => {
    const q = $("#bkSearch").value.trim().toLowerCase();
    return pool().filter(d => !q || [d.design_no, d.design_name, d.stage].some(v => String(v || "").toLowerCase().includes(q)));
  };
  const draw = () => {
    const list = shown();
    $("#bkPick").innerHTML = list.length ? list.map(d => {
      const k = norm(d.design_no), used = exclude.has(k);
      return `<label class="${used ? "used" : ""}"><input type="${single ? "radio" : "checkbox"}" name="bkOne" value="${esc(k)}" ${sel.has(k) ? "checked" : ""} ${used ? "disabled" : ""}>
        <b>${esc(d.design_no)}</b><span class="muted small">${esc([d.design_name, d.stage, d.price ? "₹" + inr(d.price) : ""].filter(Boolean).join(" · "))}</span>
        ${d.registered ? '<span class="badge bad">● Manual</span>' : ""}${used ? '<span class="badge mut">Already added</span>' : ""}</label>`;
    }).join("") : `<div class="muted" style="padding:14px">No design found${S.designs.length ? "" : " (the Design FMS list is empty)"}</div>`;
    if (!single) $("#bkCount").textContent = `${sel.size} selected${man.length ? ` + ${man.length} manual` : ""} · ${list.length} shown`;
  };
  $("#bkSearch").oninput = draw;
  $("#bkPick").onchange = e => {
    const v = e.target.value; if (!v) return;
    if (single) { closeDialog(); onDone([S.designMap.get(v) || { design_no: v, design_name: "", price: null }], 1); return; }
    e.target.checked ? sel.add(v) : sel.delete(v); draw();
  };
  if (single) {
    const useManual = () => {
      const v = norm($("#bkManual").value);
      if (!v) { toast("Type the Style No. first"); return; }
      if (exclude.has(v)) { toast("This Style No. is already on another line"); return; }
      if (seriesBlock(v)) { toast("❌ " + seriesBlock(v), 7000); return; }
      closeDialog(); onDone([S.designMap.get(v) || { design_no: v, design_name: "", price: null }], 1);
    };
    $("#bkManualBtn").onclick = useManual;
    $("#bkManual").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); useManual(); } };
  }
  function addManual() {
    const v = norm($("#bkManual").value);
    if (!v) return;
    if (exclude.has(v) || man.includes(v)) { toast("This Style No. is already added"); return; }
    if (seriesBlock(v)) { toast("❌ " + seriesBlock(v), 7000); return; }
    if (S.designMap.has(v) || S.regSet.has(v)) { sel.add(v); toast(v + " is in the list, so it was ticked there"); }   // not manual after all
    else man.push(v);
    $("#bkManual").value = ""; drawManual(); draw(); $("#bkManual").focus();
  }
  function drawManual() {
    $("#bkManualList").innerHTML = man.map((v, i) => `<span class="chip chipbad">● ${esc(v)} <button type="button" class="chipx" data-rmman="${i}" title="Remove">✕</button></span>`).join("");
  }
  if (!single) {
    $("#bkManualBtn").onclick = addManual;
    $("#bkManual").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); addManual(); } };
    $("#bkManualList").onclick = e => { const b = e.target.closest("[data-rmman]"); if (b) { man.splice(+b.dataset.rmman, 1); drawManual(); draw(); } };
    $("#bkAll").onclick = () => { shown().forEach(d => { const k = norm(d.design_no); if (!exclude.has(k)) sel.add(k); }); draw(); };
    $("#bkNone").onclick = () => { sel.clear(); draw(); };
  }
  draw(); $("#bkSearch").focus();
}

const usedDesigns = skip => new Set(entryRows.filter((r, i) => i !== skip).map(r => norm(r.design_no)).filter(Boolean));

function bulkAdd() {
  designPicker({ exclude: usedDesigns(-1), onDone: (list, qty) => {
    entryRows = entryRows.filter(rowUsed);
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
/* When colour-wise numbers are given, the line's Sets / Qty are their totals. */
function applyCq(r) {
  const cq = cqClean(r.cq, r.colors);
  if (cqSum(cq, "sets") > 0) r.sets = cqSum(cq, "sets");
  if (cqSum(cq, "qty") > 0) r.qty = cqSum(cq, "qty");
}
const cqBad = cq => Object.values(cq || {}).some(v => ["sets", "qty"].some(k => v?.[k] !== "" && v?.[k] != null && !(Number.isInteger(+v[k]) && +v[k] >= 0)));

/* Sizes come from the Production FMS size list: one or more can be ticked. */
function pickSizes(current, done) {
  const cur = sizeList(current), sel = new Set(cur), all = [...S.sizes, ...cur.filter(z => !S.sizes.includes(z))];
  openDialog("Select sizes (one or more)", `
    <b id="spCount" class="small"></b>
    <div class="colorgrid" id="spGrid" style="margin-top:10px">${all.map(z => `<label><input type="checkbox" value="${esc(z)}" ${sel.has(z) ? "checked" : ""}>${esc(z)}</label>`).join("")
      || `<div class="muted">The Production FMS size list is empty</div>`}</div>
    <div class="hint">Sizes come from the Production FMS size list.</div>`,
    [["Clear", "", () => { sel.clear(); $$("#spGrid input").forEach(x => (x.checked = false)); sync(); }, true],
     ["OK", "pri", () => { done(all.filter(z => sel.has(z)).join(", ")); closeDialog(); }]]);
  const sync = () => ($("#spCount").textContent = `${sel.size} selected`);
  $("#spGrid").onchange = e => { e.target.checked ? sel.add(e.target.value) : sel.delete(e.target.value); sync(); };
  sync();
}

/* cq given (an object) = also ask the sets / pcs of each chosen colour; done(colours, cq). */
function pickColors(current, done, title = "Select colours (one or more)", cq) {
  const vals = cq ? JSON.parse(JSON.stringify(cq)) : null;
  const sel = new Set(current);
  const all = [...S.colors, ...current.filter(c => !S.colors.includes(c))];   // old entries may hold a colour no longer in the list
  openDialog(title, `
    <div class="row" style="gap:8px;align-items:center">
      <input id="cpSearch" placeholder="🔍 Search colour (e.g. pink, navy, off-white)" autocomplete="off" style="flex:1">
      <b id="cpCount" class="small"></b>
    </div>
    <div class="${vals ? "" : "chips"}" id="cpSel" style="margin-top:8px"></div>
    <div class="colorgrid" id="cpGrid" style="margin-top:10px">${all.map(n => `<label data-n="${esc(n.toLowerCase())}"><input type="checkbox" value="${esc(n)}" ${sel.has(n) ? "checked" : ""}><i class="dot" style="background:${colorHex(n)}"></i>${esc(n)}</label>`).join("")
      || `<div class="muted">The Production FMS colour list is empty</div>`}</div>
    <div class="hint">Colours come from the Production FMS colour list. If one is missing, add it there, then refresh this page.</div>`,
    [["Clear", "", () => { sel.clear(); $$("#cpGrid input").forEach(x => (x.checked = false)); sync(); }, true],
     ["OK", "pri", () => {
       const picked = all.filter(n => sel.has(n));
       if (vals && cqBad(vals)) { toast("Sets / pcs of a colour must be a whole number or empty", 4000); return; }
       done(picked, vals ? cqClean(vals, picked) || {} : undefined); closeDialog(); }]]);
  const sync = () => {
    $("#cpCount").textContent = `${sel.size} selected`;
    const picked = all.filter(n => sel.has(n)), chip = n => `<span class="chip"><i class="dot" style="background:${colorHex(n)}"></i>${esc(n)}</span>`;
    $("#cpSel").innerHTML = !vals ? picked.map(chip).join("") : !picked.length ? "" :
      `<div class="small muted">Sets / pcs / size of each colour (optional). When sets or pcs are filled, the line's Sets and Qty become their total.</div>`
      + picked.map(n => `<div class="cqrow">${chip(n)}<input type="number" min="0" step="1" data-cq="sets" data-c="${esc(n)}" value="${esc(vals[n]?.sets ?? "")}" placeholder="Sets"><input type="number" min="0" step="1" data-cq="qty" data-c="${esc(n)}" value="${esc(vals[n]?.qty ?? "")}" placeholder="Pcs">${cqSizeBox(n, vals[n]?.size, "cq")}</div>`).join("")
      + `<div class="small" id="cpTot"></div>`;
    tot();
  };
  const tot = () => { if (vals && $("#cpTot")) { const c = cqClean(vals, all.filter(n => sel.has(n))); $("#cpTot").innerHTML = c ? `Total: <b>${cqSum(c, "sets")} sets · ${cqSum(c, "qty")} pcs</b>` : ""; } };
  $("#cpSel").oninput = e => { if (cqInput(e, "cq", vals)) tot(); };
  $("#cpSearch").oninput = () => { const q = $("#cpSearch").value.trim().toLowerCase(); $$("#cpGrid label").forEach(l => (l.hidden = !!q && !l.dataset.n.includes(q))); };
  $("#cpGrid").onchange = e => { e.target.checked ? sel.add(e.target.value) : sel.delete(e.target.value); sync(); };
  sync(); $("#cpSearch").focus();
}

function clearEntry() {
  entryRows.forEach(r => r.photos.forEach(p => URL.revokeObjectURL(p.url)));
  $("#entryForm").reset(); $("#enDate").value = todayISO(); syncDeadlineField(true); $("#enClientInfo").textContent = "";
  entryRows = [blankRow()]; renderEntryRows(); $("#enMsg").textContent = "";
}

async function saveEntry(e) {
  e.preventDefault();
  const msg = $("#enMsg"); msg.className = "err";
  const items = entryRows.filter(rowUsed);
  if (!items.length) { msg.textContent = "Fill at least one line (a Style No., or colours / a photo / a note if the Style No. is not known yet)"; return; }
  if (items.some(r => !(+r.qty > 0))) { msg.textContent = "Qty must be 1 or more on every line"; return; }
  if (items.some(r => r.sets !== "" && !(Number.isInteger(+r.sets) && +r.sets > 0))) { msg.textContent = "Sets must be a whole number (1, 2, 3 …) or left empty"; return; }
  const od = $("#enDate").value, dl = $("#enDeadline").value;
  if (!dl) { msg.textContent = "Enter the deadline"; return; }
  if (dl < od || dl > addDays(od, MAX_DEADLINE_DAYS)) { msg.textContent = `Deadline must be within ${MAX_DEADLINE_DAYS} days of the order date`; return; }
  const client = $("#enClient").value.trim();
  const files = [...$("#enPhotos").files];
  const nPhotos = files.length + items.reduce((s, r) => s + r.photos.length, 0);
  const btn = $("#btnSave"); btn.disabled = true;
  try {
    if (nPhotos && !DEMO && !C.APPS_SCRIPT_URL) throw new Error("Photo upload needs APPS_SCRIPT_URL in config.js");
    let done = 0;
    const tick = () => { msg.className = "muted"; msg.textContent = `Uploading photo ${++done}/${nPhotos} to Drive…`; };
    const photo_urls = [];
    for (const file of files) { tick(); if (!DEMO) photo_urls.push(await uploadPhoto(file, client, od)); }
    const payloadItems = [];
    const blocked = items.map(r => seriesBlock(r.design_no)).find(Boolean);
    if (blocked) throw new Error(blocked);
    for (const r of items) {
      const photos = [];
      for (const p of r.photos) {
        tick();
        photos.push({ url: DEMO ? "" : await uploadPhoto(p.file, client, od, norm(r.design_no) || "PENDING"), thumb: await imageData(p.file, 360, 0.72) });
      }
      payloadItems.push({ design_no: norm(r.design_no), is_manual: isManualNo(r.design_no), colors: r.colors, color_qty: cqClean(r.cq, r.colors), size: r.size || "",
        sets: r.sets === "" ? "" : +r.sets, qty: +r.qty, rate: r.rate === "" ? "" : +r.rate, note: r.note.trim(), photos });
    }
    msg.className = "muted"; msg.textContent = "Saving…";
    const oid = await api.saveOrder({
      client_name: client, phone: $("#enPhone").value.trim(), city: $("#enCity").value.trim(),
      order_date: od, deadline: dl, remarks: $("#enRemarks").value.trim(), photo_urls, items: payloadItems,
    });
    await Promise.all([loadMasters(), loadOrders(S.loadedFrom)]);
    clearEntry(); msg.className = "okmsg"; msg.textContent = `✅ Saved (${items.length} designs)`;
    showSaved(oid);
  } catch (err) { msg.className = "err"; msg.textContent = "❌ " + err.message; }
  finally { btn.disabled = false; }
}

/* After saving: offer the order sheet as PDF and Excel */
function showSaved(oid) {
  const o = S.orders.find(x => x.id === oid);
  if (!o) { toast("Entry saved"); return; }
  const it = o.items || [];
  openDialog("✅ Entry saved", `
    <p style="margin:0 0 6px"><b>${esc(o.client?.name || "")}</b> · ${fmtD(o.order_date)} · ${it.length} designs · ${it.reduce((s, i) => s + i.qty, 0)} pcs</p>
    <p class="muted" style="margin:0">Deadline <b>${fmtD(it[0]?.deadline)}</b> · production target <b>${fmtD(targetDate(it[0]?.deadline))}</b> (${BUFFER_DAYS}-day buffer).</p>
    <p class="muted" style="margin:10px 0 0">Download the order sheet to print it or send it to the client. Photos are included.</p>`,
    [["⬇ PDF", "pri", () => exportPdf(orderReport(o))], ["⬇ Excel", "pri", () => exportXlsx(orderReport(o))], ["Close", "", closeDialog]]);
}

/* ---------- Google Drive upload through Apps Script ---------- */
async function imageData(file, max = 1600, q = 0.85) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const cv = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/jpeg", q);
}

async function callScript(payload) {
  // text/plain body → browser preflight नहीं करता, Apps Script के साथ CORS आसान रहता है
  const res = await fetch(C.APPS_SCRIPT_URL, { method: "POST", body: JSON.stringify({ accessToken: await api.token(), ...payload }) });
  const j = await res.json().catch(() => ({ ok: false, error: "Bad response from Apps Script" }));
  if (!j.ok) throw new Error(j.error || "Apps Script error");
  return j;
}
async function uploadPhoto(file, client, date, design = "") {
  const b64 = (await imageData(file)).split(",")[1];
  const clean = v => String(v).replace(/[^\w\u0900-\u097F-]+/g, "_");
  const name = `${date}_${clean(client)}${design ? "_" + clean(design) : ""}_${file.name.replace(/\.[^.]+$/, "")}.jpg`;
  return (await callScript({ action: "upload", filename: name, mimeType: "image/jpeg", data: b64, client, date })).url;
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
const lineText = i => `${dnShow(i.design_no)}${i.is_manual && !i.verified ? " [MANUAL]" : ""}${i.colors?.length ? " (" + colorsText(i, " / ") + ")" : ""}${i.size ? " " + i.size : ""}${i.sets ? " · " + i.sets + " set" : ""} ×${i.qty}`;
const noteText = r => [r.note || "", r.order?.remarks ? "Visit: " + r.order.remarks : ""].filter(Boolean).join("\n");
const visitLine = o => (o.items || []).map(lineText).join(", ");
const itemRate = i => i.rate ?? S.designMap.get(norm(i.design_no))?.price ?? null;
const styleCell = i => dnShow(i.design_no) + (i.is_manual ? (i.verified ? "\nVerified" : "\nMANUAL") : "");
const statusCell = i => { const z = deadlineZone(i); return i.status + (z.label && z.zone !== "none" ? "\n" + z.label : ""); };

function timelineReport(cid) {
  const visits = S.orders.filter(o => o.client?.id === cid);
  const c = visits[0]?.client || S.clients.find(x => x.id === cid) || { name: "" };
  const all = visits.flatMap(o => o.items || []);
  return {
    title: "Customer History", fileTitle: `Customer_${c.name}`,
    meta: [["Customer", c.name], ["Phone", c.phone], ["City", c.city]],
    summary: [["Visits", visits.length], ["Pieces", all.reduce((s, i) => s + i.qty, 0)], ["Value", "₹" + inr(all.reduce((s, i) => s + i.qty * (itemRate(i) || 0), 0))]],
    section: "Visits",
    columns: [{ h: "Date", w: 13 }, { h: "Order (style, colours, size × qty)", w: 70 }, { h: "Qty", w: 8, n: 1 }, { h: "Value ₹", w: 13, n: 1 }, { h: "Status", w: 24 }],
    rows: visits.map(o => {
      const it = o.items || [];
      const st = {}; it.forEach(i => (st[i.status] = (st[i.status] || 0) + i.qty));
      return [fmtD(o.order_date), visitLine(o), it.reduce((s, i) => s + i.qty, 0),
        it.reduce((s, i) => s + i.qty * (itemRate(i) || 0), 0),
        Object.entries(st).map(([k, v]) => `${k} ${v}`).join(", ")];
    }),
    notes: [DISCLAIMER],
    _visits: visits,
  };
}

/* One visit as a presentable order sheet (for the client, production, anyone) */
function orderReport(o) {
  const it = o.items || [], c = o.client || {};
  const total = it.reduce((s, i) => s + i.qty * (itemRate(i) || 0), 0);
  const dls = [...new Set(it.map(i => i.deadline).filter(Boolean))].sort();
  return {
    title: "Order Sheet", fileTitle: `Order_${c.name || ""}_MTO-${o.id}`,
    meta: [["Client", c.name], ["Phone", c.phone], ["City", c.city], ["Order date", fmtD(o.order_date)],
      ["Deadline", dls.length ? fmtD(dls[dls.length - 1]) : ""], ["Order ref", "MTO-" + o.id]],
    summary: [["Designs", it.length], ["Sets", it.reduce((s, i) => s + (i.sets || 0), 0)], ["Pieces", it.reduce((s, i) => s + i.qty, 0)], ["Order value", "₹" + inr(total)]],
    section: "Order details",
    columns: [{ h: "#", w: 5, n: 1 }, { h: "Photo", w: 13, img: 1 }, { h: "Style No.", w: 16 }, { h: "Colours", w: 26 }, { h: "Size", w: 13 }, { h: "Sets", w: 7, n: 1 },
      { h: "Qty", w: 7, n: 1 }, { h: "Rate ₹", w: 10, n: 1 }, { h: "Amount ₹", w: 12, n: 1 }, { h: "Note", w: 20 }],
    rows: it.map((i, k) => [k + 1, i.photos?.[0]?.id ?? null, styleCell(i), colorsText(i, "\n"), i.size || "", i.sets ?? "", i.qty, itemRate(i) ?? "",
      itemRate(i) == null ? "" : i.qty * itemRate(i), i.note || ""]),
    notes: [o.remarks ? "Remarks: " + o.remarks : "", DISCLAIMER,
      it.some(i => i.is_manual && !i.verified) ? "Style numbers marked MANUAL were typed by hand and are not yet verified by Production." : ""].filter(Boolean),
  };
}

function showTimeline(cid) {
  const rep = timelineReport(cid);
  openDialog(`Customer history: ${rep.meta[0][1]}`, `
    <div class="muted small" style="margin-bottom:8px">${rep._visits.length} visits${rep.meta[2][1] ? " · " + esc(rep.meta[2][1]) : ""}${rep.meta[1][1] ? " · " + esc(rep.meta[1][1]) : ""}</div>
    ${rep._visits.map((o, k) => `
      <div class="visit"><span class="d">${fmtD(o.order_date)}</span>
        <span class="muted small"> · ${rep.rows[k][2]} pcs · ₹${inr(rep.rows[k][3])} · ${esc(rep.rows[k][4])}</span>
        <div>${(o.items || []).map(i => `${esc(lineText(i).replace(" [MANUAL]", ""))}${i.is_manual && !i.verified ? ' <span class="badge bad">● Manual</span>' : ""}`).join(", ")}</div>
        <div class="phrow" style="margin-top:4px">${(o.items || []).map(i => photoImgs(i.photos, 2)).join("")}</div>
        ${o.remarks ? `<div class="small muted">📝 ${esc(o.remarks)}</div>` : ""}
        ${o.photo_urls?.length ? `<div class="photos">${o.photo_urls.map((u, j) => `<a href="${esc(u)}" target="_blank" rel="noopener">📷 Photo ${j + 1}</a>`).join("")}</div>` : ""}
        <div class="row" style="margin-top:6px">
          <button class="btn sm" data-osheet="pdf" data-oid="${o.id}">⬇ Order PDF</button>
          <button class="btn sm" data-osheet="xlsx" data-oid="${o.id}">⬇ Order Excel</button>
          <button class="btn sm" data-editorder="${o.id}">✏️ Edit visit</button>
          <button class="btn sm danger" data-delorder="${o.id}">🗑 Delete this visit</button>
        </div>
      </div>`).join("") || `<div class="muted">No visits</div>`}`,
    [["⬇ PDF", "", () => exportPdf(rep), true], ["⬇ Excel", "", () => exportXlsx(rep), true]]);
  hydrateThumbs($("#dlgBody"));
}

/* =====================================================================
   ORDERS / DISPATCH
   ===================================================================== */
function manualBadge(r) {
  if (!norm(r.design_no)) return PENDING_BADGE;
  if (!r.is_manual) return "";
  return r.verified ? `<span class="badge ok" title="Manual — verified">● Verified</span>`
    : `<span class="badge bad" title="Typed by hand. Turns green when Production has this number in its list.">● Manual</span>`;
}

function deadlineCell(r) {
  if (r.status === "Cancelled") return "";
  if (!r.deadline) return `<span class="badge mut">No deadline</span> <button class="btn sm" data-deadline="${r.id}">Set</button>`;
  const z = deadlineZone(r);
  return `<b>${fmtD(r.deadline)}</b> <span class="badge ${ZONE_CLASS[z.zone]}">${esc(z.label)}</span>
    <div class="small muted">Target ${fmtD(targetDate(r.deadline))}${r.deadline_revisions ? ` · first deadline ${fmtD(r.deadline_original)}` : ""}</div>
    ${r.status !== "Dispatched" ? `<button class="btn sm" data-deadline="${r.id}" style="margin-top:3px">Revise</button>` : ""}`;
}

const deletedLines = () => S.dellog.reduce((s, d) => s + (d.lines || 1), 0);
function renderDelChip() {
  $("#delChip").textContent = `🗑 Deleted: ${deletedLines()}`;
  $("#delChip").title = `${S.dellog.length} deletions, ${deletedLines()} order lines in all. Click for the list.`;
}

function renderOrders() {
  const rows = filtered(); filterInfo(rows);
  const sum = (f) => rows.filter(f).reduce((s, r) => s + r.qty, 0);
  const zones = rows.map(r => deadlineZone(r).zone);
  $("#ordKpis").innerHTML = [
    ["Total pcs", sum(() => true)], ["Pending", sum(r => r.status === "Pending")], ["In Production", sum(r => r.status === "In Production")],
    ["Ready", sum(r => r.status === "Ready")], ["Dispatched", sum(r => r.status === "Dispatched")],
    ["🔴 Red zone lines", zones.filter(z => z === "red").length], ["🟠 In buffer lines", zones.filter(z => z === "amber").length],
    ["🔴 Unverified manual", rows.filter(r => r.is_manual && !r.verified).length],
  ].map(([k, v]) => `<div class="kpi"><b>${v}</b><span>${k}</span></div>`).join("")
    + `<div class="kpi kpi-click" data-dellog title="Click to see what was deleted"><b>${deletedLines()}</b><span>🗑 Deleted lines (click)</span></div>`;
  $("#ordBody").innerHTML = rows.map((r, k) => `
    <tr class="${zones[k] === "red" ? "zred" : ""}">
      <td>${fmtD(r.order_date)}</td><td><a href="#" data-cid="${r.client_id}">${esc(r.client_name)}</a></td>
      <td><b>${esc(dnShow(r.design_no))}</b> ${manualBadge(r)}</td>
      <td><div class="phrow">${photoImgs(r.photos)}</div></td>
      <td>${colorChips(r)}</td>
      <td><span class="chips">${sizeChips(r.size)}</span></td><td class="n">${r.sets ?? ""}</td>
      <td class="n">${r.qty}</td><td class="n">${inr(r.rate)}</td>
      <td class="notecell">${r.note ? esc(r.note) : ""}${r.order?.remarks ? `<div class="small muted" title="Remarks of the whole visit">📝 ${esc(r.order.remarks)}</div>` : ""}</td>
      <td><select data-status="${r.id}">${STATUSES.map(s => `<option ${s === r.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
      <td>${deadlineCell(r)}</td>
      <td><input type="date" data-disp="${r.id}" value="${esc(r.dispatched_on || "")}"></td>
      <td class="acts"><button class="btn sm" data-edititem="${r.id}" title="Edit this line">✏️</button><button class="btn sm" data-histitem="${r.id}" title="Edit history of this line">🕘</button><button class="btn sm danger" data-delitem="${r.id}" title="Delete this line">🗑</button></td>
    </tr>`).join("") || `<tr><td colspan="14" class="muted">No data</td></tr>`;
  hydrateThumbs($("#ordBody"));
}

function findItem(id) { for (const o of S.orders) { const i = (o.items || []).find(x => x.id === id); if (i) return i; } }

async function patchItem(id, patch) {
  try { await api.updateItem(id, patch); Object.assign(findItem(id), patch); renderCurrent(); toast("Updated"); }
  catch (e) { toast("❌ " + e.message, 4000); renderCurrent(); }
}

const orderOfItem = id => S.orders.find(o => (o.items || []).some(i => i.id === id));

function deadlineDialog(id) {
  const it = findItem(id), o = orderOfItem(id); if (!it || !o) return;
  const first = !it.deadline;
  const min = first ? o.order_date : todayISO();
  const max = first ? addDays(o.order_date, MAX_DEADLINE_DAYS) : revisedDeadlineLimit(it);
  const start = first ? max : (it.deadline > min ? it.deadline : min);
  openDialog(first ? "Set deadline" : "Revise deadline", `
    <p style="margin:0 0 10px"><b>${esc(dnShow(it.design_no))}</b> · ${esc(o.client?.name || "")} · ordered ${fmtD(o.order_date)}</p>
    ${first ? "" : `<div class="disclaimer">⚠ Current deadline <b>${fmtD(it.deadline)}</b> (first deadline ${fmtD(it.deadline_original)}). A revised deadline puts this line in the <b>RED zone</b> and it stays red.</div>`}
    <label class="f" style="max-width:240px;margin-top:10px">${first ? "Deadline" : "New deadline"}<input type="date" id="ddDate" min="${min}" max="${max}" value="${start}"></label>
    <div class="hint" id="ddInfo"></div>`,
    [["Cancel", "", closeDialog], [first ? "Save deadline" : "Revise (red zone)", first ? "pri" : "danger", async btn => {
      const v = $("#ddDate").value;
      if (!v || v < min || v > max) { toast(`Pick a date between ${fmtD(min)} and ${fmtD(max)}`, 4000); return; }
      if (!first && v === it.deadline) { toast("This is already the deadline"); return; }
      btn.disabled = true;
      try {
        const res = await api.setDeadline(id, v);
        Object.assign(it, { deadline: res.deadline, deadline_original: res.deadline_original, deadline_revisions: res.deadline_revisions });
        closeDialog(); renderCurrent(); toast(first ? "Deadline saved" : "Deadline revised (red zone)");
      } catch (e) { btn.disabled = false; toast("❌ " + e.message, 5000); }
    }]]);
  const info = () => ($("#ddInfo").innerHTML = `Allowed: ${fmtD(min)} to ${fmtD(max)}${first ? ` (max ${MAX_DEADLINE_DAYS} days from the order date)` : ""}. Production target with the ${BUFFER_DAYS}-day buffer: <b>${fmtD(targetDate($("#ddDate").value))}</b>.`);
  $("#ddDate").oninput = info; info();
}

/* Always asks first. The entry is removed from the database; one line about it stays in the delete log. */
function confirmDelete(what, run, after) {
  openDialog("Are you sure you want to delete?", `
    <p style="margin:0 0 8px">${what}</p>
    <div class="disclaimer">⚠ This removes it from the database and cannot be undone. The deletion is counted under “🗑 Deleted”.</div>`,
    [["No, keep it", "", () => (after ? after() : closeDialog())], ["Yes, delete", "danger", async btn => {
      btn.disabled = true; btn.textContent = "Deleting…";
      try {
        await run(); await loadOrders(S.loadedFrom); renderDelChip();
        closeDialog(); renderCurrent();
        toast(`Deleted. Total deleted so far: ${deletedLines()} lines`, 4000);
      } catch (e) { btn.disabled = false; btn.textContent = "Yes, delete"; toast("❌ " + e.message, 5000); }
    }]]);
}

function deleteLogReport() {
  return { title: "Deleted Entries", meta: [["Deletions", S.dellog.length], ["Order lines deleted", deletedLines()]], section: "Delete log",
    columns: [{ h: "Deleted on", w: 18 }, { h: "By", w: 26 }, { h: "Type", w: 9 }, { h: "Client", w: 24 }, { h: "Order date", w: 13 }, { h: "Style No.", w: 34 }, { h: "Lines", w: 8, n: 1 }, { h: "Qty", w: 8, n: 1 }],
    rows: S.dellog.map(d => [new Date(d.deleted_at).toLocaleString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }), d.deleted_by || "", d.kind === "visit" ? "Visit" : "Line", d.client_name || "", fmtD(d.order_date), d.design_no || "", d.lines, d.qty]) };
}
function showDeleteLog() {
  const rep = deleteLogReport();
  openDialog(`Deleted entries: ${rep.meta[1][1]} lines in ${rep.meta[0][1]} deletions`, `<div class="tbl-wrap"><table><thead><tr>${rep.columns.map(c => `<th class="${c.n ? "n" : ""}">${c.h}</th>`).join("")}</tr></thead>
    <tbody>${rep.rows.map(r => `<tr>${r.map((v, i) => `<td class="${rep.columns[i].n ? "n" : ""}">${esc(v)}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="8" class="muted">Nothing has been deleted</td></tr>`}</tbody></table></div>`,
    [["⬇ PDF", "", () => exportPdf(rep)], ["⬇ Excel", "", () => exportXlsx(rep)]]);
}

/* =====================================================================
   EDIT + EDIT HISTORY
   The app only changes the rows. The history itself is written by database triggers
   (mto_edit_log), so nothing can be edited without leaving a line there.
   ===================================================================== */
const FIELD_LABEL = { design_no: "Style No.", is_manual: "Manual", verified: "Verified", colors: "Colours", color_qty: "Colour-wise sets / pcs", size: "Size", sets: "Sets", qty: "Qty", rate: "Rate",
  status: "Status", dispatched_on: "Dispatch date", note: "Note", deadline: "Deadline", client: "Client", order_date: "Order date", remarks: "Remarks",
  name: "Client name", phone: "Phone", city: "City", photo: "Photo" };
const isDateField = f => ["deadline", "dispatched_on", "order_date"].includes(f);
const cqHist = v => { try { const o = JSON.parse(v); return Object.keys(o).map(c => `${c}: ${cqPart({ color_qty: o }, c)}`).join(", ") || "—"; } catch { return v; } };
const histVal = (f, v) => (v == null || v === "" ? "—" : f === "color_qty" ? cqHist(v) : isDateField(f) ? fmtD(v) : v === "true" ? "Yes" : v === "false" ? "No" : v);
const histWhen = t => new Date(t).toLocaleString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

function editItemDialog(id) {
  const it = findItem(id), o = orderOfItem(id); if (!it || !o) return;
  const st = { design_no: norm(it.design_no), colors: [...(it.colors || [])], size: it.size || "", cq: JSON.parse(JSON.stringify(it.color_qty || {})), sets: it.sets ?? "", qty: it.qty, rate: it.rate ?? "", note: it.note || "",
    keep: [...(it.photos || [])], removed: [], added: [] };
  const sizes = [...S.sizes, ...(st.size && !S.sizes.includes(st.size) ? [st.size] : [])];
  const pending = !norm(it.design_no);
  openDialog(`Edit line: ${dnShow(it.design_no)}`, `
    <p class="muted" style="margin:0 0 10px">${esc(o.client?.name || "")} · ordered ${fmtD(o.order_date)}. Every change is saved in the Edit History with your login and the time.</p>
    <div class="grid">
      <label class="f">Style No. ${pending ? "" : "🔒"}${pending ? `<input id="edDesign" list="dlDesigns" autocomplete="off" placeholder="Type or pick the Style No. (or leave empty)">` : `<input id="edDesign" value="${esc(st.design_no)}" readonly disabled>`}<span id="edDesignSt" class="small"></span></label>
      <label class="f">Size (one or more)<button type="button" class="btn sm colorbtn" id="edSizeBtn"></button></label>
      <label class="f">Sets<input id="edSets" type="number" min="1" step="1" value="${esc(st.sets)}"></label>
      <label class="f">Qty (pcs)<input id="edQty" type="number" min="1" value="${esc(st.qty)}"></label>
      <label class="f">Rate ₹<input id="edRate" type="number" min="0" step="0.01" value="${esc(st.rate)}"></label>
    </div>
    <div class="colorgrid" id="edSizeBox" hidden style="margin-top:8px"></div>
    <div class="f lab" style="margin-top:12px">Colours, with the sets / pcs / size of each colour (optional; when sets or pcs are filled, Sets and Qty above become their total)
      <div id="edColors"></div>
      <div class="row"><input id="edColorAdd" list="dlColors" placeholder="Type or pick a colour, then Enter" autocomplete="off" style="flex:1"><button type="button" class="btn sm" id="edColorBtn">+ Add</button></div></div>
    <label class="f" style="margin-top:12px">Note<input id="edNote" value="${esc(st.note)}"></label>
    <div class="f" style="margin-top:12px">Photos
      <div class="phrow" id="edPhotos"></div></div>
    <div class="disclaimer">⚠ ${DISCLAIMER}<br>A saved Style No. cannot be changed here. If it is wrong, only the Production department can correct it (or delete this line and add it again with the right number).</div>`,
    [["Cancel", "", closeDialog], ["Save changes", "pri", async btn => {
      const dn = norm(st.design_no), qty = +$("#edQty").value, sets = $("#edSets").value, rate = $("#edRate").value;
      if (seriesBlock(dn)) { toast("❌ " + seriesBlock(dn), 7000); return; }
      if (!(qty > 0)) { toast("Qty must be 1 or more"); return; }
      if (sets !== "" && !(Number.isInteger(+sets) && +sets > 0)) { toast("Sets must be a whole number or empty"); return; }
      if (cqBad(st.cq)) { toast("Sets / pcs of a colour must be a whole number or empty", 4000); return; }
      const patch = {}, ncq = cqClean(st.cq, st.colors);
      if (JSON.stringify(ncq) !== JSON.stringify(cqClean(it.color_qty, it.colors || []))) patch.color_qty = ncq;
      if (pending && dn) { patch.design_no = dn; patch.is_manual = isManualNo(dn); }
      if (st.colors.join("|") !== (it.colors || []).join("|")) patch.colors = st.colors;
      if ((st.size || null) !== (it.size || null)) patch.size = st.size || null;
      if ((sets === "" ? null : +sets) !== (it.sets ?? null)) patch.sets = sets === "" ? null : +sets;
      if (qty !== it.qty) patch.qty = qty;
      if ((rate === "" ? null : +rate) !== (it.rate == null ? null : +it.rate)) patch.rate = rate === "" ? null : +rate;
      if (($("#edNote").value.trim() || null) !== (it.note || null)) patch.note = $("#edNote").value.trim() || null;
      if (!Object.keys(patch).length && !st.removed.length && !st.added.length) { toast("Nothing was changed"); return; }
      btn.disabled = true; btn.textContent = "Saving…";
      try {
        if (st.added.length && !DEMO && !C.APPS_SCRIPT_URL) throw new Error("Photo upload needs APPS_SCRIPT_URL in config.js");
        const photos = [];
        for (const p of st.added) photos.push({ url: DEMO ? "" : await uploadPhoto(p.file, o.client?.name || "", o.order_date, dn || "PENDING"), thumb: await imageData(p.file, 360, 0.72) });
        if (Object.keys(patch).length) await api.updateItem(id, patch);
        for (const pid of st.removed) await api.removePhoto(pid);
        if (photos.length) await api.addPhotos(id, photos, st.keep.length);
        st.added.forEach(p => URL.revokeObjectURL(p.url));
        await loadOrders(S.loadedFrom);
        closeDialog(); renderCurrent(); toast("Changes saved. Recorded in Edit History.", 3500);
      } catch (e) { btn.disabled = false; btn.textContent = "Save changes"; toast("❌ " + e.message, 5000); }
    }]]);

  const drawColors = () => { $("#edColors").innerHTML = st.colors.map((c, i) => `<div class="cqrow"><span class="chip"><i class="dot" style="background:${colorHex(c)}"></i>${esc(c)} <button type="button" class="chipx" data-rmcolor="${i}" title="Remove">✕</button></span><input type="number" min="0" step="1" data-edcq="sets" data-c="${esc(c)}" value="${esc(st.cq[c]?.sets ?? "")}" placeholder="Sets"><input type="number" min="0" step="1" data-edcq="qty" data-c="${esc(c)}" value="${esc(st.cq[c]?.qty ?? "")}" placeholder="Pcs">${cqSizeBox(c, st.cq[c]?.size, "edcq")}</div>`).join("") || `<span class="muted small">No colour</span>`; cqTotals(); };
  const cqTotals = () => { const c = cqClean(st.cq, st.colors), a = cqSum(c, "sets"), b = cqSum(c, "qty");
    if (a > 0) $("#edSets").value = a; if (b > 0) $("#edQty").value = b;
    $("#edSets").readOnly = a > 0; $("#edQty").readOnly = b > 0; };
  const drawSize = () => ($("#edSizeBtn").innerHTML = sizeList(st.size).length ? `<span class="chips">${sizeChips(st.size)}</span>` : `<span class="muted">Select sizes…</span>`);
  $("#edSizeBtn").onclick = e => { e.preventDefault(); sizeInline(); };
  /* The edit dialog is the only dialog, so the sizes are ticked inside it. */
  const sizeInline = () => {
    const all = [...S.sizes, ...sizeList(st.size).filter(z => !S.sizes.includes(z))], box = $("#edSizeBox");
    if (!box.hidden) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = all.map(z => `<label><input type="checkbox" value="${esc(z)}" ${sizeList(st.size).includes(z) ? "checked" : ""}>${esc(z)}</label>`).join("") || `<div class="muted">The Production FMS size list is empty</div>`;
    box.onchange = () => { st.size = all.filter(z => box.querySelector(`input[value="${CSS.escape(z)}"]`)?.checked).join(", "); drawSize(); };
  };
  $("#edColors").oninput = e => { if (cqInput(e, "edcq", st.cq)) cqTotals(); };
  const addColor = () => {
    const v = $("#edColorAdd").value.trim(); if (!v) return;
    const hit = S.colors.find(c => c.toLowerCase() === v.toLowerCase());
    if (!hit) { toast("Pick a colour from the Production FMS list"); return; }
    if (!st.colors.includes(hit)) st.colors.push(hit);
    $("#edColorAdd").value = ""; drawColors();
  };
  const drawPhotos = () => {
    $("#edPhotos").innerHTML = st.keep.map(p => `<span class="phbox">${photoImgs([p])}<button type="button" data-rmkeep="${p.id}" title="Remove photo">✕</button></span>`).join("")
      + st.added.map((p, j) => `<span class="phbox"><img class="ph" src="${p.url}" alt="photo"><button type="button" data-rmadded="${j}" title="Remove photo">✕</button></span>`).join("")
      + `<label class="btn sm phadd">📷 Add<input type="file" accept="image/*" multiple id="edPhotoAdd" hidden></label>`;
    hydrateThumbs($("#edPhotos"));
    $("#edPhotoAdd").onchange = e => { [...e.target.files].filter(f => f.type.startsWith("image/")).forEach(file => st.added.push({ file, url: URL.createObjectURL(file) })); drawPhotos(); };
  };
  const drawDesignSt = () => { if (pending) { $("#edDesignSt").innerHTML = st.design_no ? `<b>${esc(st.design_no)}</b> ${isManualNo(st.design_no) ? '<span class="badge bad">● Manual</span>' : '<span class="badge ok">● In the FMS list</span>'} · cannot be changed after saving` : PENDING_BADGE; return; } $("#edDesignSt").innerHTML = it.is_manual && !it.verified ? `<span class="badge bad">● Manual · not verified</span>` : `<span class="badge ok">● In the FMS list</span>`; };
  if (pending) $("#edDesign").oninput = e => { st.design_no = norm(e.target.value); drawDesignSt(); };
  $("#edColorBtn").onclick = addColor;
  $("#edColorAdd").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); addColor(); } };
  $("#edColorAdd").onchange = addColor;
  $("#dlgBody").onclick = e => {
    const c = e.target.closest("[data-rmcolor]"); if (c) { st.colors.splice(+c.dataset.rmcolor, 1); drawColors(); return; }
    const k = e.target.closest("[data-rmkeep]"); if (k) { e.stopPropagation(); st.removed.push(+k.dataset.rmkeep); st.keep = st.keep.filter(p => p.id !== +k.dataset.rmkeep); drawPhotos(); return; }
    const a = e.target.closest("[data-rmadded]"); if (a) { st.added.splice(+a.dataset.rmadded, 1); drawPhotos(); }
  };
  drawColors(); drawSize(); drawPhotos(); drawDesignSt();
}

function editOrderDialog(oid) {
  const o = S.orders.find(x => x.id === oid); if (!o) return;
  const c = o.client || {};
  openDialog("Edit visit", `
    <p class="muted" style="margin:0 0 10px">Every change is saved in the Edit History with your login and the time.</p>
    <div class="grid">
      <label class="f">Date<input type="date" id="evDate" value="${esc(o.order_date)}"></label>
      <label class="f">Client name<input id="evClient" list="dlClients" value="${esc(c.name || "")}"></label>
      <label class="f">Phone<input id="evPhone" inputmode="tel" value="${esc(c.phone || "")}"></label>
      <label class="f">City<input id="evCity" value="${esc(c.city || "")}"></label>
    </div>
    <label class="f" style="margin-top:12px">Remarks<textarea id="evRemarks" rows="2">${esc(o.remarks || "")}</textarea></label>
    <div class="hint">Changing the client name moves this visit to that client (an existing one with the same name, or a new one). Phone and city are saved on the client. The deadline of each line is changed with “Revise” in Orders / Dispatch.</div>`,
    [["Cancel", "", () => showTimeline(c.id)], ["Save changes", "pri", async btn => {
      const p = { client_name: $("#evClient").value.trim(), phone: $("#evPhone").value.trim(), city: $("#evCity").value.trim(), order_date: $("#evDate").value, remarks: $("#evRemarks").value.trim() };
      if (!p.client_name || !p.order_date) { toast("Client name and date are required"); return; }
      if (p.client_name === (c.name || "") && p.phone === (c.phone || "") && p.city === (c.city || "") && p.order_date === o.order_date && p.remarks === (o.remarks || "")) { toast("Nothing was changed"); return; }
      btn.disabled = true; btn.textContent = "Saving…";
      try {
        const cid = await api.updateOrder(oid, p);
        await Promise.all([loadMasters(), loadOrders(S.loadedFrom)]);
        renderCurrent(); showTimeline(cid); toast("Changes saved. Recorded in Edit History.", 3500);
      } catch (e) { btn.disabled = false; btn.textContent = "Save changes"; toast("❌ " + e.message, 5000); }
    }]]);
}

function historyReport(rows, title = "Edit History") {
  return { title, section: "Changes", summary: [["Changes", rows.length], ["Edited by", new Set(rows.map(r => r.edited_by)).size + " login(s)"]],
    columns: [{ h: "When", w: 18 }, { h: "By", w: 28 }, { h: "Client", w: 22 }, { h: "Order date", w: 13 }, { h: "Style No.", w: 18 }, { h: "Changed", w: 14 }, { h: "Old", w: 24 }, { h: "New", w: 24 }],
    rows: rows.map(r => [histWhen(r.edited_at), r.edited_by || "", r.client_name || "", fmtD(r.order_date), r.design_no || "", FIELD_LABEL[r.field] || r.field, histVal(r.field, r.old_value), histVal(r.field, r.new_value)]) };
}
const historyTable = rep => `<div class="tbl-wrap"><table><thead><tr>${rep.columns.map(c => `<th>${c.h}</th>`).join("")}</tr></thead>
  <tbody>${rep.rows.map(r => `<tr>${r.map((v, i) => `<td class="${i === 6 ? "histold" : i === 7 ? "histnew" : ""}">${esc(v)}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="8" class="muted">No edits recorded</td></tr>`}</tbody></table></div>`;

async function showItemHistory(id) {
  const it = findItem(id); if (!it) return;
  try { S.editlog = await api.editLog(); } catch (e) { toast("❌ " + e.message, 5000); return; }
  const rep = historyReport(S.editlog.filter(r => r.item_id === id), `Edit History ${dnShow(it.design_no)}`);
  openDialog(`Edit history of ${dnShow(it.design_no)}: ${rep.rows.length} changes`, historyTable(rep), [["⬇ PDF", "", () => exportPdf(rep)], ["⬇ Excel", "", () => exportXlsx(rep)]]);
}

function historyRows() {
  const q = $("#hSearch").value.trim().toLowerCase();
  return S.editlog.filter(r => !q || [r.edited_by, r.client_name, r.design_no, FIELD_LABEL[r.field] || r.field, r.old_value, r.new_value].some(v => String(v || "").toLowerCase().includes(q)));
}
async function renderHistory(reload = true) {
  if (reload) { try { S.editlog = await api.editLog(); } catch (e) { toast("❌ " + e.message, 5000); } }
  const rep = historyReport(historyRows());
  $("#histWrap").innerHTML = historyTable(rep);
  $("#hInfo").textContent = `${rep.rows.length} of ${S.editlog.length} changes shown (latest 2000 are loaded)`;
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
    const q = sel => e.target.closest(sel);
    const dd = q("[data-deadline]"); if (dd) return deadlineDialog(+dd.dataset.deadline);
    const ei = q("[data-edititem]"); if (ei) return editItemDialog(+ei.dataset.edititem);
    const hi = q("[data-histitem]"); if (hi) return showItemHistory(+hi.dataset.histitem);
    const eo = q("[data-editorder]"); if (eo) return editOrderDialog(+eo.dataset.editorder);
    const di = q("[data-delitem]"); if (di) {
      const it = findItem(+di.dataset.delitem), o = orderOfItem(+di.dataset.delitem); if (!it || !o) return;
      return confirmDelete(`Order line <b>${esc(dnShow(it.design_no))}</b> × ${it.qty} of <b>${esc(o.client?.name || "")}</b> (${fmtD(o.order_date)}).`, () => api.deleteItem(it.id));
    }
    const dv = q("[data-delorder]"); if (dv) {
      const o = S.orders.find(x => x.id === +dv.dataset.delorder); if (!o) return;
      return confirmDelete(`The whole visit of <b>${esc(o.client?.name || "")}</b> on ${fmtD(o.order_date)}: ${(o.items || []).length} lines, ${(o.items || []).reduce((s, i) => s + i.qty, 0)} pcs.`,
        () => api.deleteOrder(o.id), () => showTimeline(o.client?.id));
    }
    const os = q("[data-osheet]"); if (os) {
      const o = S.orders.find(x => x.id === +os.dataset.oid); if (!o) return;
      return os.dataset.osheet === "pdf" ? exportPdf(orderReport(o)) : exportXlsx(orderReport(o));
    }
    if (q("[data-dellog]") || q("#delChip")) return showDeleteLog();
    const a = q("[data-cid]"); if (a) { e.preventDefault(); return showTimeline(+a.dataset.cid); }
    const d = q("[data-design]"); if (d) { e.preventDefault(); showDesign(d.dataset.design); }
  });
}

/* =====================================================================
   DESIGN DEMAND
   ===================================================================== */
function computeDemand(rows) {
  const m = new Map();
  for (const r of rows) {
    if (r.status === "Cancelled" || !r.design_no) continue;   // a line without a Style No. is not a design yet
    const d = m.get(r.design_no) || { design_no: r.design_no, name: S.designMap.get(r.design_no)?.design_name || "", is_manual: false, unverified: false, total_sets: 0,
      orders: new Set(), clients: new Set(), total_qty: 0, total_value: 0, rateQty: 0, rateSum: 0, dispatched: 0, pending: 0, last: "" };
    d.orders.add(r.order_id); d.clients.add(r.client_id);
    d.total_qty += r.qty; d.total_sets += r.sets || 0;
    if (r.is_manual) { d.is_manual = true; if (!r.verified) d.unverified = true; }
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
  const li = (d, k) => `<li data-design="${esc(d.design_no)}"><b>${esc(d.design_no)}</b>${d.unverified ? ' <span class="badge bad">● Manual</span>' : ""}<span class="muted small">${esc(d.name)}</span><span class="k">${k}</span></li>`;
  $("#rkTop").innerHTML = top.map(d => li(d, `${d.total_qty} pcs · ${d.clients} customers`)).join("") || "<li class=muted>—</li>";
  $("#rkPremium").innerHTML = premium.map(d => li(d, `₹${inr(d.avg_rate)} · ${d.total_qty} pcs`)).join("") || "<li class=muted>—</li>";
  $("#rkLow").innerHTML = low.map(d => li(d, `${d.total_qty} pcs`)).join("") || "<li class=muted>—</li>";
  const sorted = [...list].sort(SORTS[$("#dsSort").value]);
  $("#dsBody").innerHTML = sorted.map((d, i) => `
    <tr class="client-row" data-design="${esc(d.design_no)}">
      <td>${i + 1}</td><td><b>${esc(d.design_no)}</b> ${d.unverified ? '<span class="badge bad">● Manual</span>' : d.is_manual ? '<span class="badge ok">● Verified</span>' : ""}<div class="small muted">${esc(d.name)}</div></td>
      <td class="n">${d.clients}</td><td class="n">${d.orders}</td><td class="n"><b>${d.total_qty}</b></td><td class="n">${inr(d.avg_rate)}</td>
      <td class="n">${inr(d.total_value)}</td><td class="n">${d.dispatched}</td><td class="n">${d.pending ? `<span class="badge warn">${d.pending}</span>` : 0}</td>
      <td class="n">${inr(d.score)}</td><td>${fmtD(d.last)}</td>
    </tr>`).join("") || `<tr><td colspan="11" class="muted">No data</td></tr>`;
}

function designReport(dn) {
  const rows = filtered().filter(r => r.design_no === dn);
  const m = S.designMap.get(dn);
  return {
    title: `Design ${dn}`, fileTitle: `Design_${dn}`,
    meta: [["Style No.", dn + (rows.some(r => r.is_manual && !r.verified) ? " (MANUAL, not verified)" : "")], ["Name", m?.design_name || ""], ["Master price", m?.price ? "₹" + inr(m.price) : ""]],
    summary: [["Customers", new Set(rows.map(r => r.client_id)).size], ["Sets", rows.reduce((s, r) => s + (r.sets || 0), 0)], ["Pieces", rows.reduce((s, r) => s + r.qty, 0)]],
    section: "Who ordered it",
    columns: [{ h: "Date", w: 12 }, { h: "Customer", w: 26 }, { h: "Photo", w: 13, img: 1 }, { h: "Colours", w: 26 }, { h: "Size", w: 13 }, { h: "Sets", w: 7, n: 1 }, { h: "Qty", w: 7, n: 1 }, { h: "Rate ₹", w: 10, n: 1 }, { h: "Status", w: 20 }, { h: "Deadline", w: 12 }],
    rows: rows.map(r => [fmtD(r.order_date), r.client_name, r.photos?.[0]?.id ?? null, colorsText(r, "\n"), r.size || "", r.sets ?? "", r.qty, r.rate ?? "", statusCell(r), fmtD(r.deadline)]),
    notes: [DISCLAIMER],
  };
}
function showDesign(dn) {
  const rep = designReport(dn);
  const cell = (v, c) => c.img ? (v == null ? "" : photoImgs([{ id: v }])) : esc(c.n ? inr(v) : v).replace(/\n/g, "<br>");
  openDialog(rep.title, `<div class="muted small" style="margin-bottom:8px">${esc(rep.meta.map(m => m[1]).filter(Boolean).join(" · "))} · ${rep.summary.map(x => `${x[1]} ${x[0].toLowerCase()}`).join(" · ")}</div>
    <div class="tbl-wrap"><table><thead><tr>${rep.columns.map(c => `<th class="${c.n ? "n" : ""}">${c.h}</th>`).join("")}</tr></thead>
    <tbody>${rep.rows.map(r => `<tr>${r.map((v, i) => `<td class="${rep.columns[i].n ? "n" : ""}">${cell(v, rep.columns[i])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
    [["⬇ PDF", "", () => exportPdf(rep), true], ["⬇ Excel", "", () => exportXlsx(rep), true]]);
  hydrateThumbs($("#dlgBody"));
}

/* =====================================================================
   REPORTS (same object feeds PDF, Excel and founder email)
   ===================================================================== */
function periodText() { const f = F(); return `Period: ${fmtD(f.from || S.loadedFrom)} to ${fmtD(f.to || todayISO())}`; }

const REPORTS = {
  customers() {
    const list = customerSummary(filtered());
    return { title: "Customer Report", subtitle: periodText(), section: "Customers",
      summary: [["Customers", list.length], ["Visits", list.reduce((s, c) => s + c.visits, 0)], ["Pieces", list.reduce((s, c) => s + c.qty, 0)], ["Value", "₹" + inr(list.reduce((s, c) => s + c.value, 0))]],
      columns: [{ h: "Customer", w: 28 }, { h: "Phone", w: 14 }, { h: "City", w: 14 }, { h: "Visits", w: 8, n: 1 }, { h: "First visit", w: 12 }, { h: "Last visit", w: 12 }, { h: "Total qty", w: 10, n: 1 }, { h: "Total ₹", w: 14, n: 1 }, { h: "Pending qty", w: 11, n: 1 }],
      rows: list.map(c => [c.name, c.phone, c.city, c.visits, fmtD(c.first), fmtD(c.last), c.qty, c.value, c.pending]) };
  },
  orders() {
    const rows = filtered();
    return { title: "Order & Dispatch Report", subtitle: periodText(), section: "Order lines",
      summary: [["Lines", rows.length], ["Pieces", rows.reduce((s, r) => s + r.qty, 0)], ["Red zone lines", rows.filter(r => deadlineZone(r).zone === "red").length], ["Unverified manual", rows.filter(r => r.is_manual && !r.verified).length]],
      columns: [{ h: "Date", w: 12 }, { h: "Customer", w: 24 }, { h: "Photo", w: 13, img: 1 }, { h: "Style No.", w: 15 }, { h: "Colours", w: 24 }, { h: "Size", w: 13 }, { h: "Sets", w: 7, n: 1 }, { h: "Qty", w: 7, n: 1 }, { h: "Rate ₹", w: 10, n: 1 }, { h: "Status", w: 18 }, { h: "Deadline", w: 12 }, { h: "Notes", w: 22 }],
      rows: rows.map(r => [fmtD(r.order_date), r.client_name, r.photos?.[0]?.id ?? null, styleCell(r), colorsText(r, "\n"), r.size || "", r.sets ?? "", r.qty, r.rate ?? "", statusCell(r) + (r.dispatched_on ? "\n" + fmtD(r.dispatched_on) : ""), fmtD(r.deadline), noteText(r)]),
      notes: [DISCLAIMER] };
  },
  designs(limit) {
    const list = computeDemand(filtered()).sort(SORTS[$("#dsSort").value]);
    return { title: limit ? `Hit Designs — Top ${limit}` : "Design Demand Report", subtitle: periodText() + ` · sorted by ${$("#dsSort").selectedOptions[0].text}`,
      columns: [{ h: "#", w: 5, n: 1 }, { h: "Design", w: 12 }, { h: "Name", w: 22 }, { h: "Customers", w: 10, n: 1 }, { h: "Orders", w: 8, n: 1 }, { h: "Qty", w: 8, n: 1 }, { h: "Avg rate ₹", w: 11, n: 1 }, { h: "Total ₹", w: 13, n: 1 }, { h: "Dispatched", w: 10, n: 1 }, { h: "Pending", w: 9, n: 1 }, { h: "Last order", w: 11 }],
      rows: (limit ? list.slice(0, limit) : list).map((d, i) => [i + 1, d.design_no, d.name, d.clients, d.orders, d.total_qty, d.avg_rate == null ? "" : Math.round(d.avg_rate), d.total_value, d.dispatched, d.pending, fmtD(d.last)]) };
  },
};

const fileName = rep => `${String(rep.fileTitle || rep.title).replace(/[^\w-]+/g, "_")}_${todayISO()}`;
const BRAND_RGB = [140, 107, 58];
const isRedText = v => typeof v === "string" && /MANUAL|Overdue|Revised|late/.test(v);
const imgColIds = rep => rep.columns.flatMap((c, i) => (c.img ? rep.rows.map(r => r[i]) : [])).filter(v => v != null);
const imgSize = src => new Promise(res => { const im = new Image(); im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => res(null); im.src = src; });
const fitBox = (d, box) => { const k = Math.min(box / d.w, box / d.h); return { w: d.w * k, h: d.h * k }; };

/* Excel: title block, key facts, table with small photos, notes. A4 landscape, fits one page wide. */
async function exportXlsx(rep) {
  try {
  await ensureThumbs(imgColIds(rep));
  const wb = new ExcelJS.Workbook(); wb.creator = C.COMPANY_NAME;
  const ws = wb.addWorksheet("Report", {
    pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.6, header: 0.3, footer: 0.3 }, horizontalCentered: true },
    headerFooter: { oddFooter: `&L${C.COMPANY_NAME}&C${rep.title}&RPage &P of &N` },
  });
  const n = rep.columns.length, gold = { type: "pattern", pattern: "solid", fgColor: { argb: "FF8C6B3A" } }, pale = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFBF5E9" } };
  ws.columns = rep.columns.map(c => ({ width: (c.w || 14) + 2 }));
  const band = (text, font, fill, height) => {
    const r = ws.addRow([text]); ws.mergeCells(r.number, 1, r.number, n);
    const c = ws.getCell(r.number, 1); c.font = font; c.alignment = { vertical: "middle", wrapText: true }; if (fill) c.fill = fill; if (height) r.height = height;
    return r;
  };
  band(`${C.COMPANY_NAME}  —  ${rep.title}`, { bold: true, size: 18, color: { argb: "FFFFFFFF" } }, gold, 34);
  band([rep.subtitle, `Generated ${fmtD(todayISO())}`].filter(Boolean).join("  ·  "), { italic: true, size: 12, color: { argb: "FF666666" } }, null, 20);
  const pairs = (rep.meta || []).filter(m => m[1] !== "" && m[1] != null);
  for (let i = 0; i < pairs.length; i += 3) band(pairs.slice(i, i + 3).map(([k, v]) => `${k}: ${v}`).join("      "), { size: 12, bold: true }, null, 20);
  if (rep.summary?.length) band(rep.summary.map(([k, v]) => `${k}: ${v}`).join("      "), { size: 13, bold: true, color: { argb: "FF4B3516" } }, pale, 24);
  ws.addRow([]);
  const head = ws.addRow(rep.columns.map(c => c.h)); head.height = 24;
  head.eachCell(c => { c.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } }; c.fill = gold; c.alignment = { vertical: "middle", wrapText: true }; });
  ws.pageSetup.printTitlesRow = `${head.number}:${head.number}`;
  ws.views = [{ state: "frozen", ySplit: head.number }];
  for (let i = 0; i < rep.rows.length; i++) {
    const r = rep.rows[i];
    const row = ws.addRow(r.map((v, j) => (rep.columns[j].img ? "" : v)));
    let hasImg = false;
    for (let j = 0; j < n; j++) {
      const c = row.getCell(j + 1), col = rep.columns[j];
      c.font = { size: 12, ...(isRedText(c.value) ? { bold: true, color: { argb: "FFB42318" } } : {}) };
      c.border = { bottom: { style: "hair", color: { argb: "FFCCCCCC" } } };
      c.alignment = { vertical: "middle", wrapText: true, horizontal: col.n ? "right" : "left" };
      if (col.n && typeof c.value === "number") c.numFmt = "#,##0";
      if (i % 2) c.fill = pale;
      const src = col.img && r[j] != null ? thumbCache.get(r[j]) : "";
      if (src) {
        const d = await imgSize(src); if (!d) continue;
        const f = fitBox(d, 84);
        ws.addImage(wb.addImage({ base64: src, extension: "jpeg" }), { tl: { col: j + 0.12, row: row.number - 1 + 0.08 }, ext: { width: f.w, height: f.h } });
        hasImg = true;
      }
    }
    if (hasImg) row.height = 70;
  }
  if (rep.rows.length) ws.autoFilter = { from: { row: head.number, column: 1 }, to: { row: head.number + rep.rows.length, column: n } };
  if (rep.notes?.length) { ws.addRow([]); rep.notes.forEach(t => band(t, { italic: true, size: 12, color: { argb: "FF4B3516" } }, null, 22)); }
  const buf = await wb.xlsx.writeBuffer();
  download(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), fileName(rep) + ".xlsx");
  } catch (e) { toast("❌ Excel: " + e.message, 5000); }
}

/* PDF: brand band, key facts, summary boxes, 12pt table with photos, notes, page numbers. */
async function buildPdf(rep) {
  await ensureThumbs(imgColIds(rep));
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 12;
  // jsPDF's built-in font has no ₹ sign or Hindi letters, so ₹ is printed as Rs.
  const clean = v => String(v ?? "").replace(/₹/g, "Rs. ");
  const font = (style, size, rgb = [42, 32, 23]) => { doc.setFont("helvetica", style); doc.setFontSize(size); doc.setTextColor(...rgb); };

  doc.setFillColor(...BRAND_RGB); doc.rect(0, 0, W, 24, "F");
  font("bold", 20, [255, 255, 255]); doc.text(clean(C.COMPANY_NAME || "MTO FMS"), M, 15.5);
  font("bold", 16, [255, 255, 255]); doc.text(clean(rep.title), W - M, 15.5, { align: "right" });
  let y = 34;
  font("normal", 12, [110, 100, 85]);
  doc.text(clean([rep.subtitle, `Generated ${fmtD(todayISO())}`].filter(Boolean).join("  ·  ")), M, y); y += 9;

  const pairs = (rep.meta || []).filter(m => m[1] !== "" && m[1] != null);
  if (pairs.length) {
    const cols = 3, cw = (W - 2 * M) / cols;
    pairs.forEach(([k, v], i) => {
      const x = M + (i % cols) * cw, yy = y + Math.floor(i / cols) * 7.5;
      font("bold", 12, [110, 85, 45]); doc.text(clean(k) + ":", x, yy);
      const kw = doc.getTextWidth(clean(k) + ": ");
      font("normal", 12); doc.text(doc.splitTextToSize(clean(v), cw - kw - 4)[0], x + kw, yy);
    });
    y += Math.ceil(pairs.length / cols) * 7.5 + 3;
  }
  if (rep.summary?.length) {
    const k = rep.summary.length, gap = 5, bw = (W - 2 * M - gap * (k - 1)) / k;
    rep.summary.forEach(([label, val], i) => {
      const x = M + i * (bw + gap);
      doc.setFillColor(251, 245, 233); doc.setDrawColor(232, 217, 187); doc.setLineWidth(0.3); doc.roundedRect(x, y, bw, 21, 2.5, 2.5, "FD");
      font("bold", 17); doc.text(clean(val), x + 5, y + 9.5);
      font("normal", 12, [110, 100, 85]); doc.text(clean(label), x + 5, y + 17);
    });
    y += 28;
  }
  font("bold", 15); doc.text(clean(rep.section || "Details"), M, y + 2);
  doc.setDrawColor(...BRAND_RGB); doc.setLineWidth(0.6); doc.line(M, y + 4.5, W - M, y + 4.5); y += 8;

  const IMG = 24;
  doc.autoTable({
    startY: y, head: [rep.columns.map(c => clean(c.h))],
    body: rep.rows.map(r => r.map((v, i) => (rep.columns[i].img ? "" : rep.columns[i].n && typeof v === "number" ? inr(v) : clean(v)))),
    styles: { font: "helvetica", fontSize: 12, cellPadding: 2, overflow: "linebreak", valign: "middle", textColor: [42, 32, 23], lineColor: [232, 217, 187], lineWidth: 0.1 },
    headStyles: { fillColor: BRAND_RGB, textColor: 255, fontStyle: "bold", fontSize: 12 },
    alternateRowStyles: { fillColor: [251, 245, 233] },
    columnStyles: Object.fromEntries(rep.columns.map((c, i) => [i, c.img ? { cellWidth: IMG + 4 } : { halign: c.n ? "right" : "left" }])),
    margin: { left: M, right: M, top: 16, bottom: 16 }, showHead: "everyPage", rowPageBreak: "avoid",
    didParseCell: h => {
      if (h.section !== "body") return;
      if (isRedText(h.cell.raw)) { h.cell.styles.textColor = [180, 35, 24]; h.cell.styles.fontStyle = "bold"; }
      if (rep.columns[h.column.index].img && thumbCache.get(rep.rows[h.row.index][h.column.index])) h.cell.styles.minCellHeight = IMG + 4;
    },
    didDrawCell: h => {
      if (h.section !== "body" || !rep.columns[h.column.index].img) return;
      const src = thumbCache.get(rep.rows[h.row.index][h.column.index]); if (!src) return;
      try {
        const p = doc.getImageProperties(src), f = fitBox({ w: p.width, h: p.height }, IMG);
        doc.addImage(src, "JPEG", h.cell.x + (h.cell.width - f.w) / 2, h.cell.y + (h.cell.height - f.h) / 2, f.w, f.h);
      } catch (e) { /* a broken picture must not stop the report */ }
    },
  });
  y = doc.lastAutoTable.finalY + 9;
  for (const note of rep.notes || []) {
    const lines = doc.splitTextToSize(clean(note), W - 2 * M);
    if (y + lines.length * 6 > H - 16) { doc.addPage(); y = 20; }
    font(note === DISCLAIMER ? "bolditalic" : "italic", 12, [75, 58, 34]); doc.text(lines, M, y); y += lines.length * 6 + 3;
  }
  const pages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p); doc.setDrawColor(232, 217, 187); doc.setLineWidth(0.2); doc.line(M, H - 11, W - M, H - 11);
    font("normal", 12, [120, 110, 95]); doc.text(clean(C.COMPANY_NAME || ""), M, H - 5.5); doc.text(`Page ${p} of ${pages}`, W - M, H - 5.5, { align: "right" });
  }
  return doc;
}
const exportPdf = async rep => { try { (await buildPdf(rep)).save(fileName(rep) + ".pdf"); } catch (e) { toast("❌ PDF: " + e.message, 5000); } };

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
        const pdf = (await buildPdf(fresh)).output("datauristring").split(",")[1];
        const r = await callScript({ action: "email", subject, html: `<p>Hit designs (${esc(fresh.subtitle)})</p>${table}<p style="color:#888;font-size:12px">Sent from MTO FMS by ${esc(C.USER_LABEL || "")}</p>`, pdfBase64: pdf, filename: fileName(fresh) + ".pdf" });
        closeDialog(); toast(`✅ Email sent (${r.to || "founder"})`, 4000);
      } catch (e) { btn.disabled = false; btn.textContent = "Send 📧"; toast("❌ " + e.message, 5000); }
    }]]);
}

/* =====================================================================
   DIALOG + NAV + BOOT
   ===================================================================== */
function openDialog(title, html, actions = []) {
  $("#dlgTitle").textContent = title; $("#dlgBody").onclick = null; $("#dlgBody").innerHTML = html; $("#dlgTools").innerHTML = ""; $("#dlgFoot").innerHTML = "";
  actions.forEach(([label, cls, fn]) => {
    const b = Object.assign(document.createElement("button"), { type: "button", className: `btn ${cls}`, textContent: label });
    b.onclick = () => fn(b); $("#dlgFoot").append(b);
  });
  if (!$("#dlg").open) $("#dlg").showModal();
}
const closeDialog = () => $("#dlg").close();

function renderCurrent() {
  ({ customers: renderCustomers, orders: renderOrders, designs: renderDesigns, history: renderHistory, news: renderNews })[S.view]?.();
}

/* What's new: notes about this system, kept in Supabase table portal_news (system = 'mto').
   A note counts as read once this browser has opened the tab after it was written. */
const NEWS_KEY = () => "mto_news_seen_" + ($("#whoami").textContent || "");
const newsSeen = () => +localStorage.getItem(NEWS_KEY()) || 0;
function newsBadge() {
  const n = (S.news || []).filter(x => x.id > newsSeen()).length, d = $("#newsDot");
  d.hidden = !n; d.textContent = n;
}
async function loadNews() { try { S.news = await api.news(); } catch (e) { S.news = []; console.warn("What's new:", e.message); } newsBadge(); }
function renderNews() {
  const seen = newsSeen(), list = S.news || [];
  $("#newsList").innerHTML = list.map(n => `<div class="newsitem ${n.id > seen ? "unread" : ""}">
      <div class="row" style="gap:8px;align-items:center"><span class="badge ${n.kind === "Fix" ? "warn" : "ok"}">${esc(n.kind || "New")}</span><b>${esc(n.title)}</b>${n.id > seen ? ' <span class="badge bad">NEW</span>' : ""}<span class="right small muted">${fmtD(String(n.created_at).slice(0, 10))}</span></div>
      <div style="margin-top:6px;white-space:pre-wrap">${esc(n.body)}</div></div>`).join("") || `<div class="muted">Abhi koi update nahi hai.</div>`;
  if (list.length) { localStorage.setItem(NEWS_KEY(), Math.max(...list.map(n => n.id))); newsBadge(); }
}

const HERO = {
  entry: ["New Entry", "Visit date, client name and every design of the order in a single entry."],
  customers: ["Customers", "Who came how many times, and what they ordered on each visit."],
  orders: ["Orders / Dispatch", "Status and dispatch date of every order line."],
  designs: ["Design Demand", "Which designs are hits, which are slow, and what is pending dispatch."],
  history: ["Edit History", "Every change made to an entry: who changed it, when, the old value and the new value."],
  news: ["What's new", "MTO FMS me jo bhi naya juda ya badla, yahan likha milta hai."],
};

function showView(v) {
  $("#heroTitle").textContent = HERO[v][0]; $("#heroSub").textContent = HERO[v][1];
  S.view = v;
  $$("nav.tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === v));
  $$("section.view").forEach(s => s.classList.toggle("on", s.id === "v-" + v));
  const noFilter = v === "entry" || v === "history" || v === "news";
  const fb = $("#filterBar"); fb.hidden = noFilter;
  if (!noFilter) $("#v-" + v).prepend(fb);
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
  wireEntry(); wireOrders(); wirePhotoZoom(); renderDelChip(); showView("entry"); syncDesignsFromSheet(); loadNews();
  $$("nav.tabs button").forEach(b => (b.onclick = () => showView(b.dataset.tab)));
  ["fFrom", "fTo", "fClient", "fDesign", "fStatus", "fManual", "fZone"].forEach(id => $("#" + id).addEventListener(id.match(/fClient|fDesign/) ? "input" : "change", onFilterChange));
  $("#btnReset").onclick = () => { ["fTo", "fClient", "fDesign", "fStatus", "fManual", "fZone"].forEach(id => ($("#" + id).value = "")); $("#fFrom").value = S.loadedFrom; renderCurrent(); };
  $("#dsSort").onchange = renderDesigns;
  $("#hSearch").oninput = () => renderHistory(false);
  $("#hPdf").onclick = () => exportPdf(historyReport(historyRows()));
  $("#hXlsx").onclick = () => exportXlsx(historyReport(historyRows()));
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
