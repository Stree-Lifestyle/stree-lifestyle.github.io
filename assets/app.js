/* ====================================================================
   Stree Asset Desk. Data: Supabase tables asset_*. Who may see or change
   what, the asset numbers and the history are made in the database
   (STREE-Supabase/12_asset_desk.sql), not here.
   Data loads once; every filter and search then runs in the browser.
   ==================================================================== */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const fmtD = s => { if (!s) return ''; const d = new Date(String(s).length <= 10 ? s + 'T00:00:00' : s); return pad(d.getDate()) + '-' + pad(d.getMonth() + 1) + '-' + d.getFullYear(); };
const fmtDT = s => { const d = new Date(s); return fmtD(s) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const DEMO = /[?&]demo=1/.test(location.search);
const TABS = [['inv', 'Main Inventory'], ['dept', 'Department-wise'], ['emp', 'Employee-wise'], ['dam', 'Damage Inventory'], ['mail', 'Mail ID & Password'], ['hist', 'History'], ['set', 'Settings']];
const ACT = { add: 'Naya joda', give: 'Diya', return: 'Wapas liya', damage: 'Damage me dala', repair: 'Theek hua', edit: 'Badla', delete: 'Hataya' };
const D = { types: [], lists: {}, people: [], assets: [], moves: [], mails: [], mlog: [] };
let db, CAN = { assets: true, mail: true, edit: true, down: true, set: true }, tab = 'inv', F = { q: '', type: '', place: '', pick: '' }, SEL = new Set(), REPORT = null;

/* When an asset comes back: which stock should the form suggest for its condition?
   Returns 'stock' (can be given again) or 'damaged' (Damage Inventory). The person can still change it. */
function stockAfterReturn(condition) {
  // Decided by Ajita, 30 Dec 2026: only a damaged item goes to Damage Inventory; Average goes back to Main Inventory.
  return /damage|broken|kharab/i.test(condition) ? 'damaged' : 'stock';
}

// ---------- data ----------
function live(sb) {
  const ok = r => { if (r.error) throw new Error(r.error.message); return r.data; };
  return {
    async all(t, cols, key) {
      const out = [];
      for (let i = 0; ; i += 1000) { const p = ok(await sb.from(t).select(cols || '*').order(key || 'id').range(i, i + 999)); out.push(...p); if (p.length < 1000) return out; }
    },
    rpc: async (n, a) => ok(await sb.rpc(n, a)),
    insert: async (t, row) => ok(await sb.from(t).insert(row)),
    update: async (t, k, v, patch) => { const r = ok(await sb.from(t).update(patch).eq(k, v).select(k)); if (!r.length) throw new Error('Kuch nahi badla. Page dobara kholein.'); }
  };
}
async function load() {
  const none = Promise.resolve([]), a = CAN.assets, m = CAN.mail;
  const [types, lists, people, assets, moves, mails, mlog] = await Promise.all([
    a ? db.all('asset_types', '*', 'sort') : none, db.all('asset_lists'), db.all('asset_people', '*', 'code'), a ? db.all('assets') : none, a ? db.all('asset_moves') : none,
    m ? db.all('asset_mails', 'id,email,person_code,dept,remark,active,pass_at,by_name,created_at') : none, m ? db.all('asset_mail_log') : none]);
  Object.assign(D, { types, people, assets, moves: moves.reverse(), mails, mlog: mlog.reverse() });
  D.lists = {}; lists.forEach(l => D.lists[l.id] = l.items);
}
const typeOf = c => D.types.find(t => t.code === c) || { code: c, name: c, model_label: 'Model name', companies: [] };
const person = c => D.people.find(p => p.code === c);
const pname = c => { const p = person(c); return p ? p.name + ' (' + p.code + ')' : c || ''; };
const place = a => a.status === 'stock' ? 'Inventory' : a.status === 'damaged' ? 'Damage Inventory' : a.status === 'dept' ? a.dept : pname(a.person_code);
const chip = a => `<span class="chip ${a.status === 'stock' ? 'ok' : a.status === 'damaged' ? 'bad' : ''}">${esc(place(a))}</span>`;
const byNo = (x, y) => x.asset_no.localeCompare(y.asset_no, 'en', { numeric: true });

// ---------- table + report: one definition feeds the screen, the print and the Excel ----------
const COL = {
  no: ['Asset ID', a => a.asset_no, 'no'], type: ['Asset', a => typeOf(a.type_code).name], company: ['Company', a => a.company], model: ['Model / Number', a => a.model],
  serial: ['Serial No.', a => a.serial_no], cond: ['Condition', a => a.condition], where: ['Kahan / kiske paas', place], given: ['Dene ki date', a => fmtD(a.given_on)], remark: ['Remark', a => a.remark]
};
function table(cols, rows, act, pick) {
  if (!rows.length) return '<div class="empty">Yahan abhi kuch nahi hai.</div>';
  return `<div class="scroll"><table><thead><tr>${pick ? '<th class="np"></th>' : ''}${cols.map(c => `<th class="${c[2] || ''}">${c[0]}</th>`).join('')}${act ? '<th class="np"></th>' : ''}</tr></thead><tbody>` +
    rows.map(r => `<tr>${pick ? `<td class="np">${r.status === 'stock' ? `<input type="checkbox" data-sel="${r.id}" aria-label="${esc(r.asset_no)} chunein" ${SEL.has(r.id) ? 'checked' : ''}>` : ''}</td>` : ''}` +
      cols.map(c => `<td class="${c[2] || ''}">${c[0] === COL.where[0] && r.asset_no ? chip(r) : esc(c[1](r))}</td>`).join('') + (act ? `<td class="act np">${act(r)}</td>` : '') + '</tr>').join('') + '</tbody></table></div>';
}
const btn = (d, id, t, c) => `<button class="b s ${c || 'g'}" data-do="${d}" data-id="${esc(id)}">${t}</button> `;
const actions = a => (!CAN.edit ? '' : a.status === 'stock' ? btn('give', a.id, 'Dein', '') + btn('damage', a.id, 'Damage') : a.status === 'damaged' ? btn('repair', a.id, 'Theek ho gaya', '') : btn('return', a.id, 'Wapas lein', '')) + (CAN.edit ? btn('edit', a.id, 'Edit') : '') + btn('one', a.id, 'History');
const reportBtns = () => CAN.down ? '<button class="b g" data-do="excel">Excel</button><button class="b g" data-do="print">Print / PDF</button>' : '';
function setReport(name, cols, rows) { REPORT = { name, cols, rows }; return `<div class="ponly"><h2>Stree Lifestyle: ${esc(name)} <small>${fmtD(today())} · ${rows.length} line</small></h2></div>`; }
const opts = (L, v, first) => (first == null ? '' : `<option value="">${first}</option>`) + L.map(x => { const k = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k[0])}" ${k[0] === v ? 'selected' : ''}>${esc(k[1])}</option>`; }).join('');
const typeOpts = (v, first, all) => opts(D.types.filter(t => all || t.active).map(t => [t.code, t.name + ' (' + t.code + ')']), v, first);
const hit = a => { const q = F.q.trim().toLowerCase(); return (!F.type || a.type_code === F.type) && (!q || [a.asset_no, typeOf(a.type_code).name, a.company, a.model, a.serial_no, a.remark, place(a)].join(' ').toLowerCase().includes(q)); };
const search = `<label>Khojein<input id="q" type="search" placeholder="ID, model, serial, naam"></label><label>Asset<select data-f="type">__T__</select></label>`;
const searchBar = () => search.replace('__T__', () => typeOpts(F.type, 'Sab', true));

// ---------- screens ----------
const VIEW = {
  inv() {
    const rows = D.assets.filter(a => hit(a) && (!F.place || a.status === F.place)).sort(byNo), cols = Object.values(COL);
    const n = (c, s) => D.assets.filter(a => a.type_code === c && (!s || a.status === s)).length;
    const sum = D.types.filter(t => n(t.code));
    return (sum.length ? `<div class="card np"><h2>Ek nazar me</h2><div class="scroll"><table><thead><tr><th>Asset</th><th class="n">Kul</th><th class="n">Inventory me</th><th class="n">Department ke paas</th><th class="n">Employee ke paas</th><th class="n">Damage</th></tr></thead><tbody>` +
      sum.map(t => `<tr><td>${esc(t.name)}</td>${['', 'stock', 'dept', 'person', 'damaged'].map(s => `<td class="n">${n(t.code, s)}</td>`).join('')}</tr>`).join('') + '</tbody></table></div></div>' : '') +
      `<div class="card"><div class="bar">${searchBar()}<label>Kahan hai<select data-f="place">${opts([['stock', 'Inventory me'], ['dept', 'Department ke paas'], ['person', 'Employee ke paas'], ['damaged', 'Damage']], F.place, 'Sab')}</select></label><span class="sp"></span>
      ${CAN.edit ? `<button class="b" data-do="add">+ Naya asset</button><button class="b" data-do="giveSel" id="giveSel" ${SEL.size ? '' : 'disabled'}>Chune hue dein (${SEL.size})</button>` : ''}${reportBtns()}</div>${setReport('Main Inventory', cols, rows)}${table(cols, rows, actions, CAN.edit)}</div>`;
  },
  dept() { return grouped('dept', 'Department-wise', D.lists.departments || [], a => a.dept, x => x); },
  emp() { return grouped('person', 'Employee-wise', D.people.map(p => p.code), a => a.person_code, pname); },
  dam() {
    const rows = D.assets.filter(a => a.status === 'damaged' && hit(a)).sort(byNo), cols = [COL.no, COL.type, COL.company, COL.model, COL.serial, COL.cond, COL.remark, ['Damage me kab aaya', a => { const m = D.moves.find(m => m.asset_id === a.id && ['damage', 'return'].includes(m.action)); return m ? fmtD(m.on_date) + (m.remark ? ': ' + m.remark : '') : ''; }]];
    return `<div class="card"><div class="bar">${searchBar()}<span class="sp"></span>${reportBtns()}</div>${setReport('Damage Inventory', cols, rows)}${table(cols, rows, actions)}</div>`;
  },
  mail() {
    const q = F.q.trim().toLowerCase(), rows = D.mails.filter(m => !q || [m.email, pname(m.person_code), m.dept, m.remark].join(' ').toLowerCase().includes(q));
    const cols = [['Mail ID', m => m.email], ['Employee', m => pname(m.person_code)], ['Department', m => m.dept], ['Remark', m => m.remark], ['Status', m => m.active ? 'Chalu' : 'Band'], ['Password kab bhara', m => fmtD(m.pass_at)]];
    const act = m => (m.pass_at ? btn('show', m.id, 'Password dekhein', '') : '') + btn('mailEdit', m.id, 'Edit') + btn('mailDel', m.id, 'Hatayein', 'r');
    const lcols = [['Kab', l => fmtDT(l.at)], ['Mail ID', l => l.email], ['Kya hua', l => ({ added: 'Joda', edited: 'Badla', 'password changed': 'Password badla', 'password seen': 'Password dekha', deleted: 'Hataya' }[l.what] || l.what)], ['Kisne', l => l.by_name]];
    return `<div class="card"><div class="bar"><label>Khojein<input id="q" type="search" placeholder="Mail ID ya naam"></label><span class="sp"></span><button class="b" data-do="mailAdd">+ Nayi mail ID</button>${reportBtns()}</div>${setReport('Mail IDs', cols, rows)}${table(cols, rows, act)}<p class="muted np">Password Excel aur print me kabhi nahi aata.</p></div>
      <div class="card np"><h2>Kisne kya dekha ya badla</h2>${table(lcols, D.mlog.slice(0, 50))}</div>`;
  },
  hist() {
    const q = F.q.trim().toLowerCase(), rows = D.moves.filter(m => !q || [m.asset_no, m.from_text, m.to_text, m.remark, m.by_name].join(' ').toLowerCase().includes(q));
    return `<div class="card"><div class="bar"><label>Khojein<input id="q" type="search" placeholder="Asset ID, naam"></label><span class="sp"></span>${reportBtns()}</div>${setReport('History', HCOL, rows)}${table(HCOL, rows.slice(0, 300))}${rows.length > 300 ? '<p class="muted">Screen par naye 300 dikh rahe hain. Excel me sab aayenge.</p>' : ''}</div>`;
  },
  set() {
    const tcols = [['Code', t => t.code, 'no'], ['Asset', t => t.name], ['Model wale box ka naam', t => t.model_label], ['Company ki list', t => t.companies.join(', ')], ['Status', t => t.active ? 'Chalu' : 'Band']];
    const pcols = [['Code', p => p.code, 'no'], ['Naam', p => p.name], ['Department', p => p.dept], ['Status', p => p.active ? 'Chalu' : 'Band']];
    const list = (id, name) => `<div class="card"><h2>${name}</h2><p>${(D.lists[id] || []).map(x => `<span class="chip">${esc(x)}<button data-do="listDel" data-id="${id}" data-v="${esc(x)}" aria-label="${esc(x)} hatayein">×</button></span> `).join('')}</p><div class="bar"><input id="new_${id}" placeholder="Naya naam" aria-label="${name}: naya naam">${btn('listAdd', id, 'Jodein', '')}</div></div>`;
    return `<div class="card"><h2>Asset ke type <small>(ID isi code se banti hai: AC001, MOB001)</small></h2>${table(tcols, D.types, t => btn('typeEdit', t.code, 'Edit'))}<p><button class="b" data-do="typeAdd">+ Naya type</button></p></div>
      ${list('departments', 'Department')}${list('conditions', 'Condition')}
      <div class="card"><h2>Employees <small>(ERP se jude naye log apne aap aate hain)</small></h2>${table(pcols, D.people, p => btn('perEdit', p.code, 'Edit'))}<p><button class="b" data-do="perAdd">+ Naam jodein</button></p></div>`;
  }
};
const HCOL = [['Date', m => fmtD(m.on_date)], ['Asset ID', m => m.asset_no, 'no'], ['Kya hua', m => ACT[m.action]], ['Kahan se', m => m.from_text], ['Kahan', m => m.to_text], ['Condition', m => m.condition], ['Remark', m => m.remark], ['Kisne kiya', m => m.by_name], ['Entry ka samay', m => fmtDT(m.at)]];
function grouped(status, title, keys, keyOf, label) {
  const all = D.assets.filter(a => a.status === status && hit(a) && (!F.pick || keyOf(a) === F.pick)).sort((x, y) => label(keyOf(x)).localeCompare(label(keyOf(y))) || byNo(x, y));
  const cols = [[status === 'dept' ? 'Department' : 'Employee', a => label(keyOf(a))], COL.no, COL.type, COL.company, COL.model, COL.serial, COL.cond, COL.given, COL.remark];
  const groups = [...new Set(all.map(keyOf))], empty = F.pick && !groups.length ? [F.pick] : [];
  return `<div class="card np"><div class="bar"><label>${status === 'dept' ? 'Department' : 'Employee'}<select data-f="pick">${opts(keys.map(k => [k, label(k)]), F.pick, 'Sab')}</select></label>${searchBar()}<span class="sp"></span>${CAN.edit ? `<button class="b" data-do="giveTo" data-id="${status}">+ Asset dein</button>` : ''}${reportBtns()}</div>${all.length || empty.length ? '' : '<div class="empty">Abhi kisi ko kuch diya nahi hai.</div>'}</div>${setReport(title, cols, all)}` +
    groups.concat(empty).map(g => { const L = all.filter(a => keyOf(a) === g), p = status === 'person' && person(g); return `<div class="card"><h2>${esc(label(g))} <small>${L.length} asset</small> ${p && !p.active && L.length ? '<span class="chip bad">Band employee: wapas lena baaki</span>' : ''}</h2>${table(cols.slice(1), L, actions)}</div>`; }).join('');
}
function render(keep) {
  const TT = TABS.filter(t => t[0] === 'mail' ? CAN.mail : t[0] === 'set' ? CAN.assets && CAN.set : CAN.assets);
  if (!TT.some(t => t[0] === tab)) tab = TT[0][0];
  $('nav').innerHTML = TT.map(t => `<button data-tab="${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}</button>`).join('');
  $('main').innerHTML = VIEW[tab]();
  const q = $('q'); if (q) { q.value = F.q; if (keep) { q.focus(); q.setSelectionRange(F.q.length, F.q.length); } }
}

// ---------- forms ----------
let SAVE = null;
const f = (id, label, html) => `<div class="f"><label for="${id}">${label}</label>${html}</div>`;
const inp = (id, label, v, extra) => f(id, label, `<input id="${id}" value="${esc(v)}" ${extra || ''}>`);
const condSel = v => f('c', 'Condition', `<select id="c">${opts([...new Set([...(D.lists.conditions || []), v].filter(Boolean))], v, 'Chunein')}</select>`);
const dateIn = l => inp('d', l, today(), `type="date" max="${today()}"`);
const val = id => $(id).value.trim();
function pop(title, body, save, label) {
  SAVE = save; $('pop').innerHTML = `<div class="overlay"><form class="modal" role="dialog" aria-label="${esc(title)}"><h2>${esc(title)}</h2><div class="err" id="err" hidden></div>${body}<div class="bar">${save ? `<button class="b" id="ok">${label || 'Save'}</button>` : ''}<button class="b g" type="button" data-do="close">${save ? 'Rehne dein' : 'Band karein'}</button></div></form></div>`;
  const x = $('pop').querySelector('input:not([type=radio]):not([type=checkbox]),select'); if (x) x.focus();
}
const close = () => { $('pop').innerHTML = ''; SAVE = null; };
function toast(t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 3500); }
const plain = m => /duplicate key/.test(m) ? 'Yeh pehle se list me hai.' : /JWT|Failed to fetch/i.test(m) ? 'Internet ya login ki dikkat hai. Page dobara kholein.' : /asset_mails_email_check|null value/.test(m) ? 'Sahi mail ID likhein.' : m;
document.addEventListener('submit', async e => {
  e.preventDefault(); if (!SAVE) return;
  const b = $('ok'); b.disabled = true; $('err').hidden = true;
  let msg;
  try { msg = await SAVE(); }
  catch (x) { $('err').textContent = plain(x.message); $('err').hidden = false; b.disabled = false; return; }
  close(); toast(msg || 'Save ho gaya');
  try { await load(); } catch (x) { toast('Save ho gaya, par nayi list load nahi hui. Page dobara kholein.'); }
  render();
});
function assetForm(a) {
  const t = a ? typeOf(a.type_code) : null;
  pop(a ? a.asset_no + ' edit' : 'Naya asset', (a ? '' : `<div class="two">${f('t', 'Asset *', `<select id="t">${typeOpts(F.type, 'Chunein')}</select>`)}${inp('n', 'Kitne hain', 1, 'type="number" min="1" max="200"')}</div>`) +
    `<div class="two">${f('co', 'Company', `<input id="co" list="cos" value="${esc(a && a.company)}"><datalist id="cos"></datalist>`)}<div class="f"><label for="m" id="ml">Model name</label><input id="m" value="${esc(a && a.model)}"></div>${inp('s', 'Serial number', a && a.serial_no)}${condSel(a ? a.condition : '')}</div>${inp('r', 'Remark', a && a.remark)}<p class="muted">Jo box laagu na ho use khaali chhod dein. Asset ID apne aap banegi.</p>${a && ['stock', 'damaged'].includes(a.status) ? btn('del', a.id, 'Yeh asset hatayein', 'r').replace('<button', '<button type="button"') : ''}`,
    async () => {
      const p = { company: val('co'), model: val('m'), serial_no: val('s'), condition: val('c'), remark: val('r') };
      if (a) { await db.update('assets', 'id', a.id, p); return a.asset_no + ' save ho gaya'; }
      if (!val('t')) throw new Error('Asset ka type chunein');
      const r = await db.rpc('asset_add', { p: { ...p, type_code: val('t') }, p_qty: parseInt(val('n'), 10) || 0 });
      return r.length === 1 ? r[0].asset_no + ' ban gaya' : r[0].asset_no + ' se ' + r[r.length - 1].asset_no + ' ban gaye';
    });
  const sync = () => { const y = t || typeOf(val('t')); $('ml').textContent = y.model_label; $('cos').innerHTML = [...new Set([...y.companies, ...D.assets.filter(x => x.type_code === y.code).map(x => x.company)])].filter(Boolean).map(x => `<option value="${esc(x)}">`).join(''); };
  if (!a) $('t').onchange = sync; sync();
}
function giveForm(ids, kind, to) {
  const fixed = ids.length > 0, stock = D.assets.filter(a => a.status === 'stock').sort(byNo), name = a => `${a.asset_no} · ${typeOf(a.type_code).name} ${a.company} ${a.model}`;
  if (!stock.length) return toast('Inventory me dene ke liye koi asset nahi hai');
  pop('Asset dein', (fixed ? `<p>${stock.filter(a => ids.includes(a.id)).map(a => `<span class="chip ok">${esc(name(a))}</span> `).join('')}</p>`
    : f('pq', 'Inventory me se chunein', '<input id="pq" type="search" placeholder="ID ya model se khojein">') + `<div class="pick f">${stock.map(a => `<label><input type="checkbox" name="g" value="${a.id}"> <span>${esc(name(a))}</span></label>`).join('')}</div>`) +
    `<div class="f"><label><input type="radio" name="k" value="person" ${kind !== 'dept' ? 'checked' : ''}> Employee ko</label><label><input type="radio" name="k" value="dept" ${kind === 'dept' ? 'checked' : ''}> Department ko</label></div>
    <div id="kp">${f('pp', 'Employee *', `<select id="pp">${opts(D.people.filter(p => p.active).map(p => [p.code, pname(p.code)]), to, 'Chunein')}</select>`)}</div><div id="kd">${f('dd', 'Department *', `<select id="dd">${opts(D.lists.departments || [], to, 'Chunein')}</select>`)}</div>
    <div class="two">${dateIn('Dene ki date')}${condSel(ids.length === 1 ? D.assets.find(a => a.id === ids[0]).condition : '')}</div>${inp('r', 'Remark', '')}`,
    async () => {
      const L = fixed ? ids : [...document.querySelectorAll('[name=g]:checked')].map(x => +x.value), per = document.querySelector('[name=k]:checked').value === 'person';
      if (!L.length) throw new Error('Kam se kam ek asset chunein');
      if (!val(per ? 'pp' : 'dd')) throw new Error(per ? 'Employee chunein' : 'Department chunein');
      await db.rpc('asset_move', { p_ids: L, p_action: 'give', p: { [per ? 'person_code' : 'dept']: val(per ? 'pp' : 'dd'), on_date: val('d'), condition: val('c'), remark: val('r') } });
      SEL.clear(); return L.length + ' asset de diya';
    }, 'Dein');
  const kd = () => { const per = document.querySelector('[name=k]:checked').value === 'person'; $('kp').hidden = !per; $('kd').hidden = per; };
  document.querySelectorAll('[name=k]').forEach(x => x.onchange = kd); kd();
  if (!fixed) $('pq').oninput = () => document.querySelectorAll('.pick label').forEach(l => l.hidden = !l.textContent.toLowerCase().includes(val('pq').toLowerCase()));
}
function backForm(a) {
  pop(a.asset_no + ' wapas lein', `<p>${esc(typeOf(a.type_code).name)} ${esc(a.company)} ${esc(a.model)}, abhi: <b>${esc(place(a))}</b></p><div class="two">${dateIn('Wapsi ki date')}${condSel(a.condition)}</div>
    <div class="f"><label>Kahan rakhna hai</label><label><input type="radio" name="to" value="stock"> Main Inventory (dobara de sakte hain)</label><br><label><input type="radio" name="to" value="damaged"> Damage Inventory</label></div>${inp('r', 'Remark', '')}`,
    async () => { const to = document.querySelector('[name=to]:checked').value; await db.rpc('asset_move', { p_ids: [a.id], p_action: 'return', p: { to, on_date: val('d'), condition: val('c'), remark: val('r') } }); return a.asset_no + (to === 'stock' ? ' inventory me wapas aa gaya' : ' damage inventory me gaya'); }, 'Wapas lein');
  const sug = () => { document.querySelector(`[name=to][value=${stockAfterReturn(val('c'))}]`).checked = true; }; $('c').onchange = sug; sug();
}
function moveForm(a, action, title, label) {
  pop(a.asset_no + ' ' + title, `<div class="two">${dateIn('Date')}${condSel(action === 'damage' ? (D.lists.conditions || []).find(c => stockAfterReturn(c) === 'damaged') || a.condition : '')}</div>${inp('r', 'Remark', '')}`,
    async () => { await db.rpc('asset_move', { p_ids: [a.id], p_action: action, p: { on_date: val('d'), condition: val('c'), remark: val('r') } }); return a.asset_no + ' ' + label; });
}
function mailForm(m) {
  pop(m ? 'Mail ID edit' : 'Nayi mail ID', `${inp('e', 'Mail ID *', m && m.email, 'type="email" required autocomplete="off"')}<div class="two">${f('pp', 'Employee', `<select id="pp">${opts(D.people.filter(p => p.active || m && m.person_code === p.code).map(p => [p.code, pname(p.code)]), m && m.person_code, 'Koi nahi')}</select>`)}${f('dd', 'Department', `<select id="dd">${opts([...new Set([...(D.lists.departments || []), m && m.dept].filter(Boolean))], m && m.dept, 'Koi nahi')}</select>`)}</div>
    ${inp('pw', m && m.pass_at ? 'Naya password (khaali = purana hi rahega)' : 'Password', '', 'type="password" autocomplete="new-password"')}${inp('r', 'Remark', m && m.remark)}<div class="f"><label><input type="checkbox" id="on" ${!m || m.active ? 'checked' : ''}> Chalu hai</label></div>`,
    async () => { await db.rpc('asset_mail_save', { p: { ...(m ? { id: m.id } : {}), email: val('e'), person_code: val('pp') || null, dept: val('dd'), remark: val('r'), active: $('on').checked }, p_pass: $('pw').value }); });
}
function typeForm(t) {
  pop(t ? t.name + ' edit' : 'Naya type', `<div class="two">${t ? '' : inp('k', 'ID ka code * (jaise AC, MOB)', '', 'maxlength="6" pattern="[A-Za-z]{2,6}" title="2 se 6 angrezi akshar" required')}${inp('nm', 'Asset ka naam *', t && t.name, 'required')}${inp('ml2', 'Model wale box ka naam', t ? t.model_label : 'Model name')}${inp('cs', 'Company ki list (comma se alag)', t ? t.companies.join(', ') : '')}</div><div class="f"><label><input type="checkbox" id="on" ${!t || t.active ? 'checked' : ''}> Chalu hai</label></div>`,
    async () => { const p = { name: val('nm'), model_label: val('ml2') || 'Model name', companies: [...new Set(val('cs').split(',').map(x => x.trim()).filter(Boolean))], active: $('on').checked }; if (t) await db.update('asset_types', 'code', t.code, p); else await db.insert('asset_types', { code: val('k').toUpperCase(), ...p }); });
}
function perForm(p) {
  pop(p ? p.name + ' edit' : 'Naam jodein', `<div class="two">${p ? '' : inp('k', 'Employee code *', '', 'required')}${inp('nm', 'Naam *', p && p.name, 'required')}${f('dd', 'Department', `<select id="dd">${opts([...new Set([...(D.lists.departments || []), p && p.dept].filter(Boolean))], p && p.dept, 'Chunein')}</select>`)}</div><div class="f"><label><input type="checkbox" id="on" ${!p || p.active ? 'checked' : ''}> Chalu hai</label></div>`,
    async () => { const x = { name: val('nm'), dept: val('dd'), active: $('on').checked }; if (p) await db.update('asset_people', 'code', p.code, x); else await db.insert('asset_people', { code: val('k').toUpperCase(), ...x }); });
}
async function saveList(id, items) { try { await db.update('asset_lists', 'id', id, { items }); await load(); render(); toast('Save ho gaya'); } catch (x) { toast(plain(x.message)); } }

// ---------- reports ----------
function loadXlsx() { return window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('Excel ka helper load nahi hua')); document.head.appendChild(s); }); }
async function excel() {
  const R = REPORT; if (!R.rows.length) return toast('Report me abhi kuch nahi hai');
  try {
    await loadXlsx();
    const rows = [['Stree Lifestyle: ' + R.name, '', fmtD(today())], [], R.cols.map(c => c[0]), ...R.rows.map(r => R.cols.map(c => String(c[1](r) == null ? '' : c[1](r))))];
    const ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = R.cols.map((c, i) => ({ wch: Math.min(40, Math.max(...rows.slice(2).map(r => r[i].length)) + 2) }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, R.name.slice(0, 31)); XLSX.writeFile(wb, R.name.replace(/\W+/g, '-') + '-' + today() + '.xlsx');
  } catch (x) { toast(x.message); }
}

// ---------- clicks ----------
const DO = {
  close, excel, print: () => window.print(), add: () => assetForm(), giveSel: () => giveForm([...SEL]), giveTo: k => giveForm([], k, F.pick),
  give: id => giveForm([+id]), edit: id => assetForm(A(id)), return: id => backForm(A(id)), damage: id => moveForm(A(id), 'damage', 'damage me dalein', 'damage inventory me gaya'), repair: id => moveForm(A(id), 'repair', 'theek ho gaya', 'inventory me wapas aa gaya'),
  one: id => pop(A(id).asset_no + ' ki history', table(HCOL.filter(c => c[0] !== 'Asset ID'), D.moves.filter(m => m.asset_id === +id))),
  del: id => { const a = A(id); pop(a.asset_no + ' hatayein', `<p>Yeh asset list se hat jayega. Uski history rahegi aur yeh number dobara kisi ko nahi milega.</p>${inp('r', 'Hatane ka kaaran *', '', 'required')}`, async () => { await db.rpc('asset_delete', { p_id: a.id, p_why: val('r') }); SEL.delete(a.id); return a.asset_no + ' hat gaya'; }, 'Haan, hatayein'); },
  mailAdd: () => mailForm(), mailEdit: id => mailForm(M(id)),
  mailDel: id => pop('Mail ID hatayein', `<p><b>${esc(M(id).email)}</b> aur uska password is list se hamesha ke liye hat jayega.</p>`, async () => { await db.rpc('asset_mail_delete', { p_id: +id }); return 'Hat gaya'; }, 'Haan, hatayein'),
  async show(id) {
    try { const p = await db.rpc('asset_mail_show', { p_id: +id }); pop(M(id).email, `<p style="font-size:22px;font-weight:700;word-break:break-all">${esc(p)}</p><p class="muted">20 second me apne aap band ho jayega. Dekhna history me likha gaya hai.</p>`); const o = $('pop').firstChild; setTimeout(() => { if ($('pop').firstChild === o) close(); }, 20000); D.mlog = (await db.all('asset_mail_log')).reverse(); render(); }
    catch (x) { toast(plain(x.message)); }
  },
  typeAdd: () => typeForm(), typeEdit: c => typeForm(typeOf(c)), perAdd: () => perForm(), perEdit: c => perForm(person(c)),
  listAdd: id => { const v = val('new_' + id), L = D.lists[id]; if (!v) return; if (L.some(x => x.toLowerCase() === v.toLowerCase())) return toast('Yeh pehle se list me hai'); saveList(id, [...L, v]); },
  listDel: (id, v) => { if (id === 'departments' && (D.assets.some(a => a.dept === v) || D.people.some(p => p.dept === v))) return toast(v + ' me abhi asset ya employee hain. Pehle unhe badlein.'); if (confirm(v + ' ko list se hatayein?')) saveList(id, D.lists[id].filter(x => x !== v)); }
};
const A = id => D.assets.find(a => a.id === +id), M = id => D.mails.find(m => m.id === +id);
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; F = { q: '', type: '', place: '', pick: '' }; SEL.clear(); return render(); }
  const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](b.dataset.id, b.dataset.v);
});
document.addEventListener('change', e => {
  const d = e.target.dataset;
  if (d.f) { F[d.f] = e.target.value; render(); }
  if (d.sel) { e.target.checked ? SEL.add(+d.sel) : SEL.delete(+d.sel); $('giveSel').disabled = !SEL.size; $('giveSel').textContent = `Chune hue dein (${SEL.size})`; }
});
document.addEventListener('input', e => { if (e.target.id === 'q') { F.q = e.target.value; render(true); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

// ---------- start ----------
async function start() {
  if (!$('main')) return;                      // the doorkeeper has shown "no access"
  try {
    if (DEMO) {
      db = AssetDemo(); $('demoChip').hidden = false;
      const c = new URLSearchParams(location.search).get('can');   // ?demo=1&can=assets,edit shows the page as a person with those rights sees it
      if (c != null) Object.keys(CAN).forEach(k => CAN[k] = c.split(',').includes(k));
    }
    else {
      const s = await Portal.session(), keys = await Portal.access(s), adm = Portal.isAdmin(s), has = k => adm || keys.includes(k);
      CAN = { assets: has('assets'), mail: has('assets_mail'), edit: has('assets_edit'), down: has('assets_download'), set: has('assets_settings') };
      $('who').textContent = Portal.who(s).name; db = live(Portal.db);
      try { await db.rpc('asset_people_sync'); } catch (x) { console.warn(x); }
    }
    if (/mail/.test(location.hash) || /[?&]tab=mail\b/.test(location.search)) tab = 'mail';
    document.documentElement.classList.toggle('noprint', !CAN.down);
    await load(); render();
  } catch (x) { $('main').innerHTML = `<div class="card err">Data load nahi hua: ${esc(plain(x.message))}</div>`; }
}
if (DEMO) start();
else { const w = setInterval(() => { if (window.Portal && !document.documentElement.classList.contains('gate-wait')) { clearInterval(w); start(); } }, 60); }
