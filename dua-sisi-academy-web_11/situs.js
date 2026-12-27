// Beranda Dua Sisi Academy: isi tetap diambil dari konten yang bisa diedit owner.
// Adegan 3D-nya ada di film.js.
(function () {
  const DEFAULT = window.DEFAULT_KONTEN, simpan = window.KONTEN_SITUS || {}, K = {};
  Object.keys(DEFAULT).forEach((k) => (K[k] = simpan[k] && typeof simpan[k] === 'object' ? { ...DEFAULT[k], ...simpan[k] } : DEFAULT[k]));

  // Kalimat penghubung cerita (belum ada di editor owner, ganti di sini)
  const CERITA = {
    makro: 'Setiap gaun dimulai dari seutas benang.',
    pola: ['Balik kainnya, kamu akan menemukan polanya.', 'Di sisi dalam, semuanya jujur: garis potong, kampuh, dan keputusan yang diambil satu per satu.'],
    pola2: ['Dua sisi, satu keterampilan.', 'Yang satu membuat orang menoleh. Yang satu lagi membuat bajunya pas dipakai.'],
  };

  // Kalimat di bawah tab Program (belum ada di editor owner, ganti di sini)
  const DESK = {
    menjahit: 'Kelas praktik di mesin jahit, dari pola dasar sampai finishing.',
    desain: 'Menggambar busana di kertas atau tablet, sebagian besar bisa online.',
    anak: 'Kelas kreatif untuk anak, didampingi langsung di studio.',
  };

  const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isi = (s) => (/^\s*\[.*\]\s*$/.test(s || '') ? '' : s || '');   // teks contoh "[...]" tidak ditampilkan
  const aman = (u) => (/^(https?:\/\/|\/|img\/|#)/i.test(u || '') ? u : '');
  const ASET = window.ASET || {};
  const BAWAAN = /^\/?img\/(gown-1|gown-2|gown-3|ilustrasi-anak|konsultasi|muslim-wear|pola-1|pola-2|workshop)\.jpg$/;
  const url = (u) => { const m = String(u || '').match(BAWAAN), p = m ? `img/${m[1]}-800.webp` : aman(u); return ASET[p] || p; };
  const foto = (u, ukuran) => { const m = String(u || '').match(BAWAAN); return (m && !window.ASET ? `srcset="img/${m[1]}-400.webp 400w, img/${m[1]}-800.webp 800w" sizes="${ukuran}" ` : '') + `src="${e(url(u))}"`; };
  const wa = (t) => { const no = String(K.kontak.wa || '').replace(/\D/g, '').replace(/^0/, '62'); return 'https://wa.me/' + no + (t ? '?text=' + encodeURIComponent(t) : ''); };
  const luar = 'target="_blank" rel="noopener"';
  const tombol = (href, teks, kls = '') => `<a class="btn ${kls}" href="${e(href)}" ${/^https?:/.test(href) ? luar : ''}>${e(teks)}</a>`;
  const $ = (i) => document.getElementById(i);

  if (K.merek.logo) document.querySelector('.l-gelap').src = aman(K.merek.logo);
  if (K.merek.logoPutih) document.querySelector('.l-putih').src = aman(K.merek.logoPutih);

  const semua = K.hero.slides && K.hero.slides.length ? K.hero.slides : DEFAULT.hero.slides;
  const awal = semua[0], karya = semua.length > 1 ? semua.slice(1) : semua;
  const langkah = K.caraBelajar.langkah || [], galeri = (K.galeri.item || []).filter((g) => g.foto);
  const program = K.program.item || [], kat = [...new Set(program.map((p) => p.kategori).filter(Boolean))];
  const namaKat = { menjahit: 'Menjahit', desain: 'Desain', anak: 'Anak' };
  const mitra = (K.brand.item || []).filter((b) => b.logo || isi(b.nama));
  const panah = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

  $('situs').innerHTML = `
  <section class="adegan" id="atas" data-nada="putih"><div class="layar">
    <div class="babak on"><h1>${e(awal.judul)}</h1><p>${e(awal.deskripsi)}</p>
      <div class="aksi">${tombol('#program', 'Lihat program', 'terang')}${tombol(wa('Halo Dua Sisi, saya mau konsultasi kelas.'), 'Chat WhatsApp', 'garis')}</div><img class="diam" ${foto(awal.fotoUtama, '420px')} alt="${e(awal.label)}"></div>
    <div class="babak tengah"><h2>${e(CERITA.makro)}</h2></div>
    <div class="putar" id="putar" aria-hidden="true"></div>
    <div class="gulir" id="gulir"><i></i>Gulir untuk mulai menjahit</div>
  </div></section>

  <section class="adegan" id="cara-belajar"><div class="layar">
    <div class="babak"><h2>${e(K.caraBelajar.judul)}</h2><p>${e(K.caraBelajar.sub)}</p></div>
    ${langkah.map((l, i) => `<div class="babak langkah"><span class="nomor">Langkah ${i + 1} dari ${langkah.length}</span><h3>${e(l.judul)}</h3><p>${e(l.teks)}</p>${l.foto ? `<img ${foto(l.foto, '168px')} alt="" loading="lazy">` : ''}</div>`).join('')}
  </div></section>

  <section class="adegan" id="karya" style="--n:${karya.length * 2 - 1}"><div class="dasar" id="dasar"></div><div class="layar">
    ${karya.map((s, i) => `<div class="babak"><h2>${e(s.judul)}</h2><p>${e(s.deskripsi)}</p><div class="aksi">${tombol(s.link === 'wa' ? wa('Halo Dua Sisi, saya mau tanya tentang ' + s.label) : aman(s.link) || '#program', s.tombol || 'Lihat program')}</div><img class="diam" ${foto(s.fotoUtama, '420px')} alt="${e(s.label)}" loading="lazy"></div>
    <div class="babak dlm"><h2>${e(CERITA[i % 2 ? 'pola2' : 'pola'][0])}</h2><p>${e(CERITA[i % 2 ? 'pola2' : 'pola'][1])}</p></div>`).join('')}
    <div class="tarik" id="tarik" aria-hidden="true"></div>
  </div></section>

  <section class="padat" id="program">
    <div class="lebar prog-atas">
      <div class="prog-judul"><h2>${e(K.program.judul)}</h2><p>${e(K.program.sub)}</p></div>
      <div class="mesin" id="mesin" aria-hidden="true"><span class="mesin-ket">Geser mesinnya untuk menjahit</span></div>
      ${kat.length ? `<div class="tab-wrap"><div class="tabs" role="tablist" aria-label="Kategori program">${kat.map((k, i) => `<button role="tab" id="tab-${i}" aria-selected="${!i}" aria-controls="panel" tabindex="${i ? -1 : 0}" data-f="${e(k)}"><span>${e(namaKat[k] || k)}</span><small>${program.filter((p) => p.kategori === k).length} kelas</small></button>`).join('')}</div>
      <p class="tab-desk" id="tabDesk"></p></div>` : ''}
    </div>
    <div class="rel" id="panel" ${kat.length ? 'role="tabpanel" aria-labelledby="tab-0"' : ''}><ul class="tag-rak" id="rak" tabindex="0" aria-label="Daftar program">${program.map((p) => `
      <li data-k="${e(p.kategori)}"><article class="tag">${p.foto ? `<img ${foto(p.foto, '320px')} alt="" loading="lazy">` : `<div class="kosong">${panah('M4 20c6-1 12-7 16-16M4 20l3-7M4 20l7-3')}</div>`}
        <span class="mode">${e(p.mode)}</span><h3>${e(p.nama)}</h3><p>${e(p.porsi)}</p>
        <div class="bwh"><span><b>${e(isi(p.harga) || 'Tanya harga')}</b>Bisa angsuran</span>${tombol(wa('Halo Dua Sisi, saya mau daftar kelas ' + p.nama + '.'), 'Daftar')}</div></article></li>`).join('')}</ul></div>
    <div class="lebar geser"><button id="kiri" aria-label="Program sebelumnya">${panah('M15 18l-6-6 6-6')}</button><button id="kanan" aria-label="Program berikutnya">${panah('M9 18l6-6-6-6')}</button>${tombol(wa('Halo Dua Sisi, boleh minta daftar lengkap program?'), 'Minta daftar lengkap', 'garis')}</div>
  </section>

  <section class="adegan" id="galeri" data-nada="putih" style="--n:${galeri.length}"><div class="layar"><div class="lorong" id="lorong">
    <div class="judul"><h2>${e(K.galeri.judul)}</h2><p>${e(K.galeri.catatan)}</p></div>
    ${galeri.map((g) => `<figure><img ${foto(g.foto, '(max-width:820px) 60vw, 380px')} alt="${e(g.judul + ', ' + g.ket)}" loading="lazy"><figcaption><b>${e(g.judul)}</b>${e(g.ket)}</figcaption></figure>`).join('')}
  </div></div></section>

  <section class="padat lebar" id="kegiatan">
    <div class="keg">${K.kegiatan.foto ? `<img ${foto(K.kegiatan.foto, '(max-width:820px) 90vw, 560px')} alt="${e(K.kegiatan.judul)}" loading="lazy">` : ''}
      <div><h2>${e(K.kegiatan.judul)}</h2><p>${e(K.kegiatan.teks)}</p><ul>${(K.kegiatan.poin || []).filter(Boolean).map((p) => `<li>${e(p)}</li>`).join('')}</ul></div></div>
    ${mitra.length ? `<div class="mitra"><p class="kecil">${e(K.brand.judul)}</p><ul>${mitra.map((b) => `<li>${b.logo ? `<img src="${e(aman(b.logo))}" alt="${e(isi(b.nama))}" loading="lazy">` : e(b.nama)}</li>`).join('')}</ul></div>` : ''}
  </section>

  <section class="adegan" id="kontak" data-nada="putih"><div class="layar"><div class="babak"><h2>${e(K.cta.judul)}</h2><p>${e(K.cta.teks)}</p>
    <div class="aksi">${tombol(wa('Halo Dua Sisi, saya mau konsultasi kelas.'), 'Chat WhatsApp', 'terang')}${K.kontak.instagram ? tombol(`https://www.instagram.com/${K.kontak.instagram}/`, 'Instagram', 'garis') : ''}</div></div></div></section>`;

  const t = K.kontak, sos = (n, l, x) => (x ? `<li><a href="${e(l + x)}" ${luar}>${n} @${e(x)}</a></li>` : '');
  $('kaki').innerHTML = `<div class="kol"><div><h3>${e(K.merek.nama)}</h3><p>${e(K.footer.teks)}</p></div>
    <div><h3>Jam studio</h3><ul><li>${e(isi(t.jam))}</li><li>${e(isi(t.alamat))}</li></ul></div>
    <div><h3>Ikuti kami</h3><ul>${sos('Instagram', 'https://www.instagram.com/', t.instagram)}${sos('TikTok', 'https://www.tiktok.com/@', t.tiktok)}${sos('Facebook', 'https://www.facebook.com/', t.facebook)}</ul></div></div>
    <div class="akhir"><span>© ${new Date().getFullYear()} ${e(K.merek.nama)}</span><span>${e(K.footer.kredit)}</span></div>`;

  // ---------- Menu HP ----------
  const nav = $('nav'), menu = $('menu'), buka = (b) => { nav.classList.toggle('buka', b); menu.setAttribute('aria-expanded', b); menu.setAttribute('aria-label', b ? 'Tutup menu' : 'Buka menu'); };
  menu.onclick = () => buka(!nav.classList.contains('buka'));
  nav.onclick = (ev) => ev.target.closest('a') && buka(false);

  // ---------- Rak program ----------
  const rak = $('rak'), li = [...rak.children], tab = [...document.querySelectorAll('[role=tab]')];
  const pilih = (i, fokus) => {
    tab.forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1; });
    if (fokus) tab[i].focus();
    const f = tab[i].dataset.f; li.forEach((l) => (l.hidden = l.dataset.k !== f));
    $('panel').setAttribute('aria-labelledby', tab[i].id); $('tabDesk').textContent = DESK[f] || '';
    rak.scrollTo({ left: 0 }); ayun = 9; dispatchEvent(new CustomEvent('ds:tab', { detail: i }));
  };
  tab.forEach((t, i) => { t.onclick = () => pilih(i); t.onkeydown = (ev) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (d) { ev.preventDefault(); pilih((i + d + tab.length) % tab.length, true); } }; });
  const geser = (d) => rak.scrollBy({ left: d * 350, behavior: 'smooth' });
  $('kiri').onclick = () => geser(-1); $('kanan').onclick = () => geser(1);
  let ayun = 0;
  if (tab.length) pilih(0);

  // ---------- Gerak berdasarkan scroll ----------
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bisa3D = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
  const kepala = $('kepala'), seksi = [...document.querySelectorAll('main > section')];
  const nada = () => { const s = seksi.find((x) => { const r = x.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; }); kepala.classList.toggle('putih', !s ? scrollY > 400 : s.id === 'karya' ? !!DSFilm.sisiDalam : s.dataset.nada === 'putih'); kepala.classList.toggle('logo-putih', s && s.id === 'karya' ? !!DSFilm.penuh : kepala.classList.contains('putih')); };
  // menu menyingkir saat scroll turun, muncul lagi saat scroll naik
  let yk = scrollY;
  addEventListener('scroll', () => { nada(); const d = scrollY - yk; if (Math.abs(d) > 6) { kepala.classList.toggle('sembunyi', d > 0 && scrollY > 120 && !nav.classList.contains('buka')); yk = scrollY; } }, { passive: true }); nada();
  kepala.addEventListener('focusin', () => kepala.classList.remove('sembunyi'));
  if (tenang || !bisa3D()) return;

  document.documentElement.classList.add('film');
  const batal = () => { document.documentElement.classList.remove('film'); };
  const s = document.createElement('script');
  s.src = window.THREE_URL || 'vendor/three-0.160.0.min.js';
  s.onload = () => { try { DSFilm.mulai({ karya: karya.map((x) => ({ foto: url(x.fotoUtama), pola: (String(x.fotoUtama).match(/^\/?img\/(gown-1|gown-3|muslim-wear)\.jpg$/) || [])[1] })).map((x) => ({ ...x, pola: x.pola && (ASET[`img/${x.pola}-pola.webp`] || `img/${x.pola}-pola.webp`) })), gagal: batal, tiapBingkai: nada }); } catch (err) { console.error(err); batal(); } };
  s.onerror = batal; document.head.append(s);

  // Lorong galeri (CSS 3D) dan ayunan label gantung
  const sg = $('galeri'), lorong = $('lorong'), dalam = [...lorong.children], sp = $('program');
  let g = 0, r = 0, vr = 0, xl = 0, yl = scrollY, lalu = 0;
  (function putar(t) {
    requestAnimationFrame(putar);
    const dt = Math.min(0.05, (t - lalu) / 1000 || 0.016); lalu = t;
    const b = sg.getBoundingClientRect(), vh = innerHeight, hp = innerWidth < 820;
    if (b.top < vh && b.bottom > 0) {
      const p = Math.max(0, Math.min(1, -b.top / (b.height - vh)));
      g += (p - g) * (1 - Math.exp(-dt * 7));
      const J = 760, maju = g * ((dalam.length - 1) * J + 1750);
      dalam.forEach((el, i) => {
        const z = maju - i * J - (i ? 1900 : 0), x = i ? (i % 2 ? -1 : 1) * innerWidth * (hp ? 0.09 : 0.23) : 0;
        const o = Math.min(1, Math.max(0, (z + 2900) / 1500)) * Math.min(1, Math.max(0, (640 - z) / 260));
        el.style.opacity = o; el.style.visibility = o < 0.01 ? 'hidden' : '';
        el.style.transform = `translate(${i ? '-50%' : '0'},-50%) translate3d(${x}px,0,${z}px) rotateY(${i ? (i % 2 ? 16 : -16) : 0}deg)`;
        el.style.zIndex = 100 - i;
      });
    }
    const q = sp.getBoundingClientRect();
    if (q.top < vh && q.bottom > 0) {
      const v = (rak.scrollLeft - xl) * 0.35 + (scrollY - yl) * 0.05 + ayun; ayun = 0;
      vr += (-r * 60 - vr * 3.2) * dt + Math.max(-6, Math.min(6, v)) * 3.2; r += vr * dt; r = Math.max(-14, Math.min(14, r));
      li.forEach((l, i) => l.style.setProperty('--r', (r * (0.75 + 0.25 * Math.cos(i * 1.7))).toFixed(2)));
    }
    xl = rak.scrollLeft; yl = scrollY;
  })(0);
})();
