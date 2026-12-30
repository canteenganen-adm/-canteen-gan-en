import { hitungTepat } from "./tepatWaktu";
import type { IsiMasa } from "./canteenApi";
import type { PickupSchedule } from "../types";

/* PDF laporan bulanan = untuk Mama, DIBACA DI HP. Susunan laporan tahunan (pemilik 30 Des: "data asli dan lengkap", "sudah bayar, belum bayar, performanya dulu", "terlalu gede, hemat"):
   performa dibanding bulan lalu, pembayaran, uang per hari, siapa yang belum bayar, menu, tingkat, cara menghitung. Tabel padat yang mengalir terus, TANPA rata-rata. Data mentah = Excel.
   Huruf tenang seperti ruang chat (pemilik 30 Des: "terlalu gede capek mata, seadanya"): isi 11.5 tipis, judul bagian 13 tebal, uang masuk 24; yang tebal HANYA judul, uang masuk, dan baris Jumlah.
   Halaman selebar layar HP (390) dan setinggi isinya, jadi terbaca tanpa diperbesar. Tanpa tautan ketuk (tidak semua pembaca PDF mendukungnya).
   Hurufnya sama dengan aplikasi (Plus Jakarta Sans): halaman digambar di kanvas memakai huruf yang sudah dimuat aplikasi, lalu tulisan tak terlihat ditaruh di atasnya supaya tetap bisa dicari dan disalin. */

export interface OrangBelum { nama: string; kelas: string; jumlah: number; ditagih: number; /** banyaknya pesanan */ n: number }
interface Jumlah { n: number; uang: number }
export interface BahanPdf {
  judul: string; dibuat: string; arah: string; po: number; pj: number; batal: number;
  bulan: string; bulanLalu: string; /** "1–30 November" bila bulan berjalan */ masaBanding: string;
  bayar: { lunas: Jumlah; ditagih: Jumlah; belum: Jumlah };
  hari: { nama: string; n: number; lunas: number; belum: number }[];
  orang: OrangBelum[];
  /** pelanggan bernama, belanja terbanyak dulu */ teratas: OrangBelum[];
  /** pre-order per waktu ambil; telat = dikemas lewat jam ambilnya */ ambil: { nama: string; n: number; telat: number }[];
  menu: { nama: string; qty: number; nilai: number }[];
  tingkat: { nama: string; n: number; nilai: number }[];
  masa: IsiMasa | null; masaLalu: IsiMasa | null; jadwal: PickupSchedule[]; ambilBawaan: string;
}

const L = 390, M = 24, LK = L - M * 2, KAKI = 40, MAKS = 1460, SKALA = 3, BARIS = 23, PITA = 112, MENU = 15;
const LATAR = "#FFFDF9", KUNING = "#FFE66D", TEKS = "#2A2820", REDUP = "#5F5C4D", GARIS = "#EDE6D8", MERAH = "#A82F24";
const HURUF = '"Plus Jakarta Sans", sans-serif';
const angka = (n: number) => Math.round(n).toLocaleString("id-ID");

interface Gaya { size?: number; tebal?: number; warna?: string; kanan?: boolean }
interface Tulisan { s: string; x: number; y: number; size: number; kanan: boolean }
/** Satu potong isi. `ikut` = jumlah potong sesudahnya yang harus tetap sehalaman (judul tidak boleh sendirian di bawah). */
interface Potong { tinggi: number; ikut?: number; /** selalu mulai di halaman baru */ baru?: boolean; gambar: (y: number) => void }

export async function buatPdf(b: BahanPdf): Promise<Blob> {
  const [{ jsPDF }] = await Promise.all([import("jspdf"), ...[500, 600, 700, 800].map((w) => document.fonts.load(`${w} 20px "Plus Jakarta Sans"`).catch(() => null))]);
  const kanvas = document.createElement("canvas"), c = kanvas.getContext("2d")!;
  let tulisan: Tulisan[] = [];
  const pakai = (o: Gaya) => { c.font = `${o.tebal ?? 500} ${o.size ?? 11.5}px ${HURUF}`; };
  const lebar = (s: string, o: Gaya = {}) => { pakai(o); return c.measureText(s).width; };
  const txt = (s: string, x: number, y: number, o: Gaya = {}) => { pakai(o); c.fillStyle = o.warna ?? TEKS; c.textAlign = o.kanan ? "right" : "left"; c.fillText(s, x, y); tulisan.push({ s, x, y, size: o.size ?? 11.5, kanan: !!o.kanan }); };
  const muat = (s: string, maks: number, o: Gaya = {}) => { if (lebar(s, o) <= maks) return s; let n = s.length; while (n > 1 && lebar(`${s.slice(0, n).trimEnd()}…`, o) > maks) n--; return `${s.slice(0, n).trimEnd()}…`; };
  const pas = (s: string, maks: number, size: number, tebal = 800) => { while (size > 16 && lebar(s, { size, tebal }) > maks) size--; return size; };
  const garis = (y: number, warna = GARIS) => { c.fillStyle = warna; c.fillRect(M, y, LK, 0.7); };

  const isi: Potong[] = [], KANAN = L - M;
  /** Tabel padat: judul bagian sebaris dengan nama kolom, isi, lalu baris jumlah yang tebal. `jarak` = lebar tempat tiap kolom angka. Tabel pendek tidak dipotong ke halaman lain. */
  interface Baris { nama: string; ket?: string; sel: string[]; merah?: number }
  const tabel = (judul: string, kolom: string[], jarak: number[], baris: Baris[], total?: string[], baru = false) => {
    const x = (i: number) => KANAN - jarak.slice(i + 1).reduce((n, j) => n + j, 0), ruang = LK - jarak.reduce((n, j) => n + j, 0);
    isi.push({ tinggi: 54, ikut: baris.length <= 20 ? baris.length + (total ? 1 : 0) : 3, baru, gambar: (y) => {
      txt(judul, M, y + 44, { size: 13, tebal: 700 }); kolom.forEach((k, i) => txt(k, x(i), y + 44, { size: 10, warna: REDUP, kanan: true })); garis(y + 53, TEKS);
    } });
    baris.forEach((r, k) => isi.push({ tinggi: BARIS, gambar: (y) => {
      if (k) garis(y);
      const ket = r.ket ? ` ${r.ket}` : "", nama = muat(r.nama, ruang - lebar(ket)); txt(nama, M, y + 15.5); if (ket) txt(ket, M + lebar(nama), y + 15.5, { warna: REDUP });
      r.sel.forEach((s, i) => txt(s, x(i), y + 15.5, { kanan: true, warna: r.merah === i && s !== "-" ? MERAH : TEKS }));
    } }));
    if (total) isi.push({ tinggi: BARIS + 3, gambar: (y) => { garis(y, TEKS); txt("Jumlah", M, y + 17, { tebal: 700 }); total.forEach((s, i) => txt(s, x(i), y + 17, { kanan: true, tebal: 700 })); } });
  };
  const ada = (n: number) => (n ? angka(n) : "-");
  const jumlah = <X,>(xs: X[], f: (x: X) => number) => xs.reduce((n, x) => n + f(x), 0);

  /* 1. Performa: bulan ini dibanding bulan lalu */
  const per = (n?: number | null, s?: number) => (n == null || !s ? "-" : `${angka(n)}/${angka(s)}`);
  const tepat = (m: IsiMasa | null) => { const t = m && hitungTepat(m.kemas, b.jadwal, b.ambilBawaan); return per(t?.[0], t?.[1]); };
  const banding = (nama: string, f: (m: IsiMasa) => string, kini?: string): Baris => ({ nama, sel: [b.masaLalu ? f(b.masaLalu) : "-", kini ?? (b.masa ? f(b.masa) : "-")] });
  tabel("Performa", [b.bulanLalu, b.bulan], [84, 84], [
    banding("Uang masuk", (m) => angka(m.po + m.pj), angka(b.po + b.pj)), banding("Pre-order", (m) => angka(m.po), angka(b.po)), banding("Penjualan", (m) => angka(m.pj), angka(b.pj)),
    banding("Pelanggan", (m) => ada(m.orang)), banding("Pelanggan kembali", (m) => per(m.pernah, m.orang)), banding("Dikemas tepat waktu", tepat),
  ]);

  /* 2. Pembayaran */
  const { lunas, ditagih, belum } = b.bayar, bayar = (nama: string, j: Jumlah, merah?: number): Baris => ({ nama, sel: [ada(j.n), ada(j.uang)], merah });
  tabel("Pembayaran", ["Pesanan", "Uang"], [84, 84], [bayar("Sudah bayar", lunas), bayar("Sudah ditagih", ditagih), bayar("Belum ditagih", belum, 1)], [angka(lunas.n + ditagih.n + belum.n), angka(lunas.uang + ditagih.uang + belum.uang)]);

  /* 3. Uang per hari */
  tabel("Per hari", ["Pesanan", "Sudah bayar", "Belum bayar"], [58, 86, 82], b.hari.map((h) => ({ nama: h.nama, sel: [ada(h.n), ada(h.lunas), ada(h.belum)], merah: 2 })), [jumlah(b.hari, (h) => h.n), jumlah(b.hari, (h) => h.lunas), jumlah(b.hari, (h) => h.belum)].map(angka));

  /* 4. Halaman kedua: Belum bayar, satu baris per orang */
  if (b.orang.length) tabel("Belum bayar", ["Sudah ditagih", "Belum ditagih"], [84, 84], b.orang.map((o) => ({ nama: o.nama, ket: o.kelas, sel: [ada(o.ditagih), ada(o.jumlah - o.ditagih)], merah: 1 })), [angka(ditagih.uang), angka(belum.uang)], true);

  /* 5. Waktu ambil dan pelanggan teratas */
  if (b.ambil.length) tabel("Waktu ambil", ["Pesanan", "Telat dikemas"], [84, 84], b.ambil.map((x) => ({ nama: x.nama, sel: [angka(x.n), ada(x.telat)] })), undefined, !b.orang.length);
  if (b.teratas.length) tabel("Pelanggan teratas", ["Pesanan", "Uang"], [84, 84], b.teratas.map((o) => ({ nama: o.nama, ket: o.kelas, sel: [angka(o.n), angka(o.jumlah)] })));

  /* 6. Menu dan tingkat */
  const lain = b.menu.slice(MENU), menu = [...b.menu.slice(0, MENU), ...(lain.length ? [{ nama: `${lain.length} menu lain`, qty: jumlah(lain, (m) => m.qty), nilai: jumlah(lain, (m) => m.nilai) }] : [])];
  if (menu.length) tabel("Menu", ["Porsi", "Uang"], [84, 84], menu.map((m) => ({ nama: m.nama, sel: [angka(m.qty), angka(m.nilai)] })), [angka(jumlah(menu, (m) => m.qty)), angka(jumlah(menu, (m) => m.nilai))]);
  if (b.tingkat.length) tabel("Tingkat", ["Pesanan", "Uang"], [84, 84], b.tingkat.map((x) => ({ nama: x.nama, sel: [angka(x.n), angka(x.nilai)] })));

  /* 7. Cara menghitung */
  const catatan = [
    "Uang masuk = pesanan yang sudah dibayar, menurut tanggal pesannya.",
    "Pelanggan kembali = sudah pernah pesan dalam 30 hari sebelumnya.",
    ...(b.masaBanding ? [`${b.bulanLalu} dihitung ${b.masaBanding}, supaya sebanding.`] : []),
    ...(b.batal ? [`${b.batal} pesanan batal tidak dihitung.`] : []),
  ].flatMap((s) => { const o = { size: 10 }, hasil: string[] = []; let brs = ""; for (const k of s.split(" ")) { if (brs && lebar(`${brs} ${k}`, o) > LK) { hasil.push(brs); brs = k; } else brs = brs ? `${brs} ${k}` : k; } return [...hasil, brs]; });
  isi.push({ tinggi: 20 + catatan.length * 15, gambar: (y) => catatan.forEach((s, i) => txt(s, M, y + 32 + i * 15, { size: 10, warna: REDUP })) });

  /* Bagi ke halaman. Sesudah halaman 1, isinya dibagi rata: batas tinggi dinaikkan sedikit demi sedikit sampai jumlah halamannya sesedikit mungkin, supaya tidak ada halaman terakhir yang hampir kosong. */
  const bagi = (maks: number) => {
    const hal: { tinggi: number; isi: { p: Potong; y: number }[] }[] = [{ tinggi: PITA, isi: [] }];
    isi.forEach((p, i) => {
      let h = hal[hal.length - 1];
      const perlu = isi.slice(i, i + 1 + (p.ikut ?? 0)).reduce((n, q) => n + q.tinggi, 0);
      if (p.baru || h.tinggi + perlu > (hal.length === 1 ? Math.max(maks, MAKS) : maks)) { h = { tinggi: p.ikut ? 0 : 20, isi: [] }; hal.push(h); }
      h.isi.push({ p, y: h.tinggi }); h.tinggi += p.tinggi;
    });
    return hal;
  };
  const awal2 = isi.findIndex((p) => p.baru), sisa = awal2 < 0 ? 0 : isi.slice(awal2).reduce((n, p) => n + p.tinggi, 0), target = 1 + Math.ceil(sisa / MAKS);
  let maks = awal2 < 0 ? MAKS : Math.ceil(sisa / Math.max(1, target - 1)), halaman = bagi(maks);
  while (awal2 >= 0 && halaman.length > target && maks < MAKS + 300) halaman = bagi((maks += 20));

  const doc = new jsPDF({ unit: "pt", format: [L, halaman[0].tinggi + KAKI], compress: true });
  halaman.forEach((h, i) => {
    const T = h.tinggi + KAKI;
    if (i) doc.addPage([L, T], T >= L ? "portrait" : "landscape");
    kanvas.width = L * SKALA; kanvas.height = Math.ceil(T * SKALA); c.setTransform(SKALA, 0, 0, SKALA, 0, 0); c.textBaseline = "alphabetic"; tulisan = [];
    c.fillStyle = LATAR; c.fillRect(0, 0, L, T + 1);
    if (!i) {
      c.fillStyle = KUNING; c.fillRect(0, 0, L, PITA);
      txt(`Laporan ${b.judul}`, M, 28, { size: 10 }); txt("Canteen Gan En", KANAN, 28, { size: 10, kanan: true });
      const uang = `Rp${angka(b.po + b.pj)}`; txt("Uang masuk", M, 54); txt(uang, M, 79, { size: pas(uang, LK, 24), tebal: 700 }); if (b.arah) txt(b.arah, M, 97);
    }
    for (const x of h.isi) x.p.gambar(x.y);
    txt(i ? b.judul : `Dibuat ${b.dibuat}`, M, T - 16, { size: 9.5, warna: REDUP }); txt(`${i + 1}/${halaman.length}`, KANAN, T - 16, { size: 9.5, warna: REDUP, kanan: true });
    doc.addImage(kanvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, L, T);
    for (const t of tulisan) { doc.setFontSize(t.size); doc.text(t.s, t.x, t.y, { align: t.kanan ? "right" : "left", renderingMode: "invisible" }); }
  });
  kanvas.width = kanvas.height = 0; // lepaskan memori (iPhone lama)
  return doc.output("blob");
}
