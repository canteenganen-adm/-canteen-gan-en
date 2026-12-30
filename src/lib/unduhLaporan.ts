import { rupiah, toTitleCase } from "./format";
import { fetchIsiMasa, fetchTransactionsMonth, fetchMasukBulan } from "./canteenApi";
import { fetchCatatanBulan, type Catatan } from "./catatan";
import { JENIS_PANJANG, isiCatatan, ringkas } from "./bacaCatatan";
import { bacaNamaCatatan } from "./siapa";
import { hitungTepat, jamAmbil, telatDikemas } from "./tepatWaktu";
import { labelHariTgl } from "./pekan";
import type { OrangBelum } from "./laporanPdf";
import type { PickupSchedule, Transaction } from "../types";

/* Berkas laporan bulanan. Hanya MEMBACA. PDF = untuk Mama, dibaca di HP (laporanPdf.ts). Excel = untuk pemilik melacak satu per satu, sekaligus cadangan lengkap. Angka keduanya dari sini. */

const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const HARI = ["Min","Sen","Sel","Rab","Kam","Jum","Sab"];
const BLN_PENDEK = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

/* Tanggal kejadian selalu dalam waktu kantin (WIB), bukan zona HP/laptop pengunduh. */
const wibTanggal = (iso: string) => new Date(new Date(iso).getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
const tglPendek = (ymd: string) => { const [, m, d] = ymd.split("-").map(Number); return `${d} ${BLN_PENDEK[m - 1]}`; };
const hariApa = (ymd: string) => HARI[new Date(`${ymd}T00:00:00Z`).getUTCDay()];

type Status = "Lunas" | "Sudah ditagih" | "Belum ditagih" | "Dibatalkan";
const statusOf = (tx: Transaction): Status => (tx.cancelledAt ? "Dibatalkan" : tx.paid ? "Lunas" : tx.billedAt ? "Sudah ditagih" : "Belum ditagih");
const itemLabel = (i: { name: string; variant?: string | null }) => toTitleCase((i.variant ? `${i.name} (${i.variant})` : i.name).trim().replace(/ +/g, " "));
const kelasPendek = (k?: string | null) => (k ?? "").trim().replace(/^(SD|SMP|SMA) (?=\d)/, "");

interface HariUang { n: number; po: number; pj: number; belum: number }
type Orang = OrangBelum & { wa: string; tgl: string[] };

/** Semua angka laporan dari transaksi sebulan. Dibatalkan tidak dihitung. */
function hitung(txs: Transaction[]) {
  const hari = new Map<string, HariUang>(), menu = new Map<string, { qty: number; nilai: number }>(), tingkat = new Map<string, { n: number; nilai: number }>();
  let po = 0, pj = 0, batal = 0;
  for (const tx of txs) {
    const st = statusOf(tx);
    if (st === "Dibatalkan") { batal++; continue; }
    const d = wibTanggal(tx.createdAt), h = hari.get(d) ?? { n: 0, po: 0, pj: 0, belum: 0 };
    h.n++;
    if (st !== "Lunas") h.belum += tx.total;
    else if (tx.source === "preorder") { h.po += tx.total; po += tx.total; } else { h.pj += tx.total; pj += tx.total; }
    hari.set(d, h);
    for (const it of tx.items) { const k = itemLabel(it), m = menu.get(k) ?? { qty: 0, nilai: 0 }; m.qty += it.qty; m.nilai += it.qty * it.price; menu.set(k, m); }
    const tk = tx.customer.tingkat || (tx.source === "penjualan" ? "Penjualan langsung" : "Lainnya"), g = tingkat.get(tk) ?? { n: 0, nilai: 0 };
    g.n++; g.nilai += tx.total; tingkat.set(tk, g);
  }
  return {
    po, pj, batal, hari: [...hari].sort((a, b) => (a[0] < b[0] ? -1 : 1)),
    menu: [...menu].map(([nama, m]) => ({ nama, ...m })).sort((a, b) => b.qty - a.qty || b.nilai - a.nilai),
    tingkat: [...tingkat].map(([nama, v]) => ({ nama, ...v })).sort((a, b) => b.nilai - a.nilai),
  };
}

/** Yang belum bayar, satu baris per orang (nama + kelas), terbesar dulu. Yang tanpa nama dijadikan satu, supaya jumlahnya sama dengan kartu uang. */
function orangBelum(txs: Transaction[]): Orang[] {
  const m = new Map<string, Orang>();
  for (const tx of txs) {
    const nama = toTitleCase((tx.customer.nama ?? "").replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim()) || "Tanpa nama", kelas = kelasPendek(tx.customer.kelas), d = wibTanggal(tx.createdAt);
    const k = `${nama.toLowerCase()}|${kelas.toLowerCase()}`, o = m.get(k) ?? { nama, kelas, jumlah: 0, n: 0, wa: "", tgl: [], ditagih: 0 };
    o.jumlah += tx.total; o.n++; if (tx.billedAt) o.ditagih += tx.total;
    if (!o.tgl.includes(d)) o.tgl.push(d);
    if (!o.wa && tx.customer.wa) o.wa = tx.customer.wa;
    m.set(k, o);
  }
  for (const o of m.values()) o.tgl.sort();
  return [...m.values()].sort((a, b) => b.jumlah - a.jumlah);
}

/** Data terbaru satu bulan. Bulan berjalan dibandingkan dengan tanggal yang sama bulan lalu (sama dengan kartu uang). */
async function bahan(year: number, month: number) {
  const now = new Date(Date.now() + 7 * 3_600_000), berjalan = year === now.getUTCFullYear() && month === now.getUTCMonth(), pm = (month + 11) % 12;
  const bln = `${year}-${String(month + 1).padStart(2, "0")}`, akhir = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const py = month === 0 ? year - 1 : year, blnLalu = `${py}-${String(pm + 1).padStart(2, "0")}`, akhirLalu = new Date(Date.UTC(py, pm + 1, 0)).getUTCDate(), sampai = berjalan ? Math.min(now.getUTCDate(), akhirLalu) : akhirLalu;
  const [txs, lalu, masa, masaLalu] = await Promise.all([
    fetchTransactionsMonth(year, month),
    fetchMasukBulan(py, pm, berjalan ? now.getUTCDate() : undefined).catch(() => null),
    fetchIsiMasa(`${bln}-01`, `${bln}-${akhir}`).catch(() => null),
    fetchIsiMasa(`${blnLalu}-01`, `${blnLalu}-${String(sampai).padStart(2, "0")}`).catch(() => null),
  ]);
  const h = hitung(txs), persen = lalu && lalu.masuk > 0 ? Math.round(((h.po + h.pj - lalu.masuk) / lalu.masuk) * 100) : null;
  return {
    txs, h, masa, masaLalu, bulanLalu: BULAN[pm], masaBanding: sampai < akhirLalu ? `sampai tanggal ${sampai}` : "", judul: `${BULAN[month]} ${year}`, dibuat: `${now.getUTCDate()} ${BULAN[now.getUTCMonth()]} ${now.getUTCFullYear()}`,
    arah: persen == null ? "" : persen === 0 ? `Sama dengan ${BULAN[pm]}` : `${persen > 0 ? "Naik" : "Turun"} ${Math.abs(persen)}% dari ${BULAN[pm]}`,
    belum: txs.filter((tx) => statusOf(tx) === "Belum ditagih"), ditagih: txs.filter((tx) => statusOf(tx) === "Sudah ditagih"),
  };
}

function unduhBlob(blob: Blob, nama: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nama;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Unduh PDF satu bulan (bentuknya di laporanPdf.ts). month = 0–11. */
export async function unduhPdfBulan(year: number, month: number, jadwal: PickupSchedule[], ambilBawaan: string) {
  const [b, { buatPdf }] = await Promise.all([bahan(year, month), import("./laporanPdf")]);
  /* Pre-order per waktu ambil, urut seperti di Pengaturan */
  const ambil = new Map<string, { nama: string; n: number; telat: number }>(jadwal.map((j) => [j.name, { nama: j.name, n: 0, telat: 0 }]));
  for (const tx of b.txs) {
    if (tx.source !== "preorder" || tx.cancelledAt) continue;
    const nama = tx.waktuAmbil || ambilBawaan || "Tanpa waktu", a = ambil.get(nama) ?? { nama, n: 0, telat: 0 }, jam = jamAmbil(jadwal, nama, tx.customer.tingkat ?? "");
    a.n++; if (jam && tx.packed && tx.packedAt && tx.serviceDate && telatDikemas(tx.packedAt, tx.serviceDate, jam)) a.telat++;
    ambil.set(nama, a);
  }
  const jml = (xs: Transaction[]) => ({ n: xs.length, uang: xs.reduce((a, x) => a + x.total, 0) });
  const blob = await buatPdf({
    judul: b.judul, dibuat: b.dibuat, arah: b.arah, po: b.h.po, pj: b.h.pj, batal: b.h.batal, bulan: BULAN[month], bulanLalu: b.bulanLalu, masaBanding: b.masaBanding,
    bayar: { lunas: jml(b.txs.filter((tx) => statusOf(tx) === "Lunas")), ditagih: jml(b.ditagih), belum: jml(b.belum) },
    hari: b.h.hari.map(([d, x]) => ({ nama: labelHariTgl(d), n: x.n, lunas: x.po + x.pj, belum: x.belum })),
    orang: orangBelum([...b.belum, ...b.ditagih]), teratas: orangBelum(b.txs.filter((tx) => !tx.cancelledAt && tx.customer.nama?.trim())).slice(0, 10), ambil: [...ambil.values()].filter((a) => a.n), menu: b.h.menu, tingkat: b.h.tingkat, masa: b.masa, masaLalu: b.masaLalu, jadwal, ambilBawaan,
  });
  unduhBlob(blob, `Laporan Gan En ${b.judul}.pdf`);
}

/* ================= Excel =================
   Tampilan (pemilik 29 Des malam): tenang, sama dengan aplikasi. Tiap lembar: pita kuning muda berisi judul + jumlahnya, lalu nama kolom yang bisa DISARING, lalu isi berlatar putih
   dengan garis tipis. Tidak ada kotak hijau/merah; status cukup warna tulisan. Tanggal dan jam = nilai Excel asli supaya bisa diurutkan dan disaring. */

const TEKS = "#2A2820", REDUP = "#5F5C4D", PITA = "#FBEFC0", KOLOM = "#F1EBE0", GARIS = "#E8E0D2", MERAH = "#A82F24", HIJAU = "#2F6B34";
type Sel = Record<string, unknown> | null;
interface Lajur { nama: string; lebar: number; kanan?: boolean; jumlah?: number }

/** Nilai waktu Excel (hari sejak 30 Des 1899) dalam WIB. */
const serial = (iso: string) => (new Date(iso).getTime() + 7 * 3_600_000) / 86_400_000 + 25569;
const serialTgl = (ymd: string) => Date.parse(`${ymd}T00:00:00Z`) / 86_400_000 + 25569;

const dasar = { textColor: TEKS, alignVertical: "center", bottomBorderColor: GARIS, bottomBorderStyle: "thin" };
const teks = (v: string | null | undefined, x: object = {}): Sel => ({ ...dasar, value: v || undefined, ...x });
const nilai = (v: number | null | undefined, format = "#,##0", x: object = {}): Sel => (v == null ? teks("", x) : { ...dasar, value: v, type: Number, format, align: "right", indent: 2, ...x });
const tanggal = (v: number | null) => nilai(v, "dd/mm/yyyy", { align: "left", indent: 0 });
const waktu = (iso?: string | null) => nilai(iso ? serial(iso) : null, "dd/mm/yyyy hh:mm:ss", { align: "left", indent: 0 });
const TEBAL = { fontWeight: "bold" };

/** Angka diberi jarak kanan 2 supaya judul kolomnya tidak tertutup tombol saring dan tidak menempel ke kolom berikutnya. */
/** Satu lembar data: pita judul, nama kolom, isi. `tinggi` = jumlah baris tulisan di tiap baris (bawaan 1). */
function lembar(nama: string, lajur: Lajur[], isi: Sel[][], kosong: string, tinggi: (i: number) => number = () => 1) {
  const pita = { backgroundColor: PITA, textColor: TEKS, alignVertical: "center", fontWeight: "bold", height: 44 };
  return {
    sheet: nama, columns: lajur.map((l) => ({ width: l.lebar })), stickyRowsCount: 2, stickyColumnsCount: 1, showGridLines: false,
    saring: isi.length ? `A2:${String.fromCharCode(64 + lajur.length)}${isi.length + 2}` : "",
    data: [
      lajur.map((l, i) => (i === 0 ? { ...pita, value: nama, fontSize: 18 } : l.jumlah == null ? { ...pita } : { ...pita, value: l.jumlah, type: Number, format: "#,##0", align: "right", indent: 2, fontSize: 14 })),
      lajur.map((l) => ({ value: l.nama, fontWeight: "bold", textColor: REDUP, backgroundColor: KOLOM, alignVertical: "center", align: l.kanan ? "right" : "left", ...(l.kanan ? { indent: 2 } : {}), height: 30 })),
      ...(isi.length ? isi.map((b, i) => [{ ...b[0], height: Math.max(28, tinggi(i) * 17 + 12) }, ...b.slice(1)]) : [[teks(kosong, { height: 34 })]]),
    ],
  };
}

/** Tombol saring di nama kolom + kertas melebar pas satu halaman kalau dicetak (pustakanya belum punya, jadi disisipkan ke XML). */
const saringDanCetak = {
  files: { transform: { "xl/worksheets/sheet{id}.xml": { transform: (xml: string, o: { saring?: string }) => {
    let x = o.saring ? xml.replace("</sheetData>", `</sheetData><autoFilter ref="${o.saring}"/>`) : xml;
    if (!/<sheetPr[ >/]/.test(x)) x = x.replace(/(<worksheet[^>]*>)/, '$1<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>');
    if (!/<pageSetup /.test(x)) { const atur = `<pageSetup paperSize="9" orientation="${o.saring ? "landscape" : "portrait"}" fitToWidth="1" fitToHeight="0"/>`; x = /<pageMargins[^>]*\/>/.test(x) ? x.replace(/(<pageMargins[^>]*\/>)/, `$1${atur}`) : x.replace("</worksheet>", `${atur}</worksheet>`); }
    return x;
  } } } },
};

/** Unduh Excel lengkap satu bulan. month = 0–11. */
export async function unduhExcelBulan(year: number, month: number, jadwal: PickupSchedule[], ambilBawaan: string) {
  const [b, log, { default: writeExcelFile }] = await Promise.all([bahan(year, month), fetchCatatanBulan(year, month).catch(() => null), import("write-excel-file/universal")]);
  const { h, txs } = b, jumlah = (xs: number[]) => xs.reduce((a, x) => a + x, 0), uang = (xs: Transaction[]) => jumlah(xs.map((x) => x.total));
  const orang = orangBelum([...b.belum, ...b.ditagih]), nOrang = (xs: Transaction[]) => (xs.length ? `${orangBelum(xs).length} orang` : "");

  /* Ringkasan: isinya sama dengan halaman pertama PDF */
  const kuning = { backgroundColor: PITA, textColor: TEKS, alignVertical: "center" }, tepat = b.masa && hitungTepat(b.masa.kemas, jadwal, ambilBawaan);
  const per = (n?: number | null, s?: number) => (n == null || !s ? "-" : `${n}/${s}`);
  const penuh = (value: string | number | undefined, x: object = {}) => [{ ...kuning, value, columnSpan: 3, indent: 1, ...x }, null, null];
  const baris = (nama: string, ket: string, v: number | string) => [teks(nama, { height: 32, indent: 1, fontSize: 13 }), teks(ket, { textColor: REDUP, fontSize: 13 }), typeof v === "number" ? nilai(v, "#,##0", { ...TEBAL, fontSize: 13, indent: 1 }) : teks(v, { ...TEBAL, align: "right", fontSize: 13, indent: 1 })];
  const ringkasan = [
    penuh("Laporan Kantin", { fontSize: 22, fontWeight: "bold", height: 50, alignVertical: "bottom" }), penuh(b.judul, { fontSize: 13, textColor: REDUP, height: 26 }),
    penuh("Uang masuk", { textColor: REDUP, height: 34, alignVertical: "bottom" }), penuh(h.po + h.pj, { type: Number, format: '"Rp"#,##0', align: "left", fontSize: 30, fontWeight: "bold", height: 48 }), penuh(b.arah || undefined, { textColor: REDUP, height: 34, alignVertical: "top" }),
    [],
    baris("Pre-order", "", h.po), baris("Penjualan", "", h.pj),
    [],
    baris("Belum ditagih", nOrang(b.belum), uang(b.belum)), baris("Sudah ditagih", nOrang(b.ditagih), uang(b.ditagih)),
    [],
    baris("Dikemas tepat waktu", "", per(tepat?.[0], tepat?.[1])), baris("Pelanggan kembali", "", per(b.masa?.pernah, b.masa?.orang)), baris("Pesanan batal", "tidak dihitung", h.batal),
    [],
    ...h.tingkat.map((x) => baris(x.nama, `${x.n} pesanan`, x.nilai)),
  ];

  const belumBayar = lembar("Belum Bayar", [
    { nama: "Nama", lebar: 42 }, { nama: "Kelas", lebar: 11 }, { nama: "WhatsApp", lebar: 18 }, { nama: "Belum ditagih", lebar: 18, kanan: true, jumlah: uang(b.belum) }, { nama: "Sudah ditagih", lebar: 18, kanan: true, jumlah: uang(b.ditagih) },
    { nama: "Total", lebar: 17, kanan: true, jumlah: uang(b.belum) + uang(b.ditagih) }, { nama: "Sejak", lebar: 15 }, { nama: "Tanggal pesanan", lebar: 46 },
  ], orang.map((o) => [teks(o.nama, TEBAL), teks(o.kelas), teks(o.wa), nilai(o.jumlah - o.ditagih || null), nilai(o.ditagih || null), nilai(o.jumlah, "#,##0", { ...TEBAL, textColor: MERAH }), tanggal(serialTgl(o.tgl[0])), teks(o.tgl.map(tglPendek).join(", "), { wrap: true })]),
  "Semua sudah bayar.", (i) => Math.ceil(orang[i].tgl.map(tglPendek).join(", ").length / 42));

  const perHari = lembar("Per Hari", [
    { nama: "Tanggal", lebar: 17 }, { nama: "Hari", lebar: 10 }, { nama: "Pesanan", lebar: 14, kanan: true, jumlah: jumlah(h.hari.map(([, x]) => x.n)) }, { nama: "Pre-order", lebar: 17, kanan: true, jumlah: h.po }, { nama: "Penjualan", lebar: 17, kanan: true, jumlah: h.pj },
    { nama: "Uang masuk", lebar: 18, kanan: true, jumlah: h.po + h.pj }, { nama: "Belum bayar", lebar: 18, kanan: true, jumlah: jumlah(h.hari.map(([, x]) => x.belum)) },
  ], h.hari.map(([d, x]) => [tanggal(serialTgl(d)), teks(hariApa(d)), nilai(x.n), nilai(x.po), nilai(x.pj), nilai(x.po + x.pj, "#,##0", TEBAL), nilai(x.belum || null, "#,##0", { textColor: MERAH })]), "Belum ada pesanan.");

  const menu = lembar("Menu", [{ nama: "Nama", lebar: 46 }, { nama: "Porsi", lebar: 14, kanan: true, jumlah: jumlah(h.menu.map((m) => m.qty)) }, { nama: "Uang", lebar: 18, kanan: true, jumlah: jumlah(h.menu.map((m) => m.nilai)) }],
    h.menu.map((m) => [teks(m.nama), nilai(m.qty, "#,##0", TEBAL), nilai(m.nilai)]), "Belum ada pesanan.");

  /* Transaksi: yang sering dicari di kiri, jam-jam lengkap di kanan */
  const warna: Record<Status, object> = { Lunas: { textColor: HIJAU }, "Sudah ditagih": { textColor: TEKS }, "Belum ditagih": { textColor: MERAH }, Dibatalkan: { textColor: REDUP } };
  const transaksi = lembar("Transaksi", [
    { nama: "Nama", lebar: 42 }, { nama: "Kelas", lebar: 11 }, { nama: "Tanggal", lebar: 15 }, { nama: "Isi pesanan", lebar: 44 }, { nama: "Total", lebar: 17, kanan: true, jumlah: h.po + h.pj + uang(b.belum) + uang(b.ditagih) }, { nama: "Status", lebar: 18 }, { nama: "Dari", lebar: 14 }, { nama: "Waktu ambil", lebar: 18 }, { nama: "Untuk tanggal", lebar: 18 },
    { nama: "Masuk", lebar: 23 }, { nama: "Dikemas", lebar: 23 }, { nama: "Ditagih", lebar: 23 }, { nama: "Lunas", lebar: 23 }, { nama: "Dibatalkan", lebar: 23 }, { nama: "WhatsApp", lebar: 18 }, { nama: "Tingkat", lebar: 17 }, { nama: "No. pesanan", lebar: 18 },
  ], txs.map((tx) => {
    const st = statusOf(tx), coret = st === "Dibatalkan" ? { textColor: REDUP, textDecoration: { strikethrough: true } } : {};
    return [
      teks(tx.customer.nama || "Tanpa nama", TEBAL), teks(kelasPendek(tx.customer.kelas)), tanggal(serialTgl(wibTanggal(tx.createdAt))), teks(tx.items.map((it) => `${it.qty}x ${itemLabel(it)}`).join("\n"), { wrap: true, ...coret }), nilai(tx.total, "#,##0", { ...TEBAL, ...coret }),
      teks(st, warna[st]), teks(tx.source === "preorder" ? "Pre-order" : "Penjualan"), teks(tx.waktuAmbil), tanggal(tx.serviceDate ? serialTgl(tx.serviceDate) : null),
      waktu(tx.createdAt), waktu(tx.packed ? tx.packedAt : null), waktu(tx.billedAt), waktu(tx.paid ? tx.paidAt : null), waktu(tx.cancelledAt), teks(tx.customer.wa), teks(tx.customer.tingkat), teks(tx.orderNo),
    ];
  }), "Belum ada pesanan.", (i) => txs[i].items.length);

  /* Barang: data mentah, satu baris = satu makanan di satu pesanan, supaya bisa dihitung dan disaring sendiri */
  const mentah = txs.flatMap((tx) => tx.items.map((it) => ({ tx, it, st: statusOf(tx) }))), sah = mentah.filter((x) => x.st !== "Dibatalkan");
  const barang = lembar("Barang", [
    { nama: "Makanan", lebar: 40 }, { nama: "Ukuran", lebar: 13 }, { nama: "Porsi", lebar: 13, kanan: true, jumlah: jumlah(sah.map((x) => x.it.qty)) }, { nama: "Harga", lebar: 15, kanan: true }, { nama: "Jumlah", lebar: 18, kanan: true, jumlah: jumlah(sah.map((x) => x.it.qty * x.it.price)) },
    { nama: "Tanggal", lebar: 15 }, { nama: "Nama", lebar: 42 }, { nama: "Kelas", lebar: 11 }, { nama: "Tingkat", lebar: 17 }, { nama: "Status", lebar: 18 }, { nama: "Dari", lebar: 14 }, { nama: "No. pesanan", lebar: 18 },
  ], mentah.map(({ tx, it, st }) => [teks(toTitleCase(it.name.trim().replace(/ +/g, " ")), TEBAL), teks(it.variant), nilai(it.qty), nilai(it.price), nilai(it.qty * it.price, "#,##0", TEBAL), tanggal(serialTgl(wibTanggal(tx.createdAt))), teks(tx.customer.nama || "Tanpa nama"), teks(kelasPendek(tx.customer.kelas)), teks(tx.customer.tingkat), teks(st, warna[st]), teks(tx.source === "preorder" ? "Pre-order" : "Penjualan"), teks(tx.orderNo)]), "Belum ada pesanan.");

  /* Pelanggan: satu baris per orang bernama, yang paling banyak belanja dulu */
  const langganan = new Map<string, Transaction[]>();
  for (const tx of txs) { const n = (tx.customer.nama ?? "").trim(); if (!n || tx.cancelledAt) continue; const k = `${n.toLowerCase()}|${kelasPendek(tx.customer.kelas).toLowerCase()}`; langganan.set(k, [...(langganan.get(k) ?? []), tx]); }
  const daftar = [...langganan.values()].map((xs) => ({ o: orangBelum(xs)[0], n: xs.length, lunas: uang(xs.filter((x) => x.paid)), tingkat: xs.find((x) => x.customer.tingkat)?.customer.tingkat })).sort((a, c) => c.o.jumlah - a.o.jumlah);
  const pelanggan = lembar("Pelanggan", [
    { nama: "Nama", lebar: 42 }, { nama: "Kelas", lebar: 11 }, { nama: "Tingkat", lebar: 17 }, { nama: "Pesanan", lebar: 14, kanan: true, jumlah: jumlah(daftar.map((x) => x.n)) }, { nama: "Total", lebar: 18, kanan: true, jumlah: jumlah(daftar.map((x) => x.o.jumlah)) },
    { nama: "Lunas", lebar: 18, kanan: true, jumlah: jumlah(daftar.map((x) => x.lunas)) }, { nama: "Belum bayar", lebar: 18, kanan: true, jumlah: jumlah(daftar.map((x) => x.o.jumlah - x.lunas)) }, { nama: "Pertama pesan", lebar: 18 }, { nama: "Terakhir pesan", lebar: 18 }, { nama: "WhatsApp", lebar: 18 },
  ], daftar.map(({ o, n, lunas, tingkat }) => [teks(o.nama, TEBAL), teks(o.kelas), teks(tingkat), nilai(n), nilai(o.jumlah, "#,##0", TEBAL), nilai(lunas || null), nilai(o.jumlah - lunas || null, "#,##0", { textColor: MERAH }), tanggal(serialTgl(o.tgl[0])), tanggal(serialTgl(o.tgl[o.tgl.length - 1])), teks(o.wa)]), "Belum ada pelanggan bernama.");

  /* Catatan: SEMUA kejadian sebulan sampai detiknya (pemilik 29 Des: cadangan untuk Mama; jangan dihapus) */
  const kejadian = (log ?? []).map((c: Catatan) => {
    const [jenis, tambahan] = ringkas(c), masuk = c.tabel === "login";
    const ubah = isiCatatan(c).filter(([a]) => !/^(Ditagih|Dibatalkan|Tong Sampah|Jam lunas)$/.test(a)).map(([a, dulu, kini]) => `${a}: ${dulu ? `${dulu} → ` : ""}${kini}`).join("\n") || tambahan;
    const siapa = masuk ? "" : (c.ket ?? "").replace(/Rp(\d+)/g, (_, n) => rupiah(Number(n))).replace(/ · preorder$/, " · Pre-order").replace(/ · penjualan$/, " · Penjualan");
    return { ubah, siapa, sel: [waktu(c.waktu), teks(JENIS_PANJANG[jenis] ?? jenis, TEBAL), teks(siapa, { wrap: true }), teks(ubah, { wrap: true }), teks(bacaNamaCatatan(c.siapa) || (c.tabel === "transaksi" && c.aksi === "tambah" ? "Pemesan" : "")), teks(c.hp)] };
  });
  const catatan = lembar("Catatan", [{ nama: "Waktu", lebar: 23 }, { nama: "Kejadian", lebar: 25 }, { nama: "Nama atau barang", lebar: 58 }, { nama: "Yang berubah", lebar: 58 }, { nama: "Oleh", lebar: 16 }, { nama: "Kode HP", lebar: 14 }],
    kejadian.map((k) => k.sel), log ? "Belum ada catatan." : "Catatan gagal dimuat. Unduh ulang saat internet lancar.", (i) => Math.max(kejadian[i].ubah.split("\n").reduce((n, s) => n + Math.max(1, Math.ceil(s.length / 62)), 0), Math.ceil(kejadian[i].siapa.length / 62)));

  const isi = [{ data: ringkasan, sheet: "Ringkasan", columns: [{ width: 28 }, { width: 18 }, { width: 22 }], showGridLines: false }, belumBayar, perHari, menu, pelanggan, transaksi, barang, catatan];
  const blob = await writeExcelFile(isi as never, { fontFamily: "Arial", fontSize: 12, features: [saringDanCetak] } as never).toBlob();
  unduhBlob(blob, `Laporan Gan En ${b.judul}.xlsx`);
}
