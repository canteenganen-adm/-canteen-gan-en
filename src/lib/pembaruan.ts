/* Pembaruan aplikasi (untuk Mama/Papa/pemilik): daftar perubahan FITUR dalam bahasa sederhana, terbaru dulu.
   Teks statis (bukan log database). ATURAN: tiap perubahan perilaku yang terlihat pengguna → tambah satu butir di sini pada commit yang sama. */
export type Pembaruan = { tgl: string; butir: string[] };

export const PEMBARUAN: Pembaruan[] = [
  { tgl: "2026-12-27", butir: [
    "Tagih: tombolnya sekarang Salin dan Buka WA, dan ada hitungan panjang pesan di atas gelembung. Kalau lewat batas, pesannya tinggal ditempel di WhatsApp.",
    "Menu: bar Simpan di bawah dibuat lebih terang.",
    "Transaksi: petunjuk geser di Lunas dipersingkat.",
  ] },
  { tgl: "2026-12-26", butir: [
    "Tagih: Salin dan Kirim sekarang dua tombol berdampingan, dan pilihan anak memakai titik (tua = ikut ditagih, pudar = tidak).",
    "Semua tanggal sekarang memakai nama bulan, misalnya 23 Desember, bukan 23/12.",
    "Tagih: tulisannya dipersingkat, dan jumlah yang harus dibayar lebih menonjol.",
    "Pre-order: popup saklar menyebut harinya, dan bisa langsung pindah hari.",
    "Penjualan: di hari Sabtu dan Minggu bisa lihat-lihat menu tanpa ditanya tanggal dulu.",
    "Penjualan: huruf g, j, y, dan p di nama menu tidak lagi terpotong.",
    "Transaksi: tulisan kelas di Utang sekarang sama dengan di Lunas.",
    "Pre-order: kalender dan popup pindah hari dibuat lebih ringkas.",
    "Pre-order: tampilan buka lagi dan jam tutup diganti; jam dan menit tinggal digeser seperti alarm HP.",
    "Pre-order: tanggal yang sudah lewat tidak bisa lagi menerima pesanan, dan saklar langsung menawarkan hari sekolah berikutnya.",
    "Pre-order: tampilan baru dengan kepala kuning yang lebih ringkas, dan kolom cari selalu menempel di atas saat daftar digulir.",
    "Pre-order: kalau sudah tutup, tertulis jam tutupnya, dan saklar bertanya dulu sebelum membuka lagi.",
    "Pre-order: tombol kembali sekarang satu kata, Hari ini atau Kembali.",
  ] },
  { tgl: "2026-12-24", butir: [
    "Kasir bisa dibuka tanpa sinyal; centang dikemas, Lunas, ditagih, dan batal disimpan di HP lalu terkirim sendiri saat tersambung.",
    "Pita koneksi sekarang satu baris tipis di atas layar.",
  ] },
  { tgl: "2026-12-22", butir: [
      "Pre-order: jam tutup pindah ke dalam kalender. Ketuk tanggalnya, lalu ketuk Jam tutup.",
      "Pre-order: pesanan urut jam masuk, yang terbaru paling bawah.",
      "Pre-order dan Menu lebih tenang: daftar dalam satu lembar seperti Transaksi, tulisan tidak lagi berebut besar.",
      "Pre-order: Pesanan, Sudah, dan Belum tetap bisa diketuk untuk menyaring, sekarang satu kartu dengan tanggal.",
      "Pre-order: kotak kuning saat melihat tanggal lain dihapus. Ketuk saklar untuk membuka pemesanan tanggal itu.",
    "Kasir: bila internet putus, layar tidak lagi berubah jadi \"Tidak bisa memuat data\"; data terakhir tetap tampil dengan pita Offline, dan masih bisa dilihat, dicetak, serta dikirim ke WhatsApp.",
    "Baris kategori di Pre-order, Penjualan, Menu, dan Catatan sekarang bentuknya sama: tulisan polos dengan garis kuning.",
    "Cetak → WhatsApp: tulisan dirapikan satu baris per anak, plus tombol Kirim tambahan saja untuk pesanan yang masuk setelah kiriman terakhir.",
    "Cetak: tombol WhatsApp untuk mengirim daftar packing sebagai teks ke WhatsApp (cadangan bila printer atau sinyal bermasalah).",
    "Tagihan: judul layar Tagih dan pesan WhatsApp kini memakai tanggal ditagih, bukan periode minggu (tidak lagi tertulis \"dari Juli\").",
    "Cetak struk 58 mm: lebar isi dikunci supaya tepi tulisan tidak terpotong printer.",
    "Daftar Utang dan Lunas: nama paling menonjol, kelas dan jumlah lebih kecil, supaya tidak saling berebut perhatian.",
    "Melunaskan banyak tanggal sekaligus kini dikirim dalam satu permintaan, jadi jauh lebih cepat.",
    "Kantin → Printer: tombol Tes Cetak untuk memeriksa printer sebelum dipakai (memakai contoh pesanan, bukan data asli).",
    "Transaksi: daftar Lunas dan Dibatalkan sekarang berbaris polos tanpa kotak bergaris, sama seperti daftar Utang.",
  ] },
  { tgl: "2026-11-23", butir: [
    "Layar kasir memeriksa pesanan baru sendiri tiap sekitar 45 detik, jadi pesanan orang tua tetap muncul walau koneksi langsung terputus.",
    "Edit Menu: kolom harga tidak lagi menyisakan angka 0 saat mengetik, dan panah naik-turun dihapus.",
  ] },
  { tgl: "2026-11-16", butir: [
    "Utang: deret minggu dihapus dari layar (diarsipkan); daftar menampilkan semua yang masih utang, tombol Tagih di kanan atas menagih semuanya.",
  ] },
  { tgl: "2026-11-11", butir: [
    "Pre-order: tombol Cetak sekarang membuat lembar A4 (rekap masak + daftar pesanan per Waktu Ambil dengan kotak centang) yang bisa dicetak ke printer mana pun atau disimpan sebagai PDF.",
    "Cetak: bisa pilih kertas Struk 58 mm atau A4, dan urutan Nama A–Z atau Per kelas. Tiap anak ada kotak centang, kelas, jam ambil, dan kode PO.",
  ] },
  { tgl: "2026-11-09", butir: [
    "Catatan: tab baru Pesanan (semua pesanan/penjualan yang masuk) dan Ubah (perubahan pada pesanan), serta tab Pembaruan ini.",
    "Halaman pesan orang tua: kategori di sisi kiri ikut bergeser saat menu digulir; huruf nama menu lebih besar dari harga; ada garis tipis antar menu.",
    "Pre-order admin: kartu tanggal kembali ringkas, ada ikon timer di kiri jam tutup.",
  ] },
  { tgl: "2026-11-07", butir: [
    "Tagih satu per satu: peringatan sebelum kirim bila ada pesanan kembar atau sudah ditagih minggu ini.",
    "Tagih satu per satu: tiap anak punya kotak centang, tombol Tambah saudara, dan Sertakan tagihan sebelumnya ada di dalam karcis dengan Total.",
    "Tagih satu per satu: bar di atas bisa digeret untuk loncat ke anak mana saja.",
    "Transaksi: tombol Tagih berbentuk gelembung WhatsApp, chip Semua minggu, tab menyatu dengan lembar, filter di kanan atas.",
    "Utang: baris transaksi di dalam kartu anak tidak bisa digeser lagi (centang atau ketuk saja).",
    "Penjualan: tidak bisa tercatat dua kali karena ketuk ganda; Kesehatan menandai tagihan Penjualan kembar.",
    "Menu: tab Buku Menu dan Preview PO menyatu dengan lembar; Atur Menu Tetap hanya menampilkan menu yang ditandai; bar Simpan lebih jelas.",
    "Minggu berjalan sekarang sampai hari Minggu. Huruf angka struk memakai Red Hat Mono.",
  ] },
  { tgl: "2026-11-06", butir: [
    "Detail transaksi berupa lembar dari bawah dengan rincian dan waktu masuk, ditagih, lunas.",
    "Geser baris: Utang (Tagih dan Lunas, tarik panjang = Lunas), Lunas dan Dibatalkan (Batalkan, Belum lunas, Pulihkan, Tong Sampah) dengan Urungkan.",
    "Tagih selalu bisa diulang untuk semua yang masih Utang. Huruf aplikasi Plus Jakarta Sans.",
    "Penjualan: bar ringkas di bawah, rincian dan tombol Tagihan/Tunai naik dari bawah.",
  ] },
  { tgl: "2026-11-05", butir: [
    "Halaman pesan orang tua dirombak: laman masuk dengan panda, menu langsung, keranjang, bukti pesanan.",
    "Log in ke dapur untuk kasir. Pre-order admin: kartu sesi dengan cincin jam tutup.",
    "Penjualan: menu 3 kolom, Tunai langsung Lunas dengan Urungkan, Tagihan tinggal ketuk nama.",
    "Transaksi: tab Utang, Lunas, Dibatalkan; Tagih satu per satu bergaya karcis dengan pesan otomatis tersalin.",
    "Tanda sudah ditagih berlaku seminggu; pesan WA tagihan tanpa jam, label PO dan Jajan.",
  ] },
  { tgl: "2026-11-04", butir: [
    "Laporan satu papan dengan deret tanggal; Kantin menampilkan Laporan dua blok.",
    "Kesehatan: pemeriksaan otomatis (harga janggal, pesanan ganda, utang lama) sebagai daftar periksa.",
    "Catatan Perubahan: siapa mengubah apa dan kapan, masuk dan keluar tercatat; hari bisa dilipat.",
    "Pesan WA tagihan selalu lengkap; terlalu panjang jadi Salin dan buka chat. Penjualan tunai disebut Cash.",
    "Tombol gulir naik dan turun; huruf tiga tingkat dan kartu tanpa garis diseragamkan.",
  ] },
];
