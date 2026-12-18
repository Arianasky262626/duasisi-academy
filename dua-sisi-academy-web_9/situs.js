// Halaman utama Dua Sisi Academy: semua isi diambil dari konten yang bisa diedit owner
(function () {
  const DEFAULT = window.DEFAULT_KONTEN;

  const simpan = window.KONTEN_SITUS || {};
  const K = {};
  Object.keys(DEFAULT).forEach((k) => (K[k] = simpan[k] && typeof simpan[k] === 'object' ? { ...DEFAULT[k], ...simpan[k] } : DEFAULT[k]));

  const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const urlAman = (u) => (/^(https?:\/\/|\/|img\/|#)/i.test(u || '') ? u : '');
  const wa = (pesan) => {
    const no = String(K.kontak.wa || '').replace(/\D/g, '').replace(/^0/, '62');
    return 'https://wa.me/' + no + (pesan ? '?text=' + encodeURIComponent(pesan) : '');
  };
  // Foto bawaan punya versi WebP kecil (400 & 800 px); foto unggahan owner dipakai apa adanya
  const FOTO_BAWAAN = /^\/?img\/(gown-1|gown-2|gown-3|ilustrasi-anak|konsultasi|muslim-wear|pola-1|pola-2|workshop)\.jpg$/;
  const foto = (u, ukuran) => {
    const m = String(u || '').match(FOTO_BAWAAN);
    const set = m ? ` srcset="/img/${m[1]}-400.webp 400w, /img/${m[1]}-800.webp 800w" sizes="${ukuran}"` : '';
    return `${set} src="${e(urlAman(u))}"`;
  };
  const tautan = (l, pesan) => (l === 'wa' ? wa(pesan) : urlAman(l) || '#program');
  const ext = (l) => (/^https?:/i.test(l) ? ' target="_blank" rel="noopener"' : '');
  const panah = `<button class="cf-tombol cf-prev" aria-label="Sebelumnya"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"/></svg></button>
    <button class="cf-tombol cf-next" aria-label="Berikutnya"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`;
  const cek = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  const kelasMode = (m) => (/online penuh|online \//i.test(m) ? 'b-online' : /tatap/i.test(m) ? 'b-tatap' : 'b-blended');

  // ---------- Logo ----------
  document.querySelectorAll('[data-logo]').forEach((img) => {
    if (K.merek.logo) img.src = urlAman(K.merek.logo);
    if (K.merek.logoPutih) { img.dataset.gelap = urlAman(K.merek.logoPutih); img.dataset.terang = img.src; img.classList.add('ada-versi-gelap'); }
    img.alt = K.merek.nama;
  });

  // ---------- Hero ----------
  const slides = K.hero.slides && K.hero.slides.length ? K.hero.slides : DEFAULT.hero.slides;
  const hero = `
  <section class="hero2" aria-roledescription="carousel" aria-label="Sorotan Dua Sisi">
    <div class="hero2-slides">
      ${slides.map((s, i) => `
      <article class="h2-slide ${i === 0 ? 'aktif' : 'kanan'}" aria-roledescription="slide" aria-label="${i + 1} dari ${slides.length}" ${i ? 'aria-hidden="true"' : ''}>
        <span class="h2-latar" aria-hidden="true">${e(s.latar)}</span>
        ${s.fotoKecil ? `<img class="h2-kecil"${foto(s.fotoKecil, '(max-width: 900px) 70vw, 36vw')} alt="" ${i ? 'loading="lazy"' : ''}>` : ''}
        <div class="h2-utama-wrap">${s.fotoUtama ? `<img class="h2-utama"${foto(s.fotoUtama, '(max-width: 900px) 75vw, 560px')} alt="${e(s.label)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>` : ''}</div>
        <div class="h2-teks">
          <span class="label">${e(s.label)}</span>
          ${i === 0 ? `<h1>${e(s.judul)}</h1>` : `<h2>${e(s.judul)}</h2>`}
          <p>${e(s.deskripsi)}</p>
          <div class="hero-aksi">
            <a href="${e(tautan(s.link, 'Halo Dua Sisi, saya mau tanya tentang ' + s.label))}" class="btn btn-utama"${ext(tautan(s.link))}>${e(s.tombol)}</a>
            ${i === 0 ? `<a href="${e(wa('Halo Dua Sisi, saya mau konsultasi kelas.'))}" class="btn btn-garis" target="_blank" rel="noopener">Konsultasi via WhatsApp</a>` : ''}
          </div>
        </div>
      </article>`).join('')}
    </div>
    <div class="h2-kontrol">
      <span class="h2-nomor" aria-live="polite"><b>01</b> / ${String(slides.length).padStart(2, '0')}</span>
      <span class="h2-garis" aria-hidden="true"><span></span></span>
      <button class="h2-tombol" data-arah="-1" aria-label="Slide sebelumnya"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button>
      <button class="h2-tombol" data-arah="1" aria-label="Slide berikutnya"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg></button>
    </div>
  </section>`;

  // ---------- Brand ----------
  const brandItem = (b) => (b.logo
    ? `<span class="brand-item"><img src="${e(urlAman(b.logo))}" alt="${e(b.nama)}" loading="lazy"></span>`
    : `<span class="brand-item brand-teks">${e(b.nama)}</span>`);
  const brandList = (K.brand.item || []).filter((b) => b.nama || b.logo);
  const brand = brandList.length ? `
  <section class="brand" aria-label="${e(K.brand.judul)}">
    <p class="brand-judul" data-muncul>${e(K.brand.judul)}</p>
    <div class="marquee">
      <div class="marquee-isi">${brandList.map(brandItem).join('')}</div>
      <div class="marquee-isi" aria-hidden="true">${brandList.map(brandItem).join('')}</div>
    </div>
  </section>` : '';

  // ---------- Cara belajar ----------
  const cb = K.caraBelajar;
  const cara = `
  <section class="seksi seksi-putih" id="cara-belajar">
    <div class="wrap">
      <div class="judul-seksi" data-muncul>
        <span class="label" style="align-self:flex-start">${e(cb.label)}</span>
        <h2>${e(cb.judul)}</h2>
        <p class="sub">${e(cb.sub)}</p>
      </div>
      <div class="timeline-wrap">
        <span class="tl-garis" aria-hidden="true"><span class="tl-isi"></span></span>
        <ol class="timeline">
        ${(cb.langkah || []).map((l, i) => `
          <li class="tl-item" data-muncul>
            <span class="tl-titik" aria-hidden="true">${i + 1}</span>
            <div class="tl-kartu ${l.foto ? '' : 'tanpa-gambar'}">
              ${l.foto ? `<img${foto(l.foto, '(max-width: 900px) 90vw, 400px')} alt="" loading="lazy">` : ''}
              <div class="tl-teks"><span class="tl-langkah">Langkah ${i + 1}</span><h3>${e(l.judul)}</h3><p>${e(l.teks)}</p></div>
            </div>
          </li>`).join('')}
        </ol>
      </div>
    </div>
  </section>`;

  // ---------- Program ----------
  const pg = K.program;
  const kategori = [...new Set((pg.item || []).map((p) => p.kategori).filter(Boolean))];
  const namaKat = { menjahit: 'Menjahit', desain: 'Desain', anak: 'Anak' };
  const program = `
  <section class="seksi" id="program">
    <div class="wrap">
      <div class="judul-seksi" data-muncul>
        <span class="label" style="align-self:flex-start">${e(pg.label)}</span>
        <h2>${e(pg.judul)}</h2>
        <p class="sub">${e(pg.sub)}</p>
      </div>
      <div class="filter" role="group" aria-label="Saring program" data-muncul>
        <button class="chip aktif" data-filter="semua" aria-pressed="true">Semua</button>
        ${kategori.map((k) => `<button class="chip" data-filter="${e(k)}" aria-pressed="false">${e(namaKat[k] || k)}</button>`).join('')}
      </div>
      <div class="coverflow" data-auto="4000" role="region" aria-label="${e(pg.label)}" tabindex="0" data-muncul><div class="cf-track">
        ${(pg.item || []).map((p) => `
        <article class="kartu cf-item" data-kategori="${e(p.kategori)}">
          ${p.foto ? `<img class="foto"${foto(p.foto, '320px')} alt="${e(p.nama)}" loading="lazy">` : `<div class="foto-kosong"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 15l5-5 2 2-5 5H9z"/></svg>${e(p.nama)}</div>`}
          <div class="isi">
            <span class="badge ${kelasMode(p.mode)}">${e(p.mode)}</span>
            <h3>${e(p.nama)}</h3>
            <p class="porsi">${e(p.porsi)}</p>
            <div class="bawah">
              <div class="harga"><strong>${e(p.harga)}</strong><span>Bisa angsuran</span></div>
              <a href="${e(wa('Halo Dua Sisi, saya mau daftar kelas ' + p.nama + '.'))}" class="btn btn-gelap btn-kecil" target="_blank" rel="noopener">Daftar</a>
            </div>
          </div>
        </article>`).join('')}
      </div>${panah}</div>
      <div class="semua-program" data-muncul><a href="${e(wa('Halo Dua Sisi, boleh minta daftar lengkap program?'))}" class="btn btn-garis" target="_blank" rel="noopener">Tanya daftar lengkap program</a></div>
    </div>
  </section>`;

  // ---------- Galeri ----------
  const gl = K.galeri;
  const galeri = `
  <section class="seksi seksi-gelap" id="galeri">
    <div class="wrap">
      <div class="judul-seksi" data-muncul>
        <span class="label" style="align-self:flex-start">${e(gl.label)}</span>
        <h2>${e(gl.judul)}</h2>
      </div>
      <div class="coverflow" data-auto="3500" role="region" aria-label="${e(gl.label)}" tabindex="0" data-muncul><div class="cf-track">
        ${(gl.item || []).filter((g) => g.foto).map((g) => `
        <figure class="cf-item galeri-item"><img${foto(g.foto, '440px')} alt="${e(g.judul + ', ' + g.ket)}" loading="lazy"><figcaption><strong>${e(g.judul)}</strong>${e(g.ket)}</figcaption></figure>`).join('')}
      </div>${panah}</div>
      <p class="catatan">${e(gl.catatan)}</p>
    </div>
  </section>`;

  // ---------- Kegiatan & CTA ----------
  const kg = K.kegiatan;
  const kegiatan = `
  <section class="seksi">
    <div class="wrap kegiatan">
      ${kg.foto ? `<img${foto(kg.foto, '(max-width: 900px) 90vw, 560px')} alt="${e(kg.judul)}" loading="lazy" data-muncul>` : ''}
      <div class="teks" data-muncul>
        <span class="label" style="align-self:flex-start">${e(kg.label)}</span>
        <h2>${e(kg.judul)}</h2>
        <p class="sub">${e(kg.teks)}</p>
        <ul class="poin">${(kg.poin || []).filter(Boolean).map((p) => `<li>${cek}${e(p)}</li>`).join('')}</ul>
      </div>
    </div>
  </section>`;
  const cta = `
  <section class="wrap" id="kontak">
    <div class="cta" data-muncul>
      <div><h2>${e(K.cta.judul)}</h2><p>${e(K.cta.teks)}</p></div>
      <div class="cta-aksi">
        <a href="${e(wa('Halo Dua Sisi, saya mau konsultasi kelas.'))}" class="btn btn-gelap" target="_blank" rel="noopener">Chat WhatsApp</a>
        ${K.kontak.instagram ? `<a href="https://www.instagram.com/${e(K.kontak.instagram)}/" class="btn btn-garis" target="_blank" rel="noopener">Instagram</a>` : ''}
      </div>
    </div>
  </section>`;

  document.getElementById('situs').innerHTML = hero + brand + cara + program + galeri + kegiatan + cta;

  // ---------- Footer ----------
  const kt = K.kontak;
  document.getElementById('kaki').innerHTML = `
    <div class="wrap">
      <div class="footer-grid">
        <div><img src="${e(urlAman(K.merek.logoPutih || K.merek.logo) || 'img/logo-putih.png')}" alt="${e(K.merek.nama)}" class="${K.merek.logo && !K.merek.logoPutih ? 'logo-jadi-putih' : ''}"><p style="margin-top:14px;max-width:320px">${e(K.footer.teks)}</p></div>
        <div><h3>Jam studio</h3><ul><li>${e(kt.jam)}</li><li>${e(kt.alamat)}</li></ul></div>
        <div><h3>Ikuti kami</h3><ul>
          ${kt.instagram ? `<li><a href="https://www.instagram.com/${e(kt.instagram)}/" target="_blank" rel="noopener">Instagram @${e(kt.instagram)}</a></li>` : ''}
          ${kt.tiktok ? `<li><a href="https://www.tiktok.com/@${e(kt.tiktok)}" target="_blank" rel="noopener">TikTok @${e(kt.tiktok)}</a></li>` : ''}
          ${kt.facebook ? `<li><a href="https://www.facebook.com/${e(kt.facebook)}" target="_blank" rel="noopener">Facebook ${e(kt.facebook)}</a></li>` : ''}
          ${kt.wa ? `<li><a href="${e(wa())}" target="_blank" rel="noopener">WhatsApp admin</a></li>` : ''}
        </ul></div>
      </div>
      <div class="kredit"><span>© ${new Date().getFullYear()} ${e(K.merek.nama)}</span><span>${e(K.footer.kredit)}</span></div>
    </div>`;

  // ---------- Slider hero (efek paralaks seperti contoh video) ----------
  (function () {
    const root = document.querySelector('.hero2');
    const sl = [...root.querySelectorAll('.h2-slide')];
    const nomor = root.querySelector('.h2-nomor b');
    const garis = root.querySelector('.h2-garis span');
    const hemat = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const JEDA = 6500;
    let aktif = 0, timer = null, tahan = false;
    function ke(i, arah) {
      if (sl.length < 2) return;
      const baru = (i + sl.length) % sl.length;
      if (baru === aktif) return;
      const lama = sl[aktif], masuk = sl[baru];
      masuk.classList.add('tanpa-transisi');
      masuk.classList.remove('aktif', 'kiri', 'kanan');
      masuk.classList.add(arah > 0 ? 'kanan' : 'kiri');
      void masuk.offsetWidth;
      masuk.classList.remove('tanpa-transisi', 'kiri', 'kanan');
      masuk.classList.add('aktif');
      lama.classList.remove('aktif');
      lama.classList.add(arah > 0 ? 'kiri' : 'kanan');
      lama.setAttribute('aria-hidden', 'true'); masuk.removeAttribute('aria-hidden');
      lama.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
      masuk.querySelectorAll('a').forEach((a) => a.removeAttribute('tabindex'));
      aktif = baru;
      nomor.textContent = String(aktif + 1).padStart(2, '0');
      mulai();
    }
    function mulai() {
      clearTimeout(timer);
      garis.style.transition = 'none'; garis.style.width = '0%';
      if (hemat || tahan || sl.length < 2) return;
      void garis.offsetWidth;
      garis.style.transition = `width ${JEDA}ms linear`; garis.style.width = '100%';
      timer = setTimeout(() => ke(aktif + 1, 1), JEDA);
    }
    sl.slice(1).forEach((s) => s.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1')));
    root.querySelectorAll('.h2-tombol').forEach((b) => b.addEventListener('click', () => ke(aktif + Number(b.dataset.arah), Number(b.dataset.arah))));
    root.addEventListener('mouseenter', () => { tahan = true; mulai(); });
    root.addEventListener('mouseleave', () => { tahan = false; mulai(); });
    root.addEventListener('focusin', () => { tahan = true; mulai(); });
    root.addEventListener('focusout', () => { tahan = false; mulai(); });
    let x0 = null;
    root.addEventListener('pointerdown', (ev) => { if (ev.pointerType !== 'mouse') x0 = ev.clientX; });
    root.addEventListener('pointerup', (ev) => {
      if (x0 === null) return; const dx = ev.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) ke(aktif + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    document.addEventListener('visibilitychange', () => (document.hidden ? clearTimeout(timer) : mulai()));
    mulai();
  })();

  // ---------- Carousel kartu ----------
  document.querySelectorAll('.coverflow').forEach((el) => window.DSCoverflow.init(el));

  // ---------- Filter program ----------
  const cfProgram = document.querySelector('#program .coverflow');
  const chips = document.querySelectorAll('#program .chip');
  chips.forEach((chip) => chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    chips.forEach((c) => { const on = c === chip; c.classList.toggle('aktif', on); c.setAttribute('aria-pressed', String(on)); });
    document.querySelectorAll('#program .kartu').forEach((k) => (k.hidden = !(f === 'semua' || k.dataset.kategori === f)));
    cfProgram._cf.ambil();
  }));

  // ---------- Menu HP ----------
  const tombolMenu = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  tombolMenu.addEventListener('click', () => {
    const buka = nav.classList.toggle('buka');
    tombolMenu.setAttribute('aria-expanded', String(buka));
  });
  nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { nav.classList.remove('buka'); tombolMenu.setAttribute('aria-expanded', 'false'); }));

  // ---------- Garis timeline terisi mengikuti scroll ----------
  const tl = document.querySelector('.timeline-wrap');
  if (tl) {
    const isi = tl.querySelector('.tl-isi');
    const titik = [...tl.querySelectorAll('.tl-titik')];
    let antre = false;
    const perbarui = () => {
      antre = false;
      const r = tl.getBoundingClientRect(), batas = window.innerHeight * 0.6;
      const k = Math.max(0, Math.min(1, (batas - r.top) / r.height));
      isi.style.height = (k * 100).toFixed(1) + '%';
      titik.forEach((t) => t.classList.toggle('lewat', t.getBoundingClientRect().top < batas));
    };
    window.addEventListener('scroll', () => { if (!antre) { antre = true; requestAnimationFrame(perbarui); } }, { passive: true });
    window.addEventListener('resize', perbarui); perbarui();
  }

  // ---------- Header mengecil saat scroll ----------
  const topbar = document.querySelector('.topbar');
  const cekScroll = () => topbar.classList.toggle('scroll', window.scrollY > 12);
  window.addEventListener('scroll', cekScroll, { passive: true }); cekScroll();
})();
