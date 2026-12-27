// Mode terang/gelap + animasi muncul saat di-scroll (dipakai semua halaman)
(function () {
  const root = document.documentElement;
  function terapkan(t) {
    root.dataset.tema = t;
    document.querySelectorAll('.tema-btn').forEach((b) => {
      b.setAttribute('aria-label', t === 'gelap' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
      b.setAttribute('aria-pressed', String(t === 'gelap'));
    });
    document.querySelectorAll('img.ada-versi-gelap').forEach((img) => { img.src = t === 'gelap' ? img.dataset.gelap : img.dataset.terang; });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.tema-btn');
    if (!b) return;
    const t = root.dataset.tema === 'gelap' ? 'terang' : 'gelap';
    try { localStorage.setItem('ds-tema', t); } catch (err) {}
    root.classList.add('ganti-tema');
    terapkan(t);
    setTimeout(() => root.classList.remove('ganti-tema'), 450);
  });

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((daftar) => daftar.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('muncul'); io.unobserve(en.target); }
      }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 })
    : null;
  function amati(scope) {
    (scope || document).querySelectorAll('[data-muncul]:not(.muncul)').forEach((el) => (io ? io.observe(el) : el.classList.add('muncul')));
  }
  window.DSTema = { terapkan, amati };
  document.addEventListener('DOMContentLoaded', () => { terapkan(root.dataset.tema || 'terang'); amati(); });
})();
