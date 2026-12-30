/* Sample data for ?demo=1. Lives in the browser's memory only; it follows the same rules as the database functions. */
window.AssetDemo = function () {
  const now = () => new Date().toISOString(), day = () => now().slice(0, 10);
  const T = {
    asset_types: [['SIM', 'SIM card', 'Contact number', ['Airtel', 'Vi', 'Jio']], ['MOB', 'Mobile phone', 'Model name', []], ['PC', 'PC', 'Model name', []], ['AC', 'AC', 'Model name', []], ['CHR', 'Chair', 'Model name', []]]
      .map((x, i) => ({ code: x[0], name: x[1], model_label: x[2], companies: x[3], sort: i * 10, active: true, last_no: 0 })),
    asset_lists: [{ id: 'conditions', label: 'Condition', items: ['New', 'Good', 'Average', 'Damaged'] }, { id: 'departments', label: 'Department', items: ['Admin', 'Design', 'Production'] }],
    asset_people: [{ code: 'T01', name: 'Test Employee One', dept: 'Design', active: true }, { code: 'T02', name: 'Test Employee Two', dept: 'Production', active: true }],
    assets: [], asset_moves: [], asset_mails: [], asset_mail_log: []
  };
  const pass = {}; let id = 0;
  const place = a => a.status === 'stock' ? 'Inventory' : a.status === 'damaged' ? 'Damage inventory' : a.status === 'dept' ? a.dept : T.asset_people.find(p => p.code === a.person_code).name + ' (' + a.person_code + ')';
  const move = (a, action, from, to, remark, on, was) => T.asset_moves.push({ id: ++id, asset_id: a.id, asset_no: a.asset_no, action, from_text: from, to_text: to, condition: a.condition, remark: remark || '', on_date: on || day(), was: was || null, by_code: 'DEMO', by_name: 'Demo', at: now() });
  const mlog = (m, what) => T.asset_mail_log.push({ id: ++id, mail_id: m.id, email: m.email, what, by_code: 'DEMO', by_name: 'Demo', at: now() });
  const bad = m => { throw new Error(m); };
  const fn = {
    asset_people_sync: () => 0,
    asset_add({ p, p_qty }) {
      if (p_qty > 1 && p.serial_no) bad('Serial number ek hi asset ka hota hai: quantity 1 rakhein');
      const t = T.asset_types.find(x => x.code === p.type_code) || bad('Asset ka type chunein'), out = [];
      for (let i = 0; i < p_qty; i++) {
        const a = { id: ++id, asset_no: t.code + String(++t.last_no).padStart(3, '0'), type_code: t.code, company: p.company || '', model: p.model || '', serial_no: p.serial_no || '', condition: p.condition || '', remark: p.remark || '', status: 'stock', dept: '', person_code: null, given_on: null, created_at: now() };
        T.assets.push(a); move(a, 'add', '', 'Inventory', a.remark); out.push(a);
      }
      return out;
    },
    asset_move({ p_ids, p_action, p }) {
      const L = T.assets.filter(a => p_ids.includes(a.id));
      L.forEach(a => {
        if ((p_action === 'give' || p_action === 'damage') && a.status !== 'stock') bad(a.asset_no + ' abhi inventory me nahi hai');
        if (p_action === 'return' && !['dept', 'person'].includes(a.status)) bad(a.asset_no + ' kisi ko diya hua nahi hai');
        if (p_action === 'return' && p.on_date < a.given_on) bad(a.asset_no + ': wapsi ki tareekh dene ki tareekh se pehle ki hai');
      });
      return L.map(a => {
        const from = place(a);
        a.status = p_action === 'give' ? (p.person_code ? 'person' : 'dept') : p_action === 'damage' ? 'damaged' : p_action === 'return' ? p.to : 'stock';
        a.dept = p_action === 'give' ? p.dept || '' : ''; a.person_code = p_action === 'give' ? p.person_code || null : null;
        a.given_on = p_action === 'give' ? p.on_date : null; if (p.condition) a.condition = p.condition;
        move(a, p_action, from, place(a), p.remark, p.on_date); return a;
      });
    },
    asset_delete({ p_id, p_why }) { const a = T.assets.find(x => x.id === p_id); if (!p_why) bad('Hatane ka kaaran likhein'); if (['dept', 'person'].includes(a.status)) bad('Pehle wapas lein, phir hatayein'); move(a, 'delete', place(a), '', p_why, '', { ...a }); T.assets = T.assets.filter(x => x !== a); },
    asset_mail_save({ p, p_pass }) {
      let m = T.asset_mails.find(x => x.id === p.id); const fresh = !m;
      if (T.asset_mails.some(x => x !== m && x.email.toLowerCase() === p.email.toLowerCase())) bad('duplicate key asset_mails_email_idx');
      if (!m) T.asset_mails.push(m = { id: ++id, created_at: now() });
      Object.assign(m, p, { id: m.id }); if (p_pass) { pass[m.id] = p_pass; m.pass_at = now(); }
      mlog(m, fresh ? 'added' : p_pass ? 'password changed' : 'edited'); return m.id;
    },
    asset_mail_show({ p_id }) { const m = T.asset_mails.find(x => x.id === p_id); if (!pass[p_id]) bad('Password abhi bhara nahi hai'); mlog(m, 'password seen'); return pass[p_id]; },
    asset_mail_delete({ p_id }) { mlog(T.asset_mails.find(x => x.id === p_id), 'deleted'); T.asset_mails = T.asset_mails.filter(x => x.id !== p_id); }
  };
  const copy = x => x === undefined ? null : JSON.parse(JSON.stringify(x));
  return {
    all: async t => copy(T[t]), rpc: async (n, a) => copy(fn[n](a || {})),
    insert: async (t, row) => { if (T[t].some(x => x.code === row.code)) bad('duplicate key'); T[t].push({ last_no: 0, ...row }); },
    update: async (t, k, v, patch) => { const r = T[t].find(x => x[k] === v), was = { ...r }; Object.assign(r, patch); if (t === 'assets') move(r, 'edit', place(r), place(r), r.remark, '', was); }
  };
};
