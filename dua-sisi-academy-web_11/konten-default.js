// Isi bawaan halaman utama (dipakai halaman utama dan editor website owner)
window.DEFAULT_KONTEN = (function () {
  return {
    merek: { nama: 'Dua Sisi Fashion Studio', logo: '', logoPutih: '', tagline: 'Semua Bisa Belajar Fashion' },
    kontak: {
      wa: '', alamat: '[Alamat studio]', jam: 'Senin–Sabtu, 09.00–16.00 WIB',
      instagram: 'duasisifashionstudio', tiktok: 'duasisi2020', facebook: 'DuaSisiFashionStudio',
    },
    hero: {
      slides: [
        { latar: 'Fashion', label: 'Kursus Fashion · Kota Malang', judul: 'Semua Bisa Belajar Fashion',
          deskripsi: 'Teori dan demo menjahit dipelajari lewat video, jadi waktu di studio dipakai penuh untuk praktik bersama instruktur.',
          tombol: 'Lihat Program', link: '#program', fotoUtama: 'img/gown-1.jpg', fotoKecil: 'img/pola-1.jpg' },
        { latar: 'Bridal', label: 'Kebaya, Gown & Bridal', judul: 'Gaun impian, dijahit dengan tanganmu sendiri',
          deskripsi: 'Belajar draping, fitting, dan payet dengan pendampingan intensif di studio.',
          tombol: 'Lihat kelas Gown', link: '#program', fotoUtama: 'img/gown-3.jpg', fotoKecil: 'img/gown-2.jpg' },
        { latar: 'Modest', label: 'Muslim Wear', judul: 'Rancang busana muslim versimu',
          deskripsi: 'Dari pola dasar sampai finishing, teori lewat video dan praktik langsung di mesin.',
          tombol: 'Konsultasi gratis', link: 'wa', fotoUtama: 'img/muslim-wear.jpg', fotoKecil: 'img/ilustrasi-anak.jpg' },
      ],
    },
    brand: {
      judul: 'Brand & mitra yang pernah berkolaborasi',
      item: [
        { nama: '[Nama brand 1]', logo: '' }, { nama: '[Nama brand 2]', logo: '' }, { nama: '[Nama brand 3]', logo: '' },
        { nama: '[Nama brand 4]', logo: '' }, { nama: '[Nama brand 5]', logo: '' }, { nama: '[Nama brand 6]', logo: '' },
      ],
    },
    caraBelajar: {
      label: 'Cara belajar', judul: 'Belajar teori di rumah, praktik di studio',
      sub: 'Murid bisa mengulang materi kapan saja dari HP, jadi tidak tertinggal walaupun sedang izin.',
      langkah: [
        { judul: 'Tonton video di HP', teks: 'Teori bahan, kampuh, dan demo jarak dekat dibagi jadi video pendek 5–15 menit.', foto: '' },
        { judul: 'Praktik di studio', teks: 'Waktu di studio dipakai penuh untuk praktik pola dan menjahit, didampingi instruktur.', foto: 'img/pola-2.jpg' },
        { judul: 'Upload karya, dapat feedback', teks: 'Foto hasil praktik dikirim lewat website, lalu dinilai dan diberi catatan oleh instruktur.', foto: 'img/konsultasi.jpg' },
      ],
    },
    program: {
      label: 'Program kursus', judul: '17 program menjahit, desain, dan kelas anak',
      sub: 'Jadwal fleksibel 2–4 kali per minggu, 3 jam per pertemuan. Pembayaran bisa angsuran.',
      item: [
        { nama: 'Sewing Basic', kategori: 'menjahit', mode: 'Blended', porsi: '12 sesi · 40% online, 60% praktik studio', harga: '[HARGA]', foto: 'img/pola-1.jpg' },
        { nama: 'Muslim Wear', kategori: 'menjahit', mode: 'Blended', porsi: '40% online, 60% praktik studio', harga: '[HARGA]', foto: 'img/muslim-wear.jpg' },
        { nama: 'Kebaya, Gown & Bridal', kategori: 'menjahit', mode: 'Blended', porsi: '30% online, 70% praktik studio', harga: '[HARGA]', foto: 'img/gown-3.jpg' },
        { nama: 'Fashion Ilustrasi', kategori: 'desain', mode: 'Online / Blended', porsi: '80% online, 20% studio · starter kit gambar dikirim', harga: '[HARGA]', foto: 'img/ilustrasi-anak.jpg' },
        { nama: 'Fashion Digital Procreate', kategori: 'desain', mode: 'Online penuh', porsi: 'Seluruh materi online, cocok untuk murid luar kota', harga: '[HARGA]', foto: '' },
        { nama: 'Crafting untuk Anak', kategori: 'anak', mode: 'Tatap muka + modul', porsi: 'Didampingi langsung di studio, video untuk orang tua', harga: '[HARGA]', foto: '' },
      ],
    },
    galeri: {
      label: 'Galeri karya', judul: 'Hasil belajar murid Dua Sisi',
      catatan: 'Foto karya ditampilkan dengan izin murid, dan izin orang tua untuk murid anak.',
      item: [
        { judul: 'Gown & Bridal', ket: 'photoshoot karya murid', foto: 'img/gown-2.jpg' },
        { judul: 'Fashion Ilustrasi', ket: 'karya murid', foto: 'img/ilustrasi-anak.jpg' },
        { judul: 'Muslim Wear', ket: 'photoshoot karya murid', foto: 'img/muslim-wear.jpg' },
        { judul: 'Gown & Bridal', ket: 'photoshoot karya murid', foto: 'img/gown-1.jpg' },
        { judul: 'Sewing Basic', ket: 'praktik pola di studio', foto: 'img/pola-1.jpg' },
        { judul: 'Gown & Bridal', ket: 'detail payet', foto: 'img/gown-3.jpg' },
      ],
    },
    kegiatan: {
      label: 'Kegiatan', judul: 'Berbagi keterampilan menjahit di luar studio',
      teks: 'Selain kursus reguler, Dua Sisi juga dipercaya mengisi workshop menjahit untuk pelatihan keterampilan kerja di Kota Malang.',
      foto: 'img/workshop.jpg',
      poin: ['4 instruktur untuk kelas menjahit dan desain', 'Materi mengacu pada standar kompetensi (SKKNI)', 'Kelas semi privat, bukan kelas besar'],
    },
    cta: { judul: 'Siap mulai belajar fashion?', teks: 'Konsultasikan program yang cocok, jadwal, dan pilihan angsuran langsung dengan admin Dua Sisi.' },
    footer: { teks: 'Kursus menjahit dan desain fashion di Kota Malang. Semua Bisa Belajar Fashion.', kredit: 'Website oleh [NAMA KAMU]' },
  };
})();
