'use strict';
/**
 * مكتب عباد الرحمن — موقع تقديم على وظيفة مناديب التوصيل
 * Node.js فقط، بدون أي مكتبات خارجية (node:sqlite مدمج).
 * التشغيل:  npm start   (أو node --experimental-sqlite server.js)
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const C = require('./content');
const V = require('./views');

const { office, areas, vehicles, availability, statuses } = C;
const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'abad-admin';
const SECRET = process.env.SESSION_SECRET || crypto.createHash('sha256').update('abad::' + ADMIN_TOKEN).digest('hex');
fs.mkdirSync(DATA_DIR, { recursive: true });

/* ---------------- db ---------------- */
const db = new DatabaseSync(path.join(DATA_DIR, 'leads.db'));
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  area TEXT NOT NULL,
  vehicle TEXT NOT NULL,
  availability TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  job_page TEXT,
  utm_source TEXT, utm_campaign TEXT, utm_content TEXT, utm_term TEXT, fbclid TEXT,
  referrer TEXT, landing TEXT, ip_hash TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS leads_phone ON leads(phone);
CREATE INDEX IF NOT EXISTS leads_created ON leads(created_at);
CREATE TABLE IF NOT EXISTS visits (
  day TEXT NOT NULL,
  path TEXT NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path)
);
`);

const now = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);

/* ---------------- helpers ---------------- */
const AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };
const toLatinDigits = (s) => String(s || '').replace(/[٠-٩۰-۹]/g, (d) => AR_DIGITS[d] || d);
const normPhone = (s) => toLatinDigits(s).replace(/[^\d+]/g, '').replace(/^\+?20/, '0').replace(/^0020/, '0');
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

function ref() {
  const d = new Date();
  const y = String(d.getFullYear()).slice(2);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AR-${y}${m}-${rand}`;
}
const ipHash = (ip) => crypto.createHash('sha256').update(SECRET + ip).digest('hex').slice(0, 16);

function cookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return '';
}
const signSession = (ts) => crypto.createHmac('sha256', SECRET).update(String(ts)).digest('hex').slice(0, 32);
function isAdmin(req) {
  const s = cookie(req, 'ar_admin');
  if (!s) return false;
  const [ts, sig] = s.split('.');
  if (!ts || !sig) return false;
  if (signSession(ts) !== sig) return false;
  return Date.now() - Number(ts) < 1000 * 60 * 60 * 12; // 12 ساعة
}

/* rate limit: 15 محاولة تقديم في الساعة لكل IP */
const hits = new Map();
function rateLimited(ip) {
  const nowMs = Date.now();
  const rec = hits.get(ip) || { n: 0, reset: nowMs + 3600_000 };
  if (nowMs > rec.reset) { rec.n = 0; rec.reset = nowMs + 3600_000; }
  rec.n++;
  hits.set(ip, rec);
  return rec.n > 15;
}

function send(res, code, body, headers = {}) {
  res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(body);
}
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function redirect(res, to, headers = {}) {
  res.writeHead(303, { Location: to, ...headers });
  res.end();
}
async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 64 * 1024) throw new Error('too large');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  const type = req.headers['content-type'] || '';
  if (type.includes('application/json')) {
    try { return JSON.parse(raw || '{}'); } catch { return {}; }
  }
  const out = {};
  for (const [k, v] of new URLSearchParams(raw)) out[k] = v;
  return out;
}

/* ---------------- validation ---------------- */
const MIME = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

function validateLead(input) {
  const name = clean(input.name, 60);
  const phone = normPhone(input.phone);
  const area = clean(input.area, 40);
  const vehicle = clean(input.vehicle, 20);
  const avail = clean(input.availability, 20) || 'full';
  const notes = clean(input.notes, 200);

  if (name.length < 3) return { error: 'اكتب الاسم بالكامل (٣ حروف على الأقل).' };
  if (!/^01[0125]\d{8}$/.test(phone)) return { error: 'رقم الموبايل مش مظبوط. اكتبه ١١ رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.' };
  if (!areas.some((a) => a.slug === area)) return { error: 'اختار المنطقة من القائمة.' };
  if (!vehicles.some((v) => v.value === vehicle)) return { error: 'اختار المركبة.' };
  if (!availability.some((a) => a.value === avail)) return { error: 'اختار مواعيد الشغل.' };
  return { data: { name, phone, area, vehicle, availability: avail, notes } };
}

function saveLead(data, meta) {
  const existing = db.prepare('SELECT * FROM leads WHERE phone = ? AND created_at > ? ORDER BY id DESC LIMIT 1')
    .get(data.phone, new Date(Date.now() - 86400_000).toISOString());
  if (existing) {
    db.prepare('UPDATE leads SET name=?, area=?, vehicle=?, availability=?, notes=?, updated_at=? WHERE id=?')
      .run(data.name, data.area, data.vehicle, data.availability, data.notes, now(), existing.id);
    return { ...existing, ...data, ref: existing.ref, id: existing.id, updated: true };
  }
  const r = ref();
  const res = db.prepare(`INSERT INTO leads (ref,name,phone,area,vehicle,availability,notes,status,job_page,utm_source,utm_campaign,utm_content,utm_term,fbclid,referrer,landing,ip_hash,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    r, data.name, data.phone, data.area, data.vehicle, data.availability, data.notes, 'new',
    meta.job || '', meta.utm_source || '', meta.utm_campaign || '', meta.utm_content || '', meta.utm_term || '',
    meta.fbclid || '', (meta.referrer || '').slice(0, 300), (meta.landing || '').slice(0, 200), meta.ip_hash || '', now(), now()
  );
  return { ...data, ref: r, id: Number(res.lastInsertRowid) };
}

/* ---------------- router ---------------- */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = decodeURIComponent(url.pathname);
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';
  const secure = (req.headers['x-forwarded-proto'] || '').includes('https');

  try {
    /* static */
    if (p.startsWith('/assets/')) {
      const file = path.join(PUBLIC, p.replace('/assets/', ''));
      if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return send(res, 404, 'not found');
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'public, max-age=86400' });
      return fs.createReadStream(file).pipe(res);
    }

    if (p === '/robots.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(process.env.DEMO_NOINDEX === '1' ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n');
    }
    if (p === '/health') return json(res, 200, { ok: true, leads: db.prepare('SELECT count(*) c FROM leads').get().c });

    /* landing + jobs */
    if (req.method === 'GET' && (p === '/' || p === '/index.html')) {
      db.prepare('INSERT INTO visits(day,path,hits) VALUES(?,?,1) ON CONFLICT(day,path) DO UPDATE SET hits=hits+1').run(today(), '/');
      return send(res, 200, V.home());
    }
    if (req.method === 'GET' && p === '/jobs') return send(res, 200, V.jobsList());
    const jobMatch = p.match(/^\/jobs\/([a-z0-9-]+)$/);
    if (req.method === 'GET' && jobMatch) {
      const area = areas.find((a) => a.slug === jobMatch[1]);
      if (!area) return send(res, 404, V.notFound());
      db.prepare('INSERT INTO visits(day,path,hits) VALUES(?,?,1) ON CONFLICT(day,path) DO UPDATE SET hits=hits+1').run(today(), '/jobs/' + area.slug);
      return send(res, 200, V.jobPage(area));
    }
    if (req.method === 'GET' && p === '/apply') return send(res, 200, V.applyPage(url.searchParams));

    /* submit (no-JS fallback) */
    if (req.method === 'POST' && p === '/apply') {
      const body = await readBody(req);
      if (body.website) return redirect(res, '/apply'); // honeypot
      if (rateLimited(ip)) return send(res, 429, V.errorPage('عدد المحاولات كتير. جرّب بعد شوية.'));
      const v = validateLead(body);
      if (v.error) return send(res, 400, V.errorPage(v.error));
      const lead = saveLead(v.data, { ...body, job: body.job, utm_source: url.searchParams.get('utm_source'), utm_campaign: url.searchParams.get('utm_campaign'), utm_content: url.searchParams.get('utm_content'), utm_term: url.searchParams.get('utm_term'), fbclid: url.searchParams.get('fbclid'), referrer: req.headers.referer || '', ip_hash: ipHash(ip) });
      return redirect(res, `/success/${lead.ref}`);
    }

    const okMatch = p.match(/^\/success\/(AR-\d{4}-[A-Z0-9]{6})$/);
    if (req.method === 'GET' && okMatch) {
      const lead = db.prepare('SELECT * FROM leads WHERE ref = ?').get(okMatch[1]);
      if (!lead) return send(res, 404, V.notFound());
      return send(res, 200, V.successPage(lead));
    }

    /* JSON API */
    if (p === '/api/leads' && req.method === 'POST') {
      const body = await readBody(req);
      if (body.website) return json(res, 200, { ok: true, ref: 'AR-0000-IGNORED' });
      if (rateLimited(ip)) return json(res, 429, { ok: false, error: 'عدد المحاولات كتير. جرّب بعد شوية.' });
      const v = validateLead(body);
      if (v.error) return json(res, 400, { ok: false, error: v.error });
      const lead = saveLead(v.data, { ...body, job: body.job, utm_source: body.utm_source, utm_campaign: body.utm_campaign, utm_content: body.utm_content, utm_term: body.utm_term, fbclid: body.fbclid, referrer: body.referrer, landing: body.landing, ip_hash: ipHash(ip) });
      return json(res, 200, { ok: true, ref: lead.ref, updated: !!lead.updated });
    }

    /* admin */
    if (p === '/admin/login' && req.method === 'POST') {
      const body = await readBody(req);
      if (clean(body.token, 200) === ADMIN_TOKEN) {
        const ts = Date.now();
        res.writeHead(303, {
          Location: '/admin',
          'Set-Cookie': `ar_admin=${ts}.${signSession(ts)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secure ? '; Secure' : ''}`,
        });
        return res.end();
      }
      return send(res, 401, V.loginPage('كلمة السر غلط.'));
    }
    if (p === '/admin/logout') {
      res.writeHead(303, { Location: '/admin', 'Set-Cookie': 'ar_admin=; Path=/; Max-Age=0' });
      return res.end();
    }
    if (p === '/admin' && req.method === 'GET') {
      if (!isAdmin(req)) return send(res, 200, V.loginPage(''));
      const q = clean(url.searchParams.get('q'), 40);
      const statusFilter = clean(url.searchParams.get('status'), 20);
      const filter = [statusFilter ? `status=${statusFilter}` : '', q ? `q=${encodeURIComponent(q)}` : ''].filter(Boolean).join('&');
      const params = [];
      let where = '1=1';
      if (statusFilter) { where += ' AND status = ?'; params.push(statusFilter); }
      if (q) { where += ' AND (name LIKE ? OR phone LIKE ? OR ref LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
      const leads = db.prepare(`SELECT * FROM leads WHERE ${where} ORDER BY id DESC LIMIT 300`).all(...params);
      const counts = {};
      for (const r of db.prepare('SELECT status, count(*) c FROM leads GROUP BY status').all()) counts[r.status] = r.c;
      const total = db.prepare('SELECT count(*) c FROM leads').get().c;
      const day = today();
      const weekAgo = new Date(Date.now() - 6 * 86400_000).toISOString().slice(0, 10);
      const todayCount = db.prepare('SELECT count(*) c FROM leads WHERE created_at LIKE ?').get(day + '%').c;
      const weekCount = db.prepare('SELECT count(*) c FROM leads WHERE created_at >= ?').get(weekAgo + 'T00:00:00.000Z').c;
      const byArea = db.prepare('SELECT area, count(*) c FROM leads GROUP BY area ORDER BY c DESC LIMIT 8').all();
      return send(res, 200, V.adminPage({ leads, counts, byArea, today: todayCount, week: weekCount, total, filter, q, statusFilter }));
    }
    if (p === '/admin/status' && req.method === 'POST') {
      if (!isAdmin(req)) return redirect(res, '/admin');
      const body = await readBody(req);
      const id = Number(body.id);
      const st = clean(body.status, 20);
      if (id && statuses.some((s) => s.value === st)) {
        db.prepare('UPDATE leads SET status=?, updated_at=? WHERE id=?').run(st, now(), id);
      }
      return redirect(res, '/admin' + (body.back ? '?' + body.back : ''));
    }
    if (p === '/admin/export.csv') {
      if (!isAdmin(req)) return redirect(res, '/admin');
      const rows = db.prepare('SELECT * FROM leads ORDER BY id DESC').all();
      const cols = ['ref', 'created_at', 'name', 'phone', 'area', 'vehicle', 'availability', 'status', 'notes', 'job_page', 'utm_source', 'utm_campaign', 'utm_content', 'fbclid'];
      const head = cols.join(',');
      const body = rows.map((r) => cols.map((c) => `"${String(r[c] ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="abad-leads-${today()}.csv"`,
        'Cache-Control': 'no-store',
      });
      return res.end('\uFEFF' + head + '\n' + body);
    }

    if (req.method === 'GET') return send(res, 404, V.notFound());
    return json(res, 405, { ok: false });
  } catch (err) {
    console.error('ERR', req.method, p, err && err.message);
    if (!res.headersSent) send(res, 500, V.errorPage('حصلت مشكلة مؤقتة. جرّب تاني.'));
  }
});

server.listen(PORT, () => {
  console.log(`[abad] http://localhost:${PORT}  (admin token: ${ADMIN_TOKEN === 'abad-admin' ? 'abad-admin — غيّره في الإنتاج' : 'set'})`);
});
