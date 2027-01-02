/* DIBUAT OTOMATIS oleh alat/foto-panduan.cjs. Ubah kalimatnya di sana. tunjuk = [kiri, atas, lebar, tinggi] dalam persen. */
export type BabPanduan = { judul: string; isi: string; foto: string; lebar: number; tinggi: number; tunjuk: number[] | null };
export const BUKU_PANDUAN: BabPanduan[] = [
 {
  "judul": "Mencatat penjualan",
  "isi": "Ketuk makanannya, lalu Lihat Pesanan. Pilih Tunai kalau langsung dibayar, atau Utang kalau belum.",
  "foto": "1.webp",
  "lebar": 374,
  "tinggi": 210,
  "tunjuk": null
 },
 {
  "judul": "Menagih lewat WhatsApp",
  "isi": "Di tab Transaksi, ketuk Tagih. Pesannya sudah terisi, tinggal ketuk Buka WA.",
  "foto": "2.webp",
  "lebar": 374,
  "tinggi": 124,
  "tunjuk": [
   60.1,
   5.2,
   21.5,
   43.5
  ]
 },
 {
  "judul": "Menandai sudah bayar",
  "isi": "Geser namanya ke kiri, ketuk Lunas, lalu pilih tanggalnya.",
  "foto": "3.webp",
  "lebar": 374,
  "tinggi": 152,
  "tunjuk": [
   70.3,
   2.6,
   25.1,
   53.9
  ]
 },
 {
  "judul": "Menyiapkan pre-order",
  "isi": "Centang kotaknya kalau pesanan sudah dikemas. Jumlah porsi ada di ikon panci di atas.",
  "foto": "4.webp",
  "lebar": 374,
  "tinggi": 138,
  "tunjuk": [
   0.5,
   5,
   13.1,
   39.1
  ]
 },
 {
  "judul": "Mengatur menu",
  "isi": "Garpu kuning berarti bisa dipesan orang tua. Keranjang kuning berarti ada di Penjualan. Setelah itu ketuk Simpan.",
  "foto": "5.webp",
  "lebar": 374,
  "tinggi": 84,
  "tunjuk": null
 },
 {
  "judul": "Menu yang ada setiap hari",
  "isi": "Di tab Menu, ketuk tanda tambah, pilih Menu Tetap, lalu centang makanannya. Cukup sekali.",
  "foto": "6.webp",
  "lebar": 374,
  "tinggi": 120,
  "tunjuk": null
 },
 {
  "judul": "Melihat uang masuk",
  "isi": "Di tab Kantin, usap kartunya untuk bulan lain. Ketuk untuk rincian dan unduh laporan.",
  "foto": "7.webp",
  "lebar": 374,
  "tinggi": 232,
  "tunjuk": null
 },
 {
  "judul": "Pengaturan lain",
  "isi": "Edit untuk memperbaiki nama pesanan. Waktu untuk jam ambil. Draf WA untuk isi pesan tagihan. Daftar Pesanan untuk mengirim pesanan hari itu ke WhatsApp. Pesanan yang terhapus ada di ikon orang, bagian Sampah.",
  "foto": "8.webp",
  "lebar": 374,
  "tinggi": 124,
  "tunjuk": null
 }
];
