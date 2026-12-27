// Fungsi bersama untuk halaman murid, guru, dan owner
(function () {
  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const raw = (s) => ({ __raw: String(s) });
  const tampil = (v) => {
    if (v === null || v === undefined || v === false) return '';
    if (v.__raw !== undefined) return v.__raw;
    if (Array.isArray(v)) return v.map(tampil).join('');
    return esc(v);
  };
  // Template aman: semua nilai di-escape kecuali hasil h`` atau raw()
  const h = (str, ...vals) => raw(str.reduce((a, s, i) => a + s + (i < vals.length ? tampil(vals[i]) : ''), ''));

  async function api(path, opt = {}) {
    const o = { method: opt.method || 'GET', headers: {}, credentials: 'same-origin' };
    if (opt.body instanceof FormData) o.body = opt.body;
    else if (opt.body !== undefined) { o.headers['content-type'] = 'application/json'; o.body = JSON.stringify(opt.body); }
    if (o.method !== 'GET') o.headers['x-ds'] = '1';
    let res;
    try { res = await fetch('/api' + path, o); } catch { throw new Error('Koneksi terputus. Cek internet lalu coba lagi.'); }
    let data = {};
    try { data = await res.json(); } catch {}
    if (res.status === 401 && path !== '/login') { location.href = '/masuk.html'; throw new Error('Silakan masuk dulu.'); }
    if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan.');
    return data;
  }

  // Tanggal: D1 menyimpan UTC "YYYY-MM-DD HH:MM:SS"; tampilkan dalam WIB
  const keDate = (s) => {
    if (!s) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return new Date(s + 'T00:00:00+07:00');
    return new Date(s.replace(' ', 'T') + 'Z');
  };
  const wib = (d) => new Date(d.getTime() + 7 * 3600e3);
  function tgl(s, denganHari) {
    const d = keDate(s); if (!d) return '–';
    const w = wib(d);
    return (denganHari ? HARI[w.getUTCDay()] + ', ' : '') + w.getUTCDate() + ' ' + BULAN[w.getUTCMonth()] + ' ' + w.getUTCFullYear();
  }
  function jam(s) {
    const d = keDate(s); if (!d) return '';
    const w = wib(d);
    return String(w.getUTCHours()).padStart(2, '0') + '.' + String(w.getUTCMinutes()).padStart(2, '0');
  }
  function relatif(s) {
    const d = keDate(s); if (!d) return 'belum pernah';
    const dtk = (Date.now() - d.getTime()) / 1000;
    if (dtk < 60) return 'baru saja';
    if (dtk < 3600) return Math.floor(dtk / 60) + ' menit lalu';
    if (dtk < 86400) return Math.floor(dtk / 3600) + ' jam lalu';
    if (dtk < 86400 * 30) return Math.floor(dtk / 86400) + ' hari lalu';
    return tgl(s);
  }
  const hariIni = () => wib(new Date()).toISOString().slice(0, 10);

  function toast(pesan, salah) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = pesan;
    t.className = 'tampil' + (salah ? ' salah' : '');
    clearTimeout(t._t);
    t._t = setTimeout(() => (t.className = ''), 3200);
  }

  const beranda = (role) => ({ murid: '/murid.html', guru: '/guru.html', owner: '/owner.html' }[role] || '/masuk.html');

  async function jaga(peran) {
    try {
      const me = await api('/me');
      if (!peran.includes(me.role)) { location.href = beranda(me.role); return null; }
      return me;
    } catch (e) {
      if (!/masuk/.test(e.message)) document.body.innerHTML = '<p class="memuat">' + esc(e.message) + '</p>';
      return null;
    }
  }

  async function keluar() {
    try { await api('/logout', { method: 'POST' }); } catch {}
    location.href = '/masuk.html';
  }

  // Angka statistik menghitung naik
  function hitungNaik(scope) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    scope.querySelectorAll('.stat .nilai').forEach((n) => {
      const node = [...n.childNodes].find((x) => x.nodeType === 3 && /\d/.test(x.textContent));
      if (!node) return;
      const m = node.textContent.match(/^(\D*)(\d+(?:[.,]\d+)?)(.*)$/);
      if (!m) return;
      const akhir = parseFloat(m[2].replace(',', '.')), desimal = (m[2].split(/[.,]/)[1] || '').length;
      const t0 = performance.now(), lama = 900;
      const langkah = (t) => {
        const k = Math.min(1, (t - t0) / lama), e = 1 - Math.pow(1 - k, 3);
        node.textContent = m[1] + (akhir * e).toFixed(desimal) + m[3];
        if (k < 1) requestAnimationFrame(langkah);
      };
      requestAnimationFrame(langkah);
    });
  }

  // Router hash sederhana: #/sesi/12 -> ['sesi', '12']
  function router(peta, el) {
    async function jalan() {
      const bagian = location.hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
      const nama = bagian[0] || '';
      const fn = peta[nama] || peta[''];
      document.querySelectorAll('[data-nav]').forEach((a) => {
        const daftar = a.dataset.nav.split(' ');
        if (daftar.includes(nama) || (a.dataset.nav === '' && !peta[nama])) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
      el.innerHTML = '<p class="memuat">Memuat…</p>';
      window.scrollTo(0, 0);
      try {
        const hasil = await fn(...bagian.slice(1));
        if (hasil && hasil.__raw !== undefined) {
          el.classList.remove('masuk-halaman'); el.innerHTML = hasil.__raw; void el.offsetWidth; el.classList.add('masuk-halaman');
          hitungNaik(el);
          if (window.DSTema) window.DSTema.amati(el);
        }
      } catch (e) {
        el.innerHTML = '<div class="panel kosong"><strong>Gagal memuat</strong>' + esc(e.message) + '</div>';
      }
    }
    window.addEventListener('hashchange', jalan);
    jalan();
    return jalan;
  }
  const param = (k) => new URLSearchParams(location.hash.split('?')[1] || '').get(k);

  // Ubah link YouTube biasa menjadi link embed
  function youtubeEmbed(url) {
    if (!url) return null;
    const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
    return m ? 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0&modestbranding=1' : null;
  }

  // Halaman akun (dipakai semua peran)
  function halamanAkun(me) {
    setTimeout(() => {
      const f = document.getElementById('form-sandi');
      if (!f) return;
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(f));
        if (d.baru !== d.ulang) return toast('Kata sandi baru tidak sama.', true);
        try { await api('/password', { method: 'POST', body: d }); f.reset(); toast('Kata sandi berhasil diganti.'); }
        catch (err) { toast(err.message, true); }
      });
      document.getElementById('btn-keluar').addEventListener('click', keluar);
    });
    return h`
      <div class="judul-app"><div><h1>Akun</h1><p>${me.nama} · ${me.login}</p></div></div>
      <div class="panel">
        <h2>Ganti kata sandi</h2>
        <form class="form" id="form-sandi">
          <div class="field"><label for="lama">Kata sandi lama</label><input id="lama" name="lama" type="password" autocomplete="current-password" required></div>
          <div class="field"><label for="baru">Kata sandi baru</label><input id="baru" name="baru" type="password" minlength="8" autocomplete="new-password" required><span class="bantu">Minimal 8 karakter.</span></div>
          <div class="field"><label for="ulang">Ulangi kata sandi baru</label><input id="ulang" name="ulang" type="password" minlength="8" autocomplete="new-password" required></div>
          <button class="btn btn-gelap" type="submit">Simpan kata sandi</button>
        </form>
      </div>
      <div class="panel"><button class="btn btn-garis btn-penuh" id="btn-keluar">Keluar</button></div>`;
  }

  const RUBRIK = ['Kerapian hasil', 'Ketepatan ukuran / kesesuaian desain', 'Penyelesaian (finishing)'];
  const STATUS = {
    menunggu: { teks: 'Menunggu nilai', kelas: 'b-abu' },
    kompeten: { teks: 'Kompeten', kelas: 'b-hijau' },
    revisi: { teks: 'Perlu revisi', kelas: 'b-tatap' },
  };
  const badgeStatus = (st) => { const x = STATUS[st] || STATUS.menunggu; return h`<span class="badge ${x.kelas}">${x.teks}</span>`; };
  const nanti = (fn) => setTimeout(fn, 0);

  // Perkecil foto sebelum diunggah (hemat kuota penyimpanan)
  async function kecilkanFoto(file, maks = 1600) {
    try {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
      const bmp = await createImageBitmap(file);
      const skala = Math.min(1, maks / Math.max(bmp.width, bmp.height));
      if (skala === 1 && file.size < 1.5e6) return file;
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * skala); c.height = Math.round(bmp.height * skala);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
      return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
    } catch { return file; }
  }

  window.DS = { RUBRIK, STATUS, badgeStatus, nanti, kecilkanFoto, api, h, raw, esc, tgl, jam, relatif, hariIni, toast, jaga, keluar, router, param, youtubeEmbed, halamanAkun, BULAN, BULAN_PANJANG, HARI, keDate };
})();
