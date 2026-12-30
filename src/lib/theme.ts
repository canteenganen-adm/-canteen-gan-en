// Palet Final — Decision Lock §10. Satu sumber token warna untuk semua layar.
export const t = {
  // Palet referensi pemilik, versi terpilih: krem + kuning (hero) + hijau alami.
  // Satu warna = satu tugas: kuning = aksi/dipilih (tulisan GELAP di atasnya) ·
  // hijau = Dibuka/Sudah · jingga = Tutup otomatis · merah = Telat/Ditutup.
  // BUKAN hitam, BUKAN biru, BUKAN warna penuh yang banyak.
  primary: "#FFE66D",
  primaryHover: "#F2D84F",
  primaryLight: "#FFF4BF",
  primaryLine: "#FFE66D", // garis kuning = SAMA dengan kuning utama (tidak ada kuning kedua)
  onPrimary: "#2A2820",
  bg: "#FAF6EE", // latar lama (pilihan Mama semula). Mama sempat minta lebih kuning: #FAF3DF dicoba = terlalu kuning, titik tengah #FAF4E6 juga dicoba; pemilik: "lama aja dulu"
  surface: "#FFFCF7", // kartu krem kekuningan (bukan hampir-putih)
  surfaceSoft: "#FFF8EE",
  band: "#FFF0A8", // pita atas kartu pesanan (kuning lemon terang), SAMA untuk semua kartu
  bandLine: "#FFE66D",
  bandAlt: "#DBEEB5", // ISI kartu pesanan genap: hijau krem agak dinaikkan (sebelumnya #E4EEC9 "too muted"); hijau bubble WhatsApp #D9FDD3 DITOLAK
  bandAltLine: "#A9CE78", // bingkai kartu genap: HIJAU (bukan krem/beige)
  text: "#2A2820",
  text2: "#5F5C4D",
  textDis: "#B3AF9F",
  success: "#5BAF4E", // isi centang / garis (terlalu terang untuk tulisan)
  successBg: "#E9F5DB",
  successText: "#1F7A2E", // angka/tulisan Sudah (hijau murni, kontras >= 4.5 di krem dan di pita kuning)
  successPill: "#ECF39E", // pil Dibuka
  successPillLine: "#BFE35A",
  garisKelompok: "#B9AE92", // garis kiri pengelompokan kakak-adik (satu nomor WA) di daftar Transaksi; BUKAN kuning (kuning = terpilih/tombol)
  ditagihBg: "#E6F4FB", // isi tombol "Ditagih dd/mm" (biru muda pucat)
  ditagihLine: "#BFE3F5",
  ditagih: "#2AA7E0", // pesawat kertas "sudah ditagih" (biru centang WhatsApp, diperdalam sedikit agar terbaca di krem); BUKAN hijau — hijau hanya untuk Lunas
  warnFill: "#FFE9CC",
  warnText: "#8F4E08",
  error: "#A82F24",
  /** Angka notifikasi di tab: merah terang seperti ikon HP (pemilik 30 Des) */
  notif: "#E02D22",
  errorBg: "#FBE7E3",
  border: "#E8E0D2",
  borderStrong: "#DDD4C0",
  /** Toast / bilah Urungkan (pemilik 6 Nov: gelap, tulisan Urungkan kuning). */
  toast: "#3D392F",
  // palet donat/grafik: kuning UTAMA (#FFE66D) + hijau UTAMA (#5BAF4E) + madu + hijau lime + khaki — SAMA dengan warna di seluruh aplikasi
  chart: ["#FFE66D", "#5BAF4E", "#F2B53C", "#BFE35A", "#D6D0B0"],
  // Donat "Menu terlaris" saja: ungu, biru, hijau, kuning, merah (permintaan pemilik, contoh gambar donat 5 warna) — urutan = peringkat 1..5
  donut: ["#9B59B6", "#3498DB", "#2ECC71", "#F1C40F", "#E74C3C"],
  fab: "#D6D0B0", // tombol melayang (kembali ke atas): abu-kuning lembut, terpisah jelas dari pita kuning & kartu krem
  divider: "#F1EBE0",
  amberText: "#2A2820",
  labelAmber: "#8a5c00", // judul kecil bagian di kertas Tagihan (Pengaturan)
} as const;

/** SATU sudut untuk semua popup layar kasir (pemilik 29 Des: "ada yang terlalu kotak, ada yang terlalu bulat", 18/14/12 ditolak "kurang round"; bar bawah tetap 14): lembar/kotak popup, kartu dan menu kecil di dalamnya, lalu tombol dan kolom isian. Popup baru WAJIB memakai ini. */
export const SUDUT = { lembar: 24, kartu: 18, tombol: 14 } as const;

/** Pil "Hari ini" / "Kembali" di samping tanggal (Pre-order, Penjualan, Menu): tinggi 32, setara tanggal di sebelahnya (pemilik 29 Des: tidak tipis, tidak tebal); tombol pembungkusnya tetap 44px. */
export const PIL_KEMBALI = { display: "block", padding: "0 12px", borderRadius: 10, background: t.primaryLight, color: t.text, fontSize: 14.5, fontWeight: 700, lineHeight: "32px", whiteSpace: "nowrap" } as const;

/** SATU bentuk untuk semua bar dan toast yang melayang di bawah layar kasir (pemilik 30 Des, paling akhir: SAMA dengan bar halaman pesan desain November: kapsul krem tua, tombol kuning yang juga kapsul; putih, kuning lembut, sudut 14, dan toast gelap ditolak). */
/** Kolom cari di semua layar kasir: tinggi 40 (pemilik 29 Des: 44 kegedean). Huruf tetap 16 supaya iPhone tidak memperbesar layar sendiri. */
export const TINGGI_CARI = 40;

export const BAR_BAWAH = { background: "rgba(221,212,192,.92)", WebkitBackdropFilter: "blur(14px)", backdropFilter: "blur(14px)", color: t.text, borderRadius: 999, boxShadow: "0 6px 20px rgba(60,48,20,.14)" } as const;

/** Tinggi bottom nav (4 tab) — dipakai layar untuk menyisakan ruang bagi
 * elemen non-modal yang fixed di bawah (cart bar, toast/undo) supaya
 * tidak menutupi nav. Sheet/modal full-screen boleh menutupi nav. */
export const NAV_HEIGHT = 76;

/** Font mono struk thermal — dipakai popup gaya struk (rincian transaksi,
 * konfirmasi menu, rekap per-item) supaya kontras dengan Inter. */
export const STRUK_MONO = "'Red Hat Mono', ui-monospace, 'Cascadia Mono', 'SF Mono', 'Roboto Mono', 'Courier New', monospace";

/** Tepi zigzag ala struk thermal — dipakai semua popup bergaya struk. */

/* Baris daftar di SEMUA layar (Pre-order, Utang, Lunas, Dibatalkan, Menu, saran nama): satu ukuran, satu huruf. Ubah di sini saja. */
export const NAMA_DAFTAR = { fontSize: 16, fontWeight: 600, lineHeight: 1.35 } as const;
export const KET_DAFTAR = { fontSize: 13.5, fontWeight: 500, lineHeight: 1.4 } as const;
