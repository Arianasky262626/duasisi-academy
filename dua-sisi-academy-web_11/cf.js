// Carousel kartu menyamping (coverflow) dengan animasi berjalan otomatis
(function () {
  const hemat = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function Coverflow(root) {
    const track = root.querySelector('.cf-track');
    const jeda = Number(root.dataset.auto) || 0;
    let items = [], aktif = 0, timer = null, ditahan = false;

    function ambil() {
      items = [...track.children].filter((el) => !el.hidden);
      if (aktif >= items.length) aktif = 0;
      tata();
    }

    function tata() {
      if (!items.length) { track.style.height = '0px'; return; }
      const lebar = root.clientWidth;
      const kartu = items[0].offsetWidth || 280;
      const jarak = Math.max(70, Math.min(kartu * 0.7, (lebar - kartu) / 4 + 30));
      const n = items.length;
      let tinggi = 0;
      items.forEach((el, i) => {
        let o = i - aktif;
        if (o > n / 2) o -= n;
        if (o < -n / 2) o += n;
        const a = Math.abs(o);
        el.style.transform = `translateX(calc(-50% + ${o * jarak}px)) translateY(${a * 28}px) rotate(${o * 5}deg) scale(${1 - a * 0.09})`;
        el.style.zIndex = String(100 - a);
        el.style.opacity = a > 3 ? '0' : '1';
        el.style.filter = a ? 'grayscale(1) brightness(.9)' : 'none';
        el.classList.toggle('cf-aktif', a === 0);
        el.setAttribute('aria-hidden', a ? 'true' : 'false');
        el.querySelectorAll('a, button').forEach((x) => (a ? x.setAttribute('tabindex', '-1') : x.removeAttribute('tabindex')));
        tinggi = Math.max(tinggi, el.offsetHeight);
      });
      track.style.height = tinggi + 3 * 28 + 30 + 'px';
    }

    const ke = (i) => { aktif = (i + items.length) % items.length; tata(); };
    const maju = () => ke(aktif + 1);
    const mundur = () => ke(aktif - 1);

    function jalan() {
      clearInterval(timer);
      if (jeda && !hemat && !ditahan) timer = setInterval(maju, jeda);
    }
    const tahan = (v) => { ditahan = v; jalan(); };

    root.querySelector('.cf-next').addEventListener('click', () => { maju(); jalan(); });
    root.querySelector('.cf-prev').addEventListener('click', () => { mundur(); jalan(); });

    // Klik kartu samping = pindah ke kartu itu
    track.addEventListener('click', (e) => {
      const el = e.target.closest('.cf-item');
      if (!el || el.classList.contains('cf-aktif')) return;
      e.preventDefault();
      ke(items.indexOf(el));
      jalan();
    });

    // Geser dengan jari / mouse
    let x0 = null;
    track.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    track.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { dx < 0 ? maju() : mundur(); jalan(); }
    });

    // Berhenti saat disentuh/diarahkan, lanjut lagi setelahnya
    root.addEventListener('mouseenter', () => tahan(true));
    root.addEventListener('mouseleave', () => tahan(false));
    root.addEventListener('focusin', () => tahan(true));
    root.addEventListener('focusout', () => tahan(false));
    root.addEventListener('touchstart', () => { tahan(true); clearTimeout(root._t); root._t = setTimeout(() => tahan(false), 6000); }, { passive: true });
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { maju(); } else if (e.key === 'ArrowLeft') { mundur(); }
    });
    document.addEventListener('visibilitychange', () => (document.hidden ? clearInterval(timer) : jalan()));

    window.addEventListener('resize', tata);
    root.querySelectorAll('img').forEach((img) => img.complete || img.addEventListener('load', tata));
    window.addEventListener('load', tata);

    root._cf = { ambil, tata };
    ambil();
    jalan();
  }

  window.DSCoverflow = { init: Coverflow };
})();
