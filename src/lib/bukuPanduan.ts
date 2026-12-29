/* DIBUAT OTOMATIS oleh alat/foto-panduan.cjs. Ubah kalimatnya di sana. x, y = letak nomor dalam persen. */
export type BabPanduan = { judul: string; isi: string; gambar: { nama: string; foto: string; tinggi: number; tanda: { x: number; y: number; teks: string }[] }[] };
export const BUKU_PANDUAN: BabPanduan[] = [
 {
  "judul": "Mencatat penjualan",
  "isi": "Buka tab Penjualan, lalu ketuk makanan yang dibeli. Makanan yang sama bisa diketuk lagi untuk menambah jumlahnya. Setelah selesai, ketuk Lihat Pesanan dan pilih cara bayarnya.",
  "gambar": [
   {
    "nama": "Memilih makanan",
    "foto": "1-1.webp",
    "tinggi": 224,
    "tanda": [
     {
      "x": 3.8,
      "y": 5.8,
      "teks": "Makanan yang sudah dipilih berwarna kuning."
     }
    ]
   },
   {
    "nama": "Memilih cara bayar",
    "foto": "1-2.webp",
    "tinggi": 275,
    "tanda": [
     {
      "x": 3.8,
      "y": 74.9,
      "teks": "Belum dibayar. Isi namanya, lalu pesanan masuk ke Utang."
     },
     {
      "x": 43.5,
      "y": 74.9,
      "teks": "Sudah dibayar. Pesanan langsung tercatat Lunas."
     }
    ]
   }
  ]
 },
 {
  "judul": "Menagih lewat WhatsApp",
  "isi": "Buka tab Transaksi, lalu ketuk Tagih. Pesannya sudah terisi dengan rincian pesanan dan jumlahnya, jadi Anda tinggal mengirimkannya.",
  "gambar": [
   {
    "nama": "Tombol Tagih",
    "foto": "2-1.webp",
    "tinggi": 150,
    "tanda": [
     {
      "x": 59.6,
      "y": 9.7,
      "teks": "Mulai menagih, satu nama demi satu nama."
     },
     {
      "x": 82.3,
      "y": 9.7,
      "teks": "Menyaring dan mengurutkan daftar."
     }
    ]
   },
   {
    "nama": "Mengirim pesan",
    "foto": "2-2.webp",
    "tinggi": 180,
    "tanda": [
     {
      "x": 16.7,
      "y": 65,
      "teks": "Menyalin pesan untuk ditempel sendiri."
     },
     {
      "x": 40.3,
      "y": 65,
      "teks": "Membuka WhatsApp dengan pesan yang sudah terisi."
     },
     {
      "x": 83.3,
      "y": 65,
      "teks": "Pindah ke nama berikutnya."
     }
    ]
   }
  ]
 },
 {
  "judul": "Menandai sudah bayar",
  "isi": "Di tab Transaksi, geser nama ke kiri lalu ketuk Lunas. Setelah itu pilih tanggal yang dibayar. Kalau semuanya dibayar, langsung ketuk tombol Lunas di bawah.",
  "gambar": [
   {
    "nama": "Nama digeser ke kiri",
    "foto": "3-1.webp",
    "tinggi": 230,
    "tanda": [
     {
      "x": 47.9,
      "y": 33,
      "teks": "Menagih orang ini saja."
     },
     {
      "x": 69.5,
      "y": 33,
      "teks": "Menandai sudah bayar."
     }
    ]
   },
   {
    "nama": "Memilih tanggal",
    "foto": "3-2.webp",
    "tinggi": 208,
    "tanda": [
     {
      "x": 71,
      "y": 13.5,
      "teks": "Melepas atau mencentang semua tanggal."
     },
     {
      "x": 7.9,
      "y": 36.5,
      "teks": "Hijau berarti tanggal itu ikut dibayar."
     }
    ]
   }
  ]
 },
 {
  "judul": "Menyiapkan pre-order",
  "isi": "Tab Pre-order menampilkan pesanan untuk satu tanggal. Lihat dulu jumlah porsi yang harus dimasak, lalu centang pesanan yang sudah dikemas.",
  "gambar": [
   {
    "nama": "Bagian atas Pre-order",
    "foto": "4-1.webp",
    "tinggi": 210,
    "tanda": [
     {
      "x": 76.5,
      "y": 6.2,
      "teks": "Hijau berarti orang tua bisa memesan. Ketuk untuk menutup."
     },
     {
      "x": 75.6,
      "y": 71.8,
      "teks": "Jumlah porsi yang harus disiapkan."
     },
     {
      "x": 85.9,
      "y": 71.8,
      "teks": "Mencetak daftar pesanan."
     }
    ]
   },
   {
    "nama": "Satu pesanan",
    "foto": "4-2.webp",
    "tinggi": 140,
    "tanda": [
     {
      "x": 3.3,
      "y": 9.3,
      "teks": "Ketuk kalau pesanan sudah dikemas."
     }
    ]
   }
  ]
 },
 {
  "judul": "Mengatur menu",
  "isi": "Tab Menu berisi semua makanan. Garpu dan keranjang yang berwarna kuning berarti makanan itu sedang dijual. Setelah mengubah garpu, ketuk Simpan.",
  "gambar": [
   {
    "nama": "Satu makanan",
    "foto": "5-1.webp",
    "tinggi": 112,
    "tanda": [
     {
      "x": 7.4,
      "y": 11.6,
      "teks": "Ketuk nama untuk mengubah harga atau ukuran."
     },
     {
      "x": 67.9,
      "y": 11.6,
      "teks": "Bisa dipesan orang tua."
     },
     {
      "x": 79.7,
      "y": 11.6,
      "teks": "Muncul di tab Penjualan."
     }
    ]
   }
  ]
 },
 {
  "judul": "Menu yang ada setiap hari",
  "isi": "Makanan yang selalu dijual cukup ditandai sekali di Menu Tetap. Setelah itu makanannya otomatis ada setiap hari, tanpa perlu Simpan.",
  "gambar": [
   {
    "nama": "Tanda tambah di tab Menu",
    "foto": "6-1.webp",
    "tinggi": 212,
    "tanda": [
     {
      "x": 8.5,
      "y": 25,
      "teks": "Menambahkan makanan yang belum ada."
     },
     {
      "x": 8.5,
      "y": 56.1,
      "teks": "Memilih makanan yang ada setiap hari."
     }
    ]
   },
   {
    "nama": "Menandai Menu Tetap",
    "foto": "6-2.webp",
    "tinggi": 242,
    "tanda": [
     {
      "x": 3.8,
      "y": 31,
      "teks": "Cari nama makanannya."
     },
     {
      "x": 7.9,
      "y": 53.3,
      "teks": "Hijau berarti ada setiap hari."
     }
    ]
   }
  ]
 },
 {
  "judul": "Melihat uang masuk",
  "isi": "Tab Kantin menampilkan uang masuk bulan ini. Usap kartunya untuk melihat bulan lain, atau ketuk untuk membuka rinciannya.",
  "gambar": [
   {
    "nama": "Kartu uang",
    "foto": "7-1.webp",
    "tinggi": 220,
    "tanda": [
     {
      "x": 3.3,
      "y": 5.9,
      "teks": "Ketuk untuk membuka rincian."
     }
    ]
   },
   {
    "nama": "Rincian per hari",
    "foto": "7-2.webp",
    "tinggi": 560,
    "tanda": [
     {
      "x": 3.3,
      "y": 2.3,
      "teks": "Melihat bulan sebelumnya."
     },
     {
      "x": 43.8,
      "y": 26.6,
      "teks": "Ketuk tanggal untuk melihat uang hari itu."
     },
     {
      "x": 3.8,
      "y": 88,
      "teks": "Menyimpan laporan dalam bentuk PDF atau Excel."
     }
    ]
   }
  ]
 },
 {
  "judul": "Pengaturan lain",
  "isi": "Empat tombol di bagian bawah tab Kantin dipakai untuk memperbaiki dan mengatur.",
  "gambar": [
   {
    "nama": "Tombol pengaturan",
    "foto": "8-1.webp",
    "tinggi": 140,
    "tanda": [
     {
      "x": 3.8,
      "y": 9.3,
      "teks": "Memperbaiki nama atau kelas di pesanan."
     },
     {
      "x": 49.7,
      "y": 9.3,
      "teks": "Mengatur jam pengambilan."
     },
     {
      "x": 3.8,
      "y": 43.5,
      "teks": "Mengatur isi pesan tagihan."
     },
     {
      "x": 49.7,
      "y": 43.5,
      "teks": "Mengembalikan pesanan yang terhapus."
     }
    ]
   }
  ]
 }
];
