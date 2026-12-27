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

/** SATU bentuk untuk semua bar dan toast yang melayang di bawah layar kasir (pemilik 27 Des: warna dan bentuknya harus selaras; toast gelap dan bar abu-krem ditolak). */
export const BAR_BAWAH = { background: t.surface, color: t.text, border: `1px solid ${t.border}`, borderRadius: 28, boxShadow: "0 6px 20px rgba(60,48,20,.14)" } as const;

/** Tinggi bottom nav (4 tab) — dipakai layar untuk menyisakan ruang bagi
 * elemen non-modal yang fixed di bawah (cart bar, toast/undo) supaya
 * tidak menutupi nav. Sheet/modal full-screen boleh menutupi nav. */
export const NAV_HEIGHT = 76;

/** Font mono struk thermal — dipakai popup gaya struk (rincian transaksi,
 * konfirmasi menu, rekap per-item) supaya kontras dengan Inter. */
export const STRUK_MONO = "'Red Hat Mono', ui-monospace, 'Cascadia Mono', 'SF Mono', 'Roboto Mono', 'Courier New', monospace";

/** Tepi zigzag ala struk thermal — dipakai semua popup bergaya struk. */
export const STRUK_ZIGZAG = "polygon(0 4px, 4% 0, 8% 4px, 12% 0, 16% 4px, 20% 0, 24% 4px, 28% 0, 32% 4px, 36% 0, 40% 4px, 44% 0, 48% 4px, 52% 0, 56% 4px, 60% 0, 64% 4px, 68% 0, 72% 4px, 76% 0, 80% 4px, 84% 0, 88% 4px, 92% 0, 96% 4px, 100% 0, 100% calc(100% - 4px), 96% 100%, 92% calc(100% - 4px), 88% 100%, 84% calc(100% - 4px), 80% 100%, 76% calc(100% - 4px), 72% 100%, 68% calc(100% - 4px), 64% 100%, 60% calc(100% - 4px), 56% 100%, 52% calc(100% - 4px), 48% 100%, 44% calc(100% - 4px), 40% 100%, 36% calc(100% - 4px), 32% 100%, 28% calc(100% - 4px), 24% 100%, 20% calc(100% - 4px), 16% 100%, 12% calc(100% - 4px), 8% 100%, 4% calc(100% - 4px), 0 100%)";
