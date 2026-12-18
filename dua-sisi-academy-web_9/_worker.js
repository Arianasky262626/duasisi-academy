// Dua Sisi Academy — backend (Cloudflare Pages, mode _worker.js)
// Binding yang dibutuhkan di pengaturan Pages:
//   DB    -> D1 database "duasisi-academy"
//   FILES -> R2 bucket "duasisi-karya" (untuk foto tugas murid)

const COOKIE = 'ds_sesi';
const SESI_HARI = 30;
const MAX_FILE = 8 * 1024 * 1024; // 8 MB
const ITER = 100000;

// ---------- utilitas ----------
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
const gagal = (pesan, status = 400) => json({ error: pesan }, status);

class HttpError extends Error {
  constructor(status, pesan) { super(pesan); this.status = status; }
}
const tolak = (status, pesan) => { throw new HttpError(status, pesan); };

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const dariHex = (h) => new Uint8Array(h.match(/.{2}/g).map((x) => parseInt(x, 16)));
const acak = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));

async function hashSandi(sandi, saltHex) {
  const kunci = await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: dariHex(saltHex), iterations: ITER }, kunci, 256);
  return hex(bits);
}
function samaAman(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function sandiBaru() {
  const huruf = 'abcdefghjkmnpqrstuvwxyz23456789';
  const b = crypto.getRandomValues(new Uint8Array(8));
  return [...b].map((x) => huruf[x % huruf.length]).join('');
}
const hariIniWIB = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const tambahHari = (tgl, n) => {
  const d = new Date(tgl + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
};
const ambilCookie = (req, nama) => {
  const c = req.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + nama + '=([^;]+)'));
  return m ? m[1] : null;
};
const teks = (v, maks = 500) => (typeof v === 'string' ? v.trim().slice(0, maks) : '');
const angka = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.trunc(n) : null; };

async function bacaJson(req) {
  try { return await req.json(); } catch { return {}; }
}
async function catat(env, userId, tipe, ref = null) {
  try { await env.DB.prepare('INSERT INTO events (user_id, tipe, ref) VALUES (?, ?, ?)').bind(userId, tipe, ref).run(); } catch {}
}

async function pengguna(req, env) {
  const token = ambilCookie(req, COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  return env.DB.prepare(
    `SELECT u.id, u.nama, u.login, u.role FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > ? AND u.aktif = 1`
  ).bind(token, Date.now()).first();
}
const wajib = (u, ...peran) => {
  if (!u) tolak(401, 'Silakan masuk dulu.');
  if (peran.length && !peran.includes(u.role)) tolak(403, 'Halaman ini bukan untuk akun Anda.');
};

// Murid harus terdaftar di program sesi tersebut
async function cekAksesSesi(env, uid, sid) {
  const s = await env.DB.prepare(
    `SELECT s.*, p.nama AS program FROM sesi s JOIN programs p ON p.id = s.program_id
     JOIN enrollments e ON e.program_id = s.program_id AND e.user_id = ?
     WHERE s.id = ?`
  ).bind(uid, sid).first();
  if (!s) tolak(404, 'Sesi tidak ditemukan.');
  return s;
}

// ---------- penyimpanan file: R2 jika aktif, cadangan di D1 ----------
const MAX_D1 = 1900000;
async function simpanBerkas(env, key, file) {
  if (env.FILES) { await env.FILES.put(key, file.stream(), { httpMetadata: { contentType: file.type } }); return; }
  if (file.size > MAX_D1) tolak(400, 'Ukuran foto maksimal 1,9 MB. Coba foto ulang dengan resolusi lebih kecil.');
  await env.DB.prepare('INSERT OR REPLACE INTO berkas (kunci, tipe, data) VALUES (?, ?, ?)').bind(key, file.type, new Uint8Array(await file.arrayBuffer())).run();
}
async function ambilBerkas(env, key) {
  if (env.FILES) { const o = await env.FILES.get(key); if (o) return o.body; }
  const row = await env.DB.prepare('SELECT data FROM berkas WHERE kunci = ?').bind(key).first();
  return row ? new Uint8Array(row.data) : null;
}

// ---------- router ----------
const rute = [];
const r = (method, pola, fn) => {
  const keys = [];
  const re = new RegExp('^' + pola.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '(\\d+)'; }) + '$');
  rute.push({ method, re, keys, fn });
};

// ===== Auth =====
r('POST', '/api/login', async ({ req, env }) => {
  const b = await bacaJson(req);
  const login = teks(b.login, 80).toLowerCase();
  const sandi = typeof b.password === 'string' ? b.password : '';
  if (!login || !sandi) tolak(400, 'Isi nomor HP/username dan kata sandi.');
  const u = await env.DB.prepare('SELECT * FROM users WHERE lower(login) = ? AND aktif = 1').bind(login).first();
  const hash = u ? await hashSandi(sandi, u.pass_salt) : await hashSandi(sandi, '00'.repeat(16));
  if (!u || !samaAman(hash, u.pass_hash)) tolak(401, 'Nomor HP/username atau kata sandi salah.');
  const token = acak(32);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').bind(token, u.id, Date.now() + SESI_HARI * 864e5),
    env.DB.prepare("UPDATE users SET last_login = datetime('now') WHERE id = ?").bind(u.id),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()),
  ]);
  await catat(env, u.id, 'login');
  return json({ ok: true, role: u.role, nama: u.nama }, 200, {
    'set-cookie': `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESI_HARI * 86400}`,
  });
});

r('POST', '/api/logout', async ({ req, env }) => {
  const token = ambilCookie(req, COOKIE);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
  return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
});

r('GET', '/api/me', async ({ u }) => { wajib(u); return json(u); });

r('POST', '/api/password', async ({ req, env, u }) => {
  wajib(u);
  const b = await bacaJson(req);
  const baru = typeof b.baru === 'string' ? b.baru : '';
  if (baru.length < 8) tolak(400, 'Kata sandi baru minimal 8 karakter.');
  const row = await env.DB.prepare('SELECT pass_salt, pass_hash FROM users WHERE id = ?').bind(u.id).first();
  if (!samaAman(await hashSandi(String(b.lama || ''), row.pass_salt), row.pass_hash)) tolak(400, 'Kata sandi lama salah.');
  const salt = acak(16);
  await env.DB.prepare('UPDATE users SET pass_salt = ?, pass_hash = ? WHERE id = ?').bind(salt, await hashSandi(baru, salt), u.id).run();
  return json({ ok: true });
});

// ===== Murid =====
r('GET', '/api/murid/beranda', async ({ env, u }) => {
  wajib(u, 'murid');
  const { results: kelas } = await env.DB.prepare(
    `SELECT p.id, p.nama, p.mode, p.kategori, g.nama AS guru,
       (SELECT COUNT(*) FROM sesi s WHERE s.program_id = p.id) AS total,
       (SELECT COUNT(*) FROM progres pr JOIN sesi s ON s.id = pr.sesi_id WHERE s.program_id = p.id AND pr.user_id = e.user_id) AS selesai,
       (SELECT s.id FROM sesi s WHERE s.program_id = p.id AND s.id NOT IN (SELECT sesi_id FROM progres WHERE user_id = e.user_id) ORDER BY s.urutan LIMIT 1) AS lanjut_id,
       (SELECT s.judul FROM sesi s WHERE s.program_id = p.id AND s.id NOT IN (SELECT sesi_id FROM progres WHERE user_id = e.user_id) ORDER BY s.urutan LIMIT 1) AS lanjut_judul,
       (SELECT s.urutan FROM sesi s WHERE s.program_id = p.id AND s.id NOT IN (SELECT sesi_id FROM progres WHERE user_id = e.user_id) ORDER BY s.urutan LIMIT 1) AS lanjut_urutan
     FROM enrollments e JOIN programs p ON p.id = e.program_id LEFT JOIN users g ON g.id = e.guru_id
     WHERE e.user_id = ? AND e.status = 'aktif' ORDER BY e.id`
  ).bind(u.id).all();
  const booking = await env.DB.prepare(
    `SELECT b.id, s.tanggal, s.jam, s.lab FROM bookings b JOIN slots s ON s.id = b.slot_id
     WHERE b.user_id = ? AND s.tanggal >= ? ORDER BY s.tanggal, s.jam LIMIT 1`
  ).bind(u.id, hariIniWIB()).first();
  const feedback = await env.DB.prepare(
    `SELECT sb.id, sb.status, s.judul FROM submissions sb JOIN sesi s ON s.id = sb.sesi_id
     WHERE sb.user_id = ? AND sb.status != 'menunggu' ORDER BY sb.dinilai_at DESC LIMIT 1`
  ).bind(u.id).first();
  return json({ nama: u.nama, kelas, booking, feedback });
});

r('GET', '/api/murid/program/:pid', async ({ env, u, p }) => {
  wajib(u, 'murid');
  const prog = await env.DB.prepare(
    `SELECT p.* FROM programs p JOIN enrollments e ON e.program_id = p.id WHERE p.id = ? AND e.user_id = ?`
  ).bind(p.pid, u.id).first();
  if (!prog) tolak(404, 'Kelas tidak ditemukan.');
  const { results: sesi } = await env.DB.prepare(
    `SELECT s.id, s.urutan, s.judul, s.tugas IS NOT NULL AS ada_tugas,
       EXISTS (SELECT 1 FROM progres WHERE user_id = ? AND sesi_id = s.id) AS selesai,
       (SELECT status FROM submissions WHERE user_id = ? AND sesi_id = s.id ORDER BY id DESC LIMIT 1) AS status_tugas
     FROM sesi s WHERE s.program_id = ? ORDER BY s.urutan`
  ).bind(u.id, u.id, p.pid).all();
  return json({ program: prog, sesi });
});

r('GET', '/api/murid/sesi/:sid', async ({ env, u, p }) => {
  wajib(u, 'murid');
  const s = await cekAksesSesi(env, u.id, p.sid);
  const selesai = await env.DB.prepare('SELECT selesai_at FROM progres WHERE user_id = ? AND sesi_id = ?').bind(u.id, s.id).first();
  const { results: kiriman } = await env.DB.prepare(
    `SELECT id, status, catatan, skor1, skor2, skor3, feedback, dikirim_at, dinilai_at FROM submissions
     WHERE user_id = ? AND sesi_id = ? ORDER BY id DESC`
  ).bind(u.id, s.id).all();
  const total = await env.DB.prepare('SELECT COUNT(*) AS n FROM sesi WHERE program_id = ?').bind(s.program_id).first();
  const sebelum = await env.DB.prepare('SELECT id FROM sesi WHERE program_id = ? AND urutan < ? ORDER BY urutan DESC LIMIT 1').bind(s.program_id, s.urutan).first();
  const sesudah = await env.DB.prepare('SELECT id FROM sesi WHERE program_id = ? AND urutan > ? ORDER BY urutan LIMIT 1').bind(s.program_id, s.urutan).first();
  await catat(env, u.id, 'buka_sesi', s.id);
  return json({ sesi: s, total: total.n, selesai: !!selesai, kiriman, sebelum: sebelum?.id || null, sesudah: sesudah?.id || null });
});

r('POST', '/api/murid/sesi/:sid/selesai', async ({ env, u, p }) => {
  wajib(u, 'murid');
  const s = await cekAksesSesi(env, u.id, p.sid);
  const res = await env.DB.prepare('INSERT OR IGNORE INTO progres (user_id, sesi_id) VALUES (?, ?)').bind(u.id, s.id).run();
  if (res.meta.changes) await catat(env, u.id, 'selesai_sesi', s.id);
  return json({ ok: true });
});

r('POST', '/api/murid/sesi/:sid/upload', async ({ req, env, u, p }) => {
  wajib(u, 'murid');
  const s = await cekAksesSesi(env, u.id, p.sid);
  if (!s.tugas) tolak(400, 'Sesi ini tidak punya tugas upload.');
  const form = await req.formData();
  const file = form.get('foto');
  if (!file || typeof file === 'string') tolak(400, 'Pilih foto karya dulu.');
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) tolak(400, 'Format foto harus JPG, PNG, atau WEBP.');
  if (file.size > MAX_FILE) tolak(400, 'Ukuran foto maksimal 8 MB.');
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif' }[file.type];
  const key = `tugas/${u.id}/${s.id}/${Date.now()}-${acak(4)}.${ext}`;
  await simpanBerkas(env, key, file);
  const res = await env.DB.prepare(
    'INSERT INTO submissions (user_id, sesi_id, file_key, file_type, catatan) VALUES (?, ?, ?, ?, ?)'
  ).bind(u.id, s.id, key, file.type, teks(form.get('catatan'), 500) || null).run();
  await env.DB.prepare('INSERT OR IGNORE INTO progres (user_id, sesi_id) VALUES (?, ?)').bind(u.id, s.id).run();
  await catat(env, u.id, 'upload', res.meta.last_row_id);
  return json({ ok: true, id: res.meta.last_row_id });
});

r('GET', '/api/murid/tugas', async ({ env, u }) => {
  wajib(u, 'murid');
  const { results } = await env.DB.prepare(
    `SELECT sb.id, sb.status, sb.skor1, sb.skor2, sb.skor3, sb.feedback, sb.dikirim_at, sb.dinilai_at,
       s.id AS sesi_id, s.urutan, s.judul, p.nama AS program, g.nama AS guru
     FROM submissions sb JOIN sesi s ON s.id = sb.sesi_id JOIN programs p ON p.id = s.program_id
     LEFT JOIN users g ON g.id = sb.guru_id
     WHERE sb.user_id = ? ORDER BY sb.id DESC`
  ).bind(u.id).all();
  return json(results);
});

r('GET', '/api/murid/slots', async ({ env, u }) => {
  wajib(u, 'murid');
  const dari = tambahHari(hariIniWIB(), 1), sampai = tambahHari(hariIniWIB(), 28);
  const { results } = await env.DB.prepare(
    `SELECT s.id, s.tanggal, s.jam, s.lab, s.kapasitas, g.nama AS guru,
       (SELECT COUNT(*) FROM bookings b WHERE b.slot_id = s.id) AS terisi,
       (SELECT b.id FROM bookings b WHERE b.slot_id = s.id AND b.user_id = ?) AS booking_saya
     FROM slots s LEFT JOIN users g ON g.id = s.guru_id
     WHERE s.tanggal BETWEEN ? AND ? ORDER BY s.tanggal, s.jam`
  ).bind(u.id, dari, sampai).all();
  return json(results);
});

r('POST', '/api/murid/booking', async ({ req, env, u }) => {
  wajib(u, 'murid');
  const b = await bacaJson(req);
  const slot = await env.DB.prepare(
    'SELECT s.*, (SELECT COUNT(*) FROM bookings WHERE slot_id = s.id) AS terisi FROM slots s WHERE s.id = ?'
  ).bind(angka(b.slot_id)).first();
  if (!slot) tolak(404, 'Jadwal tidak ditemukan.');
  if (slot.tanggal <= hariIniWIB()) tolak(400, 'Booking paling lambat H-1.');
  if (slot.terisi >= slot.kapasitas) tolak(409, 'Jadwal ini sudah penuh. Pilih jam lain.');
  const res = await env.DB.prepare('INSERT OR IGNORE INTO bookings (slot_id, user_id) VALUES (?, ?)').bind(slot.id, u.id).run();
  if (!res.meta.changes) tolak(409, 'Kamu sudah booking jadwal ini.');
  await catat(env, u.id, 'booking', slot.id);
  return json({ ok: true });
});

r('DELETE', '/api/murid/booking/:id', async ({ env, u, p }) => {
  wajib(u, 'murid');
  const b = await env.DB.prepare(
    'SELECT b.id, s.tanggal FROM bookings b JOIN slots s ON s.id = b.slot_id WHERE b.id = ? AND b.user_id = ?'
  ).bind(p.id, u.id).first();
  if (!b) tolak(404, 'Booking tidak ditemukan.');
  if (b.tanggal <= hariIniWIB()) tolak(400, 'Booking hari ini tidak bisa dibatalkan lewat web. Hubungi admin.');
  await env.DB.prepare('DELETE FROM bookings WHERE id = ?').bind(b.id).run();
  return json({ ok: true });
});

// ===== File foto tugas =====
r('GET', '/api/file/:id', async ({ env, u, p }) => {
  wajib(u);
  const sb = await env.DB.prepare('SELECT user_id, file_key, file_type FROM submissions WHERE id = ?').bind(p.id).first();
  if (!sb) tolak(404, 'Foto tidak ditemukan.');
  if (u.role === 'murid' && sb.user_id !== u.id) tolak(403, 'Tidak boleh melihat foto ini.');
  const isi = await ambilBerkas(env, sb.file_key);
  if (!isi) tolak(404, 'File foto hilang.');
  return new Response(isi, {
    headers: { 'content-type': sb.file_type || 'application/octet-stream', 'cache-control': 'private, max-age=3600' },
  });
});

// ===== Guru (owner juga boleh) =====
const filterGuru = (u, kolom) => (u.role === 'owner' ? { sql: '1=1', args: [] } : { sql: `${kolom} = ?`, args: [u.id] });

r('GET', '/api/guru/ringkasan', async ({ env, u }) => {
  wajib(u, 'guru', 'owner');
  const fg = filterGuru(u, 'e.guru_id');
  const { results: murid } = await env.DB.prepare(
    `SELECT e.id AS enroll_id, m.id, m.nama, m.login, p.nama AS program, p.id AS program_id,
       (SELECT COUNT(*) FROM sesi s WHERE s.program_id = p.id) AS total,
       (SELECT COUNT(*) FROM progres pr JOIN sesi s ON s.id = pr.sesi_id WHERE s.program_id = p.id AND pr.user_id = m.id) AS selesai,
       (SELECT MAX(at) FROM events ev WHERE ev.user_id = m.id) AS aktif_terakhir
     FROM enrollments e JOIN users m ON m.id = e.user_id JOIN programs p ON p.id = e.program_id
     WHERE e.status = 'aktif' AND m.aktif = 1 AND ${fg.sql} ORDER BY m.nama`
  ).bind(...fg.args).all();
  const fg2 = filterGuru(u, 'e.guru_id');
  const menunggu = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM submissions sb JOIN sesi s ON s.id = sb.sesi_id
     JOIN enrollments e ON e.user_id = sb.user_id AND e.program_id = s.program_id
     WHERE sb.status = 'menunggu' AND ${fg2.sql}`
  ).bind(...fg2.args).first();
  const fs = filterGuru(u, 'guru_id');
  const hariIni = hariIniWIB();
  const { results: slotHariIni } = await env.DB.prepare(
    `SELECT s.id, s.jam, s.lab, s.kapasitas, (SELECT COUNT(*) FROM bookings b WHERE b.slot_id = s.id) AS terisi
     FROM slots s WHERE s.tanggal = ? AND ${fs.sql} ORDER BY s.jam`
  ).bind(hariIni, ...fs.args).all();
  return json({ nama: u.nama, murid, menunggu: menunggu.n, slotHariIni });
});

r('GET', '/api/guru/tugas', async ({ url, env, u }) => {
  wajib(u, 'guru', 'owner');
  const status = url.searchParams.get('status') === 'dinilai' ? "sb.status != 'menunggu'" : "sb.status = 'menunggu'";
  const fg = filterGuru(u, 'e.guru_id');
  const { results } = await env.DB.prepare(
    `SELECT sb.id, sb.status, sb.dikirim_at, sb.dinilai_at, sb.catatan, m.nama AS murid, s.urutan, s.judul, p.nama AS program
     FROM submissions sb JOIN users m ON m.id = sb.user_id JOIN sesi s ON s.id = sb.sesi_id JOIN programs p ON p.id = s.program_id
     JOIN enrollments e ON e.user_id = sb.user_id AND e.program_id = s.program_id
     WHERE ${status} AND ${fg.sql} ORDER BY sb.id ${status.includes('!=') ? 'DESC' : 'ASC'} LIMIT 100`
  ).bind(...fg.args).all();
  return json(results);
});

r('GET', '/api/guru/tugas/:id', async ({ env, u, p }) => {
  wajib(u, 'guru', 'owner');
  const sb = await env.DB.prepare(
    `SELECT sb.*, m.nama AS murid, s.urutan, s.judul, s.tugas, p.nama AS program, e.guru_id
     FROM submissions sb JOIN users m ON m.id = sb.user_id JOIN sesi s ON s.id = sb.sesi_id JOIN programs p ON p.id = s.program_id
     JOIN enrollments e ON e.user_id = sb.user_id AND e.program_id = s.program_id WHERE sb.id = ?`
  ).bind(p.id).first();
  if (!sb || (u.role === 'guru' && sb.guru_id !== u.id)) tolak(404, 'Tugas tidak ditemukan.');
  delete sb.file_key;
  return json(sb);
});

r('POST', '/api/guru/tugas/:id/nilai', async ({ req, env, u, p }) => {
  wajib(u, 'guru', 'owner');
  const b = await bacaJson(req);
  const skor = [b.skor1, b.skor2, b.skor3].map(angka);
  if (skor.some((x) => x === null || x < 1 || x > 5)) tolak(400, 'Isi semua nilai rubrik 1–5.');
  if (!['kompeten', 'revisi'].includes(b.status)) tolak(400, 'Pilih Kompeten atau Perlu revisi.');
  const sb = await env.DB.prepare(
    `SELECT sb.id, e.guru_id FROM submissions sb JOIN sesi s ON s.id = sb.sesi_id
     JOIN enrollments e ON e.user_id = sb.user_id AND e.program_id = s.program_id WHERE sb.id = ?`
  ).bind(p.id).first();
  if (!sb || (u.role === 'guru' && sb.guru_id !== u.id)) tolak(404, 'Tugas tidak ditemukan.');
  await env.DB.prepare(
    `UPDATE submissions SET status = ?, skor1 = ?, skor2 = ?, skor3 = ?, feedback = ?, guru_id = ?, dinilai_at = datetime('now') WHERE id = ?`
  ).bind(b.status, ...skor, teks(b.feedback, 1000) || null, u.id, sb.id).run();
  await catat(env, u.id, 'nilai', sb.id);
  return json({ ok: true });
});

r('GET', '/api/guru/programs', async ({ env, u }) => {
  wajib(u, 'guru', 'owner');
  const { results } = await env.DB.prepare(
    `SELECT p.*, (SELECT COUNT(*) FROM sesi s WHERE s.program_id = p.id) AS jumlah_sesi,
       (SELECT COUNT(*) FROM enrollments e WHERE e.program_id = p.id AND e.status = 'aktif') AS jumlah_murid
     FROM programs p WHERE p.aktif = 1 ORDER BY p.id`
  ).all();
  return json(results);
});

r('GET', '/api/guru/program/:pid/sesi', async ({ env, u, p }) => {
  wajib(u, 'guru', 'owner');
  const { results } = await env.DB.prepare('SELECT * FROM sesi WHERE program_id = ? ORDER BY urutan').bind(p.pid).all();
  return json(results);
});

const urlAman = (v) => {
  const s = teks(v, 500);
  return /^https:\/\//i.test(s) ? s : null;
};
r('POST', '/api/guru/sesi', async ({ req, env, u }) => {
  wajib(u, 'guru', 'owner');
  const b = await bacaJson(req);
  const data = [teks(b.judul, 150), urlAman(b.video_url), urlAman(b.modul_url), teks(b.tugas, 500) || null];
  if (!data[0]) tolak(400, 'Judul sesi wajib diisi.');
  if (b.id) {
    await env.DB.prepare('UPDATE sesi SET judul = ?, video_url = ?, modul_url = ?, tugas = ? WHERE id = ?').bind(...data, angka(b.id)).run();
    return json({ ok: true, id: angka(b.id) });
  }
  const pid = angka(b.program_id);
  if (!(await env.DB.prepare('SELECT id FROM programs WHERE id = ?').bind(pid).first())) tolak(404, 'Program tidak ditemukan.');
  const max = await env.DB.prepare('SELECT COALESCE(MAX(urutan), 0) AS m FROM sesi WHERE program_id = ?').bind(pid).first();
  const res = await env.DB.prepare('INSERT INTO sesi (program_id, urutan, judul, video_url, modul_url, tugas) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(pid, max.m + 1, ...data).run();
  return json({ ok: true, id: res.meta.last_row_id });
});

r('DELETE', '/api/guru/sesi/:id', async ({ env, u, p }) => {
  wajib(u, 'guru', 'owner');
  const ada = await env.DB.prepare('SELECT COUNT(*) AS n FROM submissions WHERE sesi_id = ?').bind(p.id).first();
  if (ada.n) tolak(409, 'Sesi ini sudah punya tugas murid, jadi tidak bisa dihapus. Ubah isinya saja.');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM progres WHERE sesi_id = ?').bind(p.id),
    env.DB.prepare('DELETE FROM sesi WHERE id = ?').bind(p.id),
  ]);
  return json({ ok: true });
});

r('GET', '/api/guru/slots', async ({ env, u }) => {
  wajib(u, 'guru', 'owner');
  const { results } = await env.DB.prepare(
    `SELECT s.*, g.nama AS guru, (SELECT COUNT(*) FROM bookings b WHERE b.slot_id = s.id) AS terisi,
       (SELECT GROUP_CONCAT(m.nama, ', ') FROM bookings b JOIN users m ON m.id = b.user_id WHERE b.slot_id = s.id) AS murid
     FROM slots s LEFT JOIN users g ON g.id = s.guru_id WHERE s.tanggal >= ? ORDER BY s.tanggal, s.jam LIMIT 200`
  ).bind(hariIniWIB()).all();
  return json(results);
});

r('POST', '/api/guru/slots', async ({ req, env, u }) => {
  wajib(u, 'guru', 'owner');
  const b = await bacaJson(req);
  const tgl = teks(b.tanggal, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl) || tgl < hariIniWIB()) tolak(400, 'Tanggal tidak valid.');
  const jam = teks(b.jam, 30), lab = teks(b.lab, 50), kap = angka(b.kapasitas);
  if (!jam || !lab) tolak(400, 'Jam dan lab wajib diisi.');
  if (!kap || kap < 1 || kap > 20) tolak(400, 'Kapasitas 1–20 kursi.');
  const guruId = u.role === 'owner' && angka(b.guru_id) ? angka(b.guru_id) : u.id;
  await env.DB.prepare('INSERT INTO slots (tanggal, jam, lab, guru_id, kapasitas) VALUES (?, ?, ?, ?, ?)').bind(tgl, jam, lab, guruId, kap).run();
  return json({ ok: true });
});

r('DELETE', '/api/guru/slots/:id', async ({ env, u, p }) => {
  wajib(u, 'guru', 'owner');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM bookings WHERE slot_id = ?').bind(p.id),
    env.DB.prepare('DELETE FROM slots WHERE id = ?').bind(p.id),
  ]);
  return json({ ok: true });
});

// ===== Owner =====
r('GET', '/api/owner/metrik', async ({ env, u }) => {
  wajib(u, 'owner');
  const DB = env.DB;
  const hariIni = hariIniWIB();
  const q = (sql, ...a) => DB.prepare(sql).bind(...a);
  const [
    murid, guru, aktif7, aktif30, sesi30, kirim30, menunggu, dinilai30, rataJam, kompeten30,
    slot7, harian, perProgram, perGuru, tertinggal, terbaru,
  ] = await DB.batch([
    q("SELECT COUNT(*) AS n FROM users WHERE role = 'murid' AND aktif = 1"),
    q("SELECT COUNT(*) AS n FROM users WHERE role = 'guru' AND aktif = 1"),
    q("SELECT COUNT(DISTINCT e.user_id) AS n FROM events e JOIN users u ON u.id = e.user_id WHERE u.role = 'murid' AND e.at >= datetime('now','-7 days')"),
    q("SELECT COUNT(DISTINCT e.user_id) AS n FROM events e JOIN users u ON u.id = e.user_id WHERE u.role = 'murid' AND e.at >= datetime('now','-30 days')"),
    q("SELECT COUNT(*) AS n FROM progres WHERE selesai_at >= datetime('now','-30 days')"),
    q("SELECT COUNT(*) AS n FROM submissions WHERE dikirim_at >= datetime('now','-30 days')"),
    q("SELECT COUNT(*) AS n, MIN(dikirim_at) AS terlama FROM submissions WHERE status = 'menunggu'"),
    q("SELECT COUNT(*) AS n FROM submissions WHERE dinilai_at >= datetime('now','-30 days')"),
    q("SELECT AVG((julianday(dinilai_at) - julianday(dikirim_at)) * 24) AS jam FROM submissions WHERE dinilai_at >= datetime('now','-30 days')"),
    q("SELECT COUNT(*) AS n FROM submissions WHERE status = 'kompeten' AND dinilai_at >= datetime('now','-30 days')"),
    q('SELECT COALESCE(SUM(kapasitas),0) AS kapasitas, (SELECT COUNT(*) FROM bookings b JOIN slots s2 ON s2.id = b.slot_id WHERE s2.tanggal BETWEEN ? AND ?) AS terisi FROM slots WHERE tanggal BETWEEN ? AND ?',
      hariIni, tambahHari(hariIni, 6), hariIni, tambahHari(hariIni, 6)),
    q(`SELECT date(e.at, '+7 hours') AS tgl, COUNT(DISTINCT e.user_id) AS pengguna,
         SUM(e.tipe = 'selesai_sesi') AS sesi, SUM(e.tipe = 'upload') AS upload
       FROM events e JOIN users u ON u.id = e.user_id
       WHERE u.role = 'murid' AND e.at >= datetime('now','-14 days') GROUP BY tgl ORDER BY tgl`),
    q(`SELECT p.nama, COUNT(e.id) AS murid,
         ROUND(AVG(CASE WHEN t.total > 0 THEN 100.0 * t.selesai / t.total END), 0) AS progres
       FROM enrollments e JOIN programs p ON p.id = e.program_id
       JOIN (SELECT e2.id AS eid, (SELECT COUNT(*) FROM sesi s WHERE s.program_id = e2.program_id) AS total,
               (SELECT COUNT(*) FROM progres pr JOIN sesi s ON s.id = pr.sesi_id WHERE s.program_id = e2.program_id AND pr.user_id = e2.user_id) AS selesai
             FROM enrollments e2) t ON t.eid = e.id
       WHERE e.status = 'aktif' GROUP BY p.id ORDER BY murid DESC`),
    q(`SELECT g.nama,
         (SELECT COUNT(*) FROM enrollments e WHERE e.guru_id = g.id AND e.status = 'aktif') AS murid,
         (SELECT COUNT(*) FROM submissions sb WHERE sb.guru_id = g.id AND sb.dinilai_at >= datetime('now','-30 days')) AS dinilai,
         (SELECT COUNT(*) FROM submissions sb JOIN sesi s ON s.id = sb.sesi_id JOIN enrollments e ON e.user_id = sb.user_id AND e.program_id = s.program_id WHERE e.guru_id = g.id AND sb.status = 'menunggu') AS menunggu,
         (SELECT ROUND(AVG((julianday(sb.dinilai_at) - julianday(sb.dikirim_at)) * 24), 1) FROM submissions sb WHERE sb.guru_id = g.id AND sb.dinilai_at >= datetime('now','-30 days')) AS rata_jam
       FROM users g WHERE g.role IN ('guru','owner') AND g.aktif = 1 ORDER BY dinilai DESC`),
    q(`SELECT m.nama, p.nama AS program,
         (SELECT COUNT(*) FROM progres pr JOIN sesi s ON s.id = pr.sesi_id WHERE s.program_id = p.id AND pr.user_id = m.id) AS selesai,
         (SELECT COUNT(*) FROM sesi s WHERE s.program_id = p.id) AS total,
         (SELECT MAX(at) FROM events ev WHERE ev.user_id = m.id) AS aktif_terakhir
       FROM enrollments e JOIN users m ON m.id = e.user_id JOIN programs p ON p.id = e.program_id
       WHERE e.status = 'aktif' AND m.aktif = 1
         AND COALESCE((SELECT MAX(at) FROM events ev WHERE ev.user_id = m.id), e.mulai) < datetime('now','-7 days')
       ORDER BY aktif_terakhir LIMIT 30`),
    q(`SELECT e.tipe, e.at, u.nama, u.role FROM events e JOIN users u ON u.id = e.user_id
       WHERE e.tipe IN ('upload','nilai','booking','selesai_sesi') ORDER BY e.id DESC LIMIT 12`),
  ]);
  const v = (x) => x.results[0];
  const totalMurid = v(murid).n;
  const progRata = perProgram.results.length
    ? Math.round(perProgram.results.reduce((a, b) => a + (b.progres || 0) * b.murid, 0) / Math.max(1, perProgram.results.reduce((a, b) => a + b.murid, 0)))
    : 0;
  return json({
    ringkas: {
      murid: totalMurid, guru: v(guru).n,
      aktif7: v(aktif7).n, aktif30: v(aktif30).n,
      persenAktif30: totalMurid ? Math.round((100 * v(aktif30).n) / totalMurid) : 0,
      sesi30: v(sesi30).n, kirim30: v(kirim30).n,
      menunggu: v(menunggu).n, terlama: v(menunggu).terlama,
      dinilai30: v(dinilai30).n,
      rataJamNilai: v(rataJam).jam != null ? Math.round(v(rataJam).jam * 10) / 10 : null,
      persenKompeten: v(dinilai30).n ? Math.round((100 * v(kompeten30).n) / v(dinilai30).n) : null,
      slotKapasitas: v(slot7).kapasitas, slotTerisi: v(slot7).terisi,
      progresRata: progRata,
    },
    harian: harian.results, perProgram: perProgram.results, perGuru: perGuru.results,
    tertinggal: tertinggal.results, terbaru: terbaru.results,
  });
});

r('GET', '/api/owner/users', async ({ env, u }) => {
  wajib(u, 'owner');
  const { results } = await env.DB.prepare(
    `SELECT id, nama, login, role, aktif, created_at, last_login,
       (SELECT GROUP_CONCAT(p.nama, ', ') FROM enrollments e JOIN programs p ON p.id = e.program_id WHERE e.user_id = users.id AND e.status = 'aktif') AS kelas
     FROM users ORDER BY role, nama`
  ).all();
  return json(results);
});

r('POST', '/api/owner/users', async ({ req, env, u }) => {
  wajib(u, 'owner');
  const b = await bacaJson(req);
  const nama = teks(b.nama, 80), login = teks(b.login, 80).toLowerCase().replace(/\s+/g, '');
  if (!nama || !login) tolak(400, 'Nama dan nomor HP/username wajib diisi.');
  if (!['murid', 'guru', 'owner'].includes(b.role)) tolak(400, 'Peran tidak valid.');
  if (await env.DB.prepare('SELECT id FROM users WHERE lower(login) = ?').bind(login).first()) tolak(409, 'Nomor HP/username sudah dipakai.');
  const sandi = sandiBaru(), salt = acak(16);
  const res = await env.DB.prepare('INSERT INTO users (nama, login, role, pass_salt, pass_hash) VALUES (?, ?, ?, ?, ?)')
    .bind(nama, login, b.role, salt, await hashSandi(sandi, salt)).run();
  return json({ ok: true, id: res.meta.last_row_id, sandi });
});

r('POST', '/api/owner/users/:id', async ({ req, env, u, p }) => {
  wajib(u, 'owner');
  const b = await bacaJson(req);
  const target = await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(p.id).first();
  if (!target) tolak(404, 'Akun tidak ditemukan.');
  if (b.aksi === 'reset') {
    const sandi = sandiBaru(), salt = acak(16);
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET pass_salt = ?, pass_hash = ? WHERE id = ?').bind(salt, await hashSandi(sandi, salt), target.id),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(target.id),
    ]);
    return json({ ok: true, sandi });
  }
  if (b.aksi === 'aktif' || b.aksi === 'nonaktif') {
    if (target.id === u.id) tolak(400, 'Tidak bisa menonaktifkan akun sendiri.');
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET aktif = ? WHERE id = ?').bind(b.aksi === 'aktif' ? 1 : 0, target.id),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(target.id),
    ]);
    return json({ ok: true });
  }
  tolak(400, 'Aksi tidak dikenal.');
});

r('POST', '/api/owner/programs', async ({ req, env, u }) => {
  wajib(u, 'owner');
  const b = await bacaJson(req);
  const nama = teks(b.nama, 100);
  if (!nama) tolak(400, 'Nama program wajib diisi.');
  const kat = ['menjahit', 'desain', 'anak'].includes(b.kategori) ? b.kategori : 'menjahit';
  await env.DB.prepare('INSERT INTO programs (nama, kategori, mode) VALUES (?, ?, ?)').bind(nama, kat, teks(b.mode, 40) || 'Blended').run();
  return json({ ok: true });
});

r('GET', '/api/owner/enrollments', async ({ env, u }) => {
  wajib(u, 'owner');
  const { results } = await env.DB.prepare(
    `SELECT e.id, e.mulai, e.status, m.nama AS murid, p.nama AS program, g.nama AS guru
     FROM enrollments e JOIN users m ON m.id = e.user_id JOIN programs p ON p.id = e.program_id LEFT JOIN users g ON g.id = e.guru_id
     ORDER BY e.id DESC LIMIT 300`
  ).all();
  return json(results);
});

r('POST', '/api/owner/enroll', async ({ req, env, u }) => {
  wajib(u, 'owner');
  const b = await bacaJson(req);
  const m = await env.DB.prepare("SELECT id FROM users WHERE id = ? AND role = 'murid'").bind(angka(b.user_id)).first();
  const pr = await env.DB.prepare('SELECT id FROM programs WHERE id = ?').bind(angka(b.program_id)).first();
  const g = await env.DB.prepare("SELECT id FROM users WHERE id = ? AND role IN ('guru','owner')").bind(angka(b.guru_id)).first();
  if (!m || !pr || !g) tolak(400, 'Pilih murid, program, dan guru.');
  const res = await env.DB.prepare('INSERT OR IGNORE INTO enrollments (user_id, program_id, guru_id) VALUES (?, ?, ?)').bind(m.id, pr.id, g.id).run();
  if (!res.meta.changes) tolak(409, 'Murid ini sudah terdaftar di program tersebut.');
  return json({ ok: true });
});

r('POST', '/api/owner/enroll/:id', async ({ req, env, u, p }) => {
  wajib(u, 'owner');
  const b = await bacaJson(req);
  const status = b.status === 'selesai' ? 'selesai' : 'aktif';
  await env.DB.prepare('UPDATE enrollments SET status = ? WHERE id = ?').bind(status, p.id).run();
  return json({ ok: true });
});

// ===== Konten website (diedit owner) =====
async function bacaKonten(env) {
  try {
    const row = await env.DB.prepare("SELECT nilai FROM situs WHERE kunci = 'beranda'").first();
    return row ? JSON.parse(row.nilai) : null;
  } catch { return null; }
}

r('GET', '/api/konten', async ({ env }) => json((await bacaKonten(env)) || {}));

r('POST', '/api/owner/konten', async ({ req, env, u }) => {
  wajib(u, 'owner');
  const teksBody = await req.text();
  if (teksBody.length > 400000) tolak(400, 'Konten terlalu besar.');
  let data;
  try { data = JSON.parse(teksBody); } catch { tolak(400, 'Format konten tidak valid.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) tolak(400, 'Format konten tidak valid.');
  await env.DB.prepare(
    "INSERT INTO situs (kunci, nilai, updated_at, updated_by) VALUES ('beranda', ?, datetime('now'), ?) ON CONFLICT(kunci) DO UPDATE SET nilai = excluded.nilai, updated_at = excluded.updated_at, updated_by = excluded.updated_by"
  ).bind(JSON.stringify(data), u.id).run();
  return json({ ok: true });
});

r('POST', '/api/owner/aset', async ({ req, env, u }) => {
  wajib(u, 'owner');
  const form = await req.formData();
  const file = form.get('file');
  if (!file || typeof file === 'string') tolak(400, 'Pilih file gambar dulu.');
  if (!/^image\/(jpeg|png|webp|svg\+xml|gif)$/.test(file.type)) tolak(400, 'Format harus JPG, PNG, WEBP, SVG, atau GIF.');
  if (file.size > MAX_D1) tolak(400, 'Ukuran gambar maksimal 1,9 MB.');
  const res = await env.DB.prepare('INSERT INTO aset (tipe, data, ukuran) VALUES (?, ?, ?)')
    .bind(file.type, new Uint8Array(await file.arrayBuffer()), file.size).run();
  return json({ ok: true, url: '/api/aset/' + res.meta.last_row_id });
});

r('GET', '/api/aset/:id', async ({ env, p, url, ctx }) => {
  // Isi tiap id tidak pernah berubah, jadi aman disimpan di cache Cloudflare terdekat
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const kunci = new Request(url.origin + '/api/aset/' + p.id);
  const ada = cache && (await cache.match(kunci).catch(() => null));
  if (ada) return ada;
  const row = await env.DB.prepare('SELECT tipe, data FROM aset WHERE id = ?').bind(p.id).first();
  if (!row) return new Response('Tidak ditemukan', { status: 404 });
  const headers = { 'content-type': row.tipe, 'cache-control': 'public, max-age=31536000, immutable' };
  if (row.tipe === 'image/svg+xml') headers['content-security-policy'] = "default-src 'none'; style-src 'unsafe-inline'";
  const res = new Response(new Uint8Array(row.data), { headers });
  if (cache && ctx) ctx.waitUntil(cache.put(kunci, res.clone()).catch(() => {}));
  return res;
});

r('GET', '/api/logo', async ({ env, url }) => {
  const k = await bacaKonten(env);
  const gelap = url.searchParams.get('v') === 'putih';
  const src = (k && k.merek && (gelap ? k.merek.logoPutih || k.merek.logo : k.merek.logo)) || (gelap ? '/img/logo-putih.png' : '/img/logo.png');
  return new Response(null, { status: 302, headers: { location: src, 'cache-control': 'no-store' } });
});

// ===== Beranda =====
// Bagian atas halaman langsung dikirim, jadi browser bisa mulai mengambil CSS, font,
// dan skrip sambil menunggu database. Isi konten menyusul di akhir.
const FOTO_BAWAAN = /^\/?img\/(gown-1|gown-2|gown-3|ilustrasi-anak|konsultasi|muslim-wear|pola-1|pola-2|workshop)\.jpg$/;
function preloadFotoUtama(k) {
  const slides = k && k.hero && k.hero.slides;
  const u = slides && slides.length ? slides[0] && slides[0].fotoUtama : 'img/gown-1.jpg';
  if (typeof u !== 'string') return '';
  const m = u.match(FOTO_BAWAAN);
  // srcset & sizes harus sama persis dengan foto utama di situs.js
  if (m) return `<link rel="preload" as="image" fetchpriority="high" imagesrcset="/img/${m[1]}-400.webp 400w, /img/${m[1]}-800.webp 800w" imagesizes="(max-width: 900px) 75vw, 560px">`;
  return /^\/api\/aset\/\d+$/.test(u) ? `<link rel="preload" as="image" fetchpriority="high" href="${u}">` : '';
}
function kirimBeranda(html, janjiKonten, ctx) {
  const tanda = '<!--FOTO-UTAMA-->';
  const potong = html.indexOf(tanda);
  const awal = potong < 0 ? '' : html.slice(0, potong);
  const sisa = potong < 0 ? html : html.slice(potong);
  const enc = new TextEncoder();
  const { readable, writable } = new TransformStream();
  const tulis = (async () => {
    const w = writable.getWriter();
    try {
      if (awal) await w.write(enc.encode(awal));
      const k = await janjiKonten;
      await w.write(enc.encode(sisa
        .replace(tanda, () => preloadFotoUtama(k))
        .replace('/*KONTEN*/null', () => (k ? JSON.stringify(k).replace(/</g, '\\u003c') : 'null'))));
      await w.close();
    } catch (e) { await w.abort(e).catch(() => {}); }
  })();
  if (ctx) ctx.waitUntil(tulis);
  return new Response(readable, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
}

// ---------- entry ----------
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) {
      if ((url.pathname === '/' || url.pathname === '/index.html' || url.pathname === '/index') && env.DB) {
        const res = await env.ASSETS.fetch(req);
        if (!res.ok || req.method !== 'GET') return res;
        return kirimBeranda(await res.text(), bacaKonten(env), ctx);
      }
      return env.ASSETS.fetch(req);
    }
    try {
      if (!env.DB) return gagal('Database belum terhubung. Tambahkan binding D1 bernama DB.', 503);
      // Lindungi dari permintaan lintas situs untuk aksi yang mengubah data
      if (req.method !== 'GET' && req.headers.get('x-ds') !== '1') return gagal('Permintaan ditolak.', 403);
      for (const rt of rute) {
        if (rt.method !== req.method) continue;
        const m = url.pathname.match(rt.re);
        if (!m) continue;
        const p = {};
        rt.keys.forEach((k, i) => (p[k] = Number(m[i + 1])));
        const u = await pengguna(req, env);
        return await rt.fn({ req, env, url, p, u, ctx });
      }
      return gagal('Alamat tidak ditemukan.', 404);
    } catch (e) {
      if (e instanceof HttpError) return gagal(e.message, e.status);
      console.error(e);
      return gagal('Terjadi kesalahan di server. Coba lagi sebentar.', 500);
    }
  },
};
