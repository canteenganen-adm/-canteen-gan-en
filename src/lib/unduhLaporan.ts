import { rupiah, toTitleCase } from "./format";
import { fetchTransactionsMonth, fetchMasukBulan } from "./canteenApi";
import type { Transaction } from "../types";

/* Isi berkas laporan bulanan (Excel dan PDF). Hanya MEMBACA. Layar Laporan sudah tidak ada (28 Des): angkanya di tab Kantin, rinciannya di berkas ini. */

const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const HARI = ["Min","Sen","Sel","Rab","Kam","Jum","Sab"];
const BLN_PENDEK = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

/** Waktu WIB (UTC+7) dari ISO — tanggal "YYYY-MM-DD" dan jam "HH:MM". */
const wib = (iso: string) => new Date(new Date(iso).getTime() + 7 * 3_600_000).toISOString();
const wibTanggal = (iso: string) => wib(iso).slice(0, 10);
const wibJam = (iso: string) => wib(iso).slice(11, 16);
const labelHari = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return `${HARI[new Date(y, m - 1, d).getDay()]}, ${d} ${BLN_PENDEK[m - 1]}`;
};

type Status = "Lunas" | "Belum Dibayar" | "Dibatalkan";
const statusOf = (tx: Transaction): Status => (tx.cancelledAt ? "Dibatalkan" : tx.paid ? "Lunas" : "Belum Dibayar");
const itemLabel = (i: { name: string; variant?: string | null }) => toTitleCase((i.variant ? `${i.name} (${i.variant})` : i.name).trim().replace(/ +/g, " "));

function buildReport(txs: Transaction[]) {
  let masuk = 0, nMasuk = 0, belum = 0, nBelum = 0, nBatal = 0, masukPO = 0, masukPJ = 0;
  const perHari = new Map<string, { n: number; nMasuk: number; masuk: number; belum: number }>();
  const menu = new Map<string, { qty: number; nilai: number }>();
  for (const tx of txs) {
    const st = statusOf(tx);
    if (st === "Dibatalkan") { nBatal++; continue; }
    const day = perHari.get(wibTanggal(tx.createdAt)) ?? { n: 0, nMasuk: 0, masuk: 0, belum: 0 };
    day.n++;
    if (st === "Lunas") {
      masuk += tx.total; nMasuk++; day.masuk += tx.total; day.nMasuk++;
      if (tx.source === "preorder") masukPO += tx.total; else masukPJ += tx.total;
    } else { belum += tx.total; nBelum++; day.belum += tx.total; }
    perHari.set(wibTanggal(tx.createdAt), day);
    for (const it of tx.items) {
      const k = itemLabel(it);
      const m = menu.get(k) ?? { qty: 0, nilai: 0 };
      m.qty += it.qty; m.nilai += it.qty * it.price;
      menu.set(k, m);
    }
  }
  const hari = [...perHari.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const menuList = [...menu.entries()].sort((a, b) => b[1].qty - a[1].qty);
  return { masuk, nMasuk, belum, nBelum, nBatal, masukPO, masukPJ, hari, menuList };
}

/** Per orang (A–Z): siapa yang sudah Lunas / masih Belum Dibayar di bulan itu. Dibatalkan tidak dihitung; tanpa nama (Penjualan tunai biasa) dilewati. */
function perOrang(txs: Transaction[]) {
  const m = new Map<string, { nama: string; kelas: string; lunas: number; belum: number }>();
  for (const tx of txs) {
    // "(Pakai Wadah Kantin)" dkk. hanya catatan pesanan, bukan orang lain
    const nama = tx.customer.nama?.replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim();
    if (tx.cancelledAt || !nama) continue;
    const key = nama.toLowerCase() + "|" + (tx.customer.kelas ?? "");
    const { tingkat, kelas } = tx.customer;
    const o = m.get(key) ?? { nama: toTitleCase(nama), kelas: kelas && (!tingkat || kelas.startsWith(tingkat)) ? kelas : [tingkat, kelas].filter(Boolean).join(" "), lunas: 0, belum: 0 };
    if (tx.paid) o.lunas += tx.total; else o.belum += tx.total;
    m.set(key, o);
  }
  return [...m.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}

/** Isi Rincian di tab Kantin: angka yang SAMA dengan berkas PDF/Excel. tunai = Penjualan lunas tanpa nama. */
export async function isiBulan(year: number, month: number) {
  const txs = await fetchTransactionsMonth(year, month), orang = perOrang(txs), r = buildReport(txs);
  return { orang, menu: r.menuList.map(([nama, m]) => ({ nama, qty: m.qty })), tunai: r.masuk - orang.reduce((n, o) => n + o.lunas, 0) };
}
export type IsiBulan = Awaited<ReturnType<typeof isiBulan>>;

/* ---------- Bahan laporan: SATU sumber untuk layar, Excel, dan PDF ---------- */

interface Banding { prevLabel: string; prevMasuk: number; berjalan: boolean }

function teksBanding(masuk: number, bd: Banding | null): string | null {
  if (!bd) return null;
  if (bd.prevMasuk <= 0) return `Belum ada data ${bd.prevLabel} untuk dibandingkan`;
  const pct = Math.round(((masuk - bd.prevMasuk) / bd.prevMasuk) * 100);
  const arah = pct === 0 ? "Sama dengan" : pct > 0 ? `Naik ${pct}% dibanding` : `Turun ${Math.abs(pct)}% dibanding`;
  return `${arah} ${bd.prevLabel} (${rupiah(bd.prevMasuk)})${bd.berjalan ? " · bulan ini belum penuh" : ""}`;
}

type Rep = ReturnType<typeof buildReport>;
/** Menu diurutkan menurut omzet (nilai), bukan jumlah. */
const menuOmzet = (r: Rep) => [...r.menuList].sort((x, y) => y[1].nilai - x[1].nilai);
/** Tanggal pemasukan tertinggi dan terendah (hanya hari yang ada uang masuk). */
function tinggiRendah(r: Rep) {
  const ada = r.hari.filter(([, v]) => v.masuk > 0);
  if (!ada.length) return { hi: null, lo: null };
  const hi = ada.reduce((m, x) => (x[1].masuk > m[1].masuk ? x : m));
  const lo = ada.reduce((m, x) => (x[1].masuk < m[1].masuk ? x : m));
  return { hi, lo };
}

function unduhBlob(blob: Blob, nama: string) {
  const url = URL.createObjectURL(blob);
  const el = document.createElement("a");
  el.href = url;
  el.download = nama;
  document.body.appendChild(el);
  el.click();
  el.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function unduhExcel(txs: Transaction[], year: number, month: number, banding: Banding | null) {
  const { default: writeExcelFile } = await import("write-excel-file/universal");
  const r = buildReport(txs);
  const judul = `${BULAN[month]} ${year}`;
  const hariBaru = [...r.hari].reverse(); // terbaru dulu

  /* Dibuat untuk mata yang sudah tua: huruf Arial (ada di semua HP/laptop, tidak berganti saat dibuka di Excel / Google Sheets),
     ukuran 13, teks hampir hitam, tanpa abu-abu muda; warna hanya untuk Lunas (hijau) dan Belum Dibayar (merah) dengan kontras tinggi.
     Ringkas: Ringkasan hanya angka penting, sheet "Belum Dibayar" = daftar tagihan siap tagih. */
  const GARIS = "#CFC6B0", KUNING = "#FFE66D", KUNING_PUCAT = "#FFF1CC", KREM = "#FFF8EE", TEKS = "#1A1A1A", REDUP = "#4A4A4A";
  const HIJAU = "#14532D", HIJAU_BG = "#DCF2D5", MERAH = "#9B1C1C", MERAH_BG = "#FBDADA";
  const garisBawah = { bottomBorderColor: GARIS, bottomBorderStyle: "thin" as const };
  const tengah = { alignVertical: "center" as const };
  const zebra = (i: number) => (i % 2 === 1 ? { backgroundColor: KREM } : {});
  const kepala = (v: string, align: "left" | "center" | "right" = "left") => ({
    value: v, fontWeight: "bold" as const, textColor: TEKS, backgroundColor: KUNING, align, ...tengah, height: 30,
    bottomBorderColor: "#F2B53C", bottomBorderStyle: "medium" as const,
  });
  const teks = (v: string, i = 0, extra: object = {}) => ({ value: v, textColor: TEKS, ...tengah, ...garisBawah, ...zebra(i), height: 26, ...extra });
  const rp = (v: number, i = 0, extra: object = {}) => ({ value: v, type: Number, format: '"Rp "#,##0', align: "right" as const, textColor: TEKS, ...tengah, ...garisBawah, ...zebra(i), height: 26, ...extra });
  const angka = (v: number, i = 0, extra: object = {}) => ({ value: v, type: Number, format: "#,##0", align: "right" as const, textColor: TEKS, ...tengah, ...garisBawah, ...zebra(i), height: 26, ...extra });
  const total = (v: string | number, rupiahFmt = false, align: "left" | "right" = "right") => ({
    value: v, ...(typeof v === "number" ? { type: Number, format: rupiahFmt ? '"Rp "#,##0' : "#,##0" } : {}),
    fontWeight: "bold" as const, textColor: TEKS, backgroundColor: KUNING_PUCAT, align, ...tengah, height: 30,
    topBorderColor: "#F2B53C", topBorderStyle: "medium" as const,
  });

  /* ---------- Ringkasan: hanya yang penting, angka besar ---------- */
  const baris = (label: string, nilai: object, tinggi = 30) => [
    { value: label, fontSize: 14, textColor: TEKS, ...tengah, height: tinggi, ...garisBawah },
    { ...nilai, ...tengah, ...garisBawah },
  ];
  const besar = (v: number, warna = TEKS) => ({ value: v, type: Number, format: '"Rp "#,##0', align: "right" as const, fontWeight: "bold" as const, fontSize: 18, textColor: warna });
  const biasa = (v: number) => ({ value: v, type: Number, format: '"Rp "#,##0', align: "right" as const, textColor: TEKS, fontSize: 14 });
  const jml = (v: number) => ({ value: v, type: Number, format: '#,##0 "transaksi"', align: "right" as const, textColor: TEKS, fontSize: 14 });
  const teksKanan = (v: string) => ({ value: v, align: "right" as const, textColor: TEKS, fontSize: 14, wrap: true });
  const bandingTeks = teksBanding(r.masuk, banding);
  const ringkasan = [
    [{ value: "Laporan Kantin Gan En", fontWeight: "bold" as const, fontSize: 22, textColor: TEKS, backgroundColor: KUNING, ...tengah, height: 44, columnSpan: 2 }, null],
    [{ value: judul, fontSize: 16, fontWeight: "bold" as const, textColor: TEKS, backgroundColor: KUNING_PUCAT, ...tengah, height: 30, columnSpan: 2 }, null],
    [],
    baris("Masuk (Lunas)", besar(r.masuk, HIJAU), 40),
    baris("   dari Pre-order", biasa(r.masukPO)),
    baris("   dari Penjualan", biasa(r.masukPJ)),
    baris("Belum Dibayar", besar(r.belum, r.belum > 0 ? MERAH : TEKS), 40),
    baris("   jumlah transaksi", jml(r.nBelum)),
    baris("Dibatalkan (tidak dihitung)", jml(r.nBatal)),
    baris("Dibanding bulan lalu", teksKanan(bandingTeks ?? "-"), bandingTeks && bandingTeks.length > 40 ? 48 : 30),
    [],
    [{ value: "Pemasukan = uang masuk dari transaksi Lunas (omzet), bukan laba.", fontSize: 12, textColor: REDUP, columnSpan: 2, wrap: true, height: 22 }, null],
  ];

  /* ---------- Belum Dibayar: satu baris per orang, siap tagih ---------- */
  const tagih = new Map<string, { nama: string; kelas: string; wa: string; n: number; total: number; tgl: Set<string>; tertua: string }>();
  for (const tx of txs) {
    if (statusOf(tx) !== "Belum Dibayar") continue;
    const nama = (tx.customer.nama ?? "").trim() || "(tanpa nama)";
    const kelas = (tx.customer.kelas ?? "").trim();
    const k = `${nama.toLowerCase()}|${kelas.toLowerCase()}`;
    const d = wibTanggal(tx.createdAt);
    const g = tagih.get(k) ?? { nama, kelas, wa: "", n: 0, total: 0, tgl: new Set<string>(), tertua: d };
    g.n++; g.total += tx.total; g.tgl.add(d);
    if (d < g.tertua) g.tertua = d;
    if (!g.wa && tx.customer.wa) g.wa = tx.customer.wa;
    tagih.set(k, g);
  }
  const daftarTagih = [...tagih.values()].sort((a, b) => (a.tertua < b.tertua ? -1 : a.tertua > b.tertua ? 1 : b.total - a.total));
  const tglPendek = (ymd: string) => { const [, m, d] = ymd.split("-").map(Number); return `${d} ${BLN_PENDEK[m - 1]}`; };
  const belumDibayar = [
    [kepala("Nama"), kepala("Kelas"), kepala("No. WhatsApp"), kepala("Pesanan", "right"), kepala("Total Belum Dibayar", "right"), kepala("Tanggal Pesanan")],
    ...(daftarTagih.length
      ? daftarTagih.map((g, i) => [
        teks(g.nama, i, { fontWeight: "bold" as const }), teks(g.kelas, i), teks(g.wa, i), angka(g.n, i),
        rp(g.total, i, { fontWeight: "bold" as const, textColor: MERAH }),
        teks([...g.tgl].sort().map(tglPendek).join(", "), i, { wrap: true }),
      ])
      : [[teks("Semua sudah dibayar. Tidak ada tagihan.", 0, { columnSpan: 6, fontWeight: "bold" as const, textColor: HIJAU }), null, null, null, null, null]]),
    ...(daftarTagih.length ? [[total("Total", false, "left"), total("", false, "left"), total("", false, "left"), total(daftarTagih.reduce((a, g) => a + g.n, 0)), total(daftarTagih.reduce((a, g) => a + g.total, 0), true), total("", false, "left")]] : []),
  ];

  /* ---------- Per Hari ---------- */
  const perHari = [
    [kepala("Tanggal"), kepala("Transaksi", "right"), kepala("Masuk (Lunas)", "right"), kepala("Belum Dibayar", "right")],
    ...hariBaru.map(([d, v], i) => [teks(labelHari(d), i), angka(v.n, i), rp(v.masuk, i, v.masuk > 0 ? { textColor: HIJAU, fontWeight: "bold" as const } : { textColor: REDUP }), rp(v.belum, i, v.belum > 0 ? { textColor: MERAH, fontWeight: "bold" as const } : { textColor: REDUP })]),
    [total("Total", false, "left"), total(r.nMasuk + r.nBelum), total(r.masuk, true), total(r.belum, true)],
  ];

  /* ---------- Per Menu ---------- */
  const daftarMenu = menuOmzet(r);
  const perMenu = [
    [kepala("No", "center"), kepala("Menu"), kepala("Terjual", "right"), kepala("Omzet", "right")],
    ...daftarMenu.map(([k, v], i) => [teks(String(i + 1), i, { align: "center" as const, textColor: REDUP }), teks(k, i), angka(v.qty, i), rp(v.nilai, i)]),
    [total("", false, "left"), total("Total", false, "left"), total(daftarMenu.reduce((a, [, v]) => a + v.qty, 0)), total(daftarMenu.reduce((a, [, v]) => a + v.nilai, 0), true)],
  ];

  /* ---------- Rincian Transaksi ---------- */
  const warnaStatus = (st: string) =>
    st === "Lunas" ? { textColor: HIJAU, backgroundColor: HIJAU_BG, fontWeight: "bold" as const }
      : st === "Belum Dibayar" ? { textColor: MERAH, backgroundColor: MERAH_BG, fontWeight: "bold" as const }
        : { textColor: REDUP, backgroundColor: "#E6E1D6" };
  const rincian = [
    [kepala("Tanggal"), kepala("Jam", "center"), kepala("No. Pesanan"), kepala("Sumber"), kepala("Nama"), kepala("Tingkat"), kepala("Kelas"), kepala("Waktu Ambil"), kepala("Tanggal Layanan"), kepala("Status", "center"), kepala("Total", "right"), kepala("Isi Pesanan")],
    ...txs.map((tx, i) => {
      const st = statusOf(tx);
      const redup = st === "Dibatalkan" ? { textColor: REDUP, textDecoration: { strikethrough: true } } : {};
      const atas = { alignVertical: "top" as const };
      const baris2 = tx.items.length;
      const tinggi = Math.max(26, baris2 * 19 + 7);
      return [
        teks(wibTanggal(tx.createdAt), i, { ...atas, height: tinggi }),
        teks(wibJam(tx.createdAt), i, { align: "center" as const, ...atas }),
        teks(tx.orderNo ?? "", i, { ...atas }),
        teks(tx.source === "preorder" ? "Pre-order" : "Penjualan", i, { ...atas }),
        teks(tx.customer.nama ?? "", i, { fontWeight: "bold" as const, ...atas }),
        teks(tx.customer.tingkat ?? "", i, { ...atas }),
        teks(tx.customer.kelas ?? "", i, { ...atas }),
        teks(tx.waktuAmbil ?? "", i, { ...atas }),
        teks(tx.serviceDate ?? "", i, { ...atas }),
        teks(st, i, { align: "center" as const, ...atas, ...warnaStatus(st) }),
        rp(tx.total, i, { ...atas, ...redup }),
        teks(tx.items.map((it) => `${itemLabel(it)} x${it.qty}`).join("\n"), i, { wrap: true, ...atas, ...redup }),
      ];
    }),
  ];

  const blob = await writeExcelFile([
    { data: ringkasan, sheet: "Ringkasan", columns: [{ width: 34 }, { width: 40 }], showGridLines: false },
    { data: belumDibayar, sheet: "Belum Dibayar", columns: [{ width: 28 }, { width: 10 }, { width: 18 }, { width: 11 }, { width: 24 }, { width: 34 }], stickyRowsCount: 1, showGridLines: false },
    { data: perHari, sheet: "Per Hari", columns: [{ width: 20 }, { width: 14 }, { width: 22 }, { width: 22 }], stickyRowsCount: 1, showGridLines: false },
    { data: perMenu, sheet: "Per Menu", columns: [{ width: 7 }, { width: 44 }, { width: 12 }, { width: 22 }], stickyRowsCount: 1, showGridLines: false },
    { data: rincian, sheet: "Rincian Transaksi", columns: [{ width: 13 }, { width: 8 }, { width: 13 }, { width: 13 }, { width: 28 }, { width: 11 }, { width: 9 }, { width: 18 }, { width: 16 }, { width: 17 }, { width: 18 }, { width: 56 }], stickyRowsCount: 1, showGridLines: false },
  ], { fontFamily: "Arial", fontSize: 13 }).toBlob();
  unduhBlob(blob, `Laporan Gan En ${BULAN[month]} ${year}.xlsx`);
}

/** Unduh Excel lengkap satu bulan langsung. month = 0–11. */
export async function unduhExcelBulan(year: number, month: number) {
  const { txs, banding } = await bahan(year, month);
  await unduhExcel(txs, year, month, banding);
}

/** Data terbaru satu bulan + pembandingnya. Bulan berjalan (belum selesai) = data sampai saat ini. */
async function bahan(year: number, month: number): Promise<{ txs: Transaction[]; banding: Banding | null }> {
  const now = new Date(Date.now() + 7 * 3_600_000);
  const berjalan = year === now.getUTCFullYear() && month === now.getUTCMonth();
  const pm = month === 0 ? 11 : month - 1, py = month === 0 ? year - 1 : year;
  const [txs, prev] = await Promise.all([
    fetchTransactionsMonth(year, month),
    fetchMasukBulan(py, pm, berjalan ? now.getUTCDate() : undefined).catch(() => null),
  ]);
  return { txs, banding: prev ? { prevLabel: berjalan ? `1–${now.getUTCDate()} ${BLN_PENDEK[pm]}` : "bulan lalu", prevMasuk: prev.masuk, berjalan: false } : null };
}

/** Ulasan: per tingkat, waktu ambil, pemesan teratas (transaksi tidak dibatalkan). */
function buildUlasan(txs: Transaction[], urutAmbil: string[] = []) {
  const aktif = txs.filter((tx) => !tx.cancelledAt);
  const tingkat = new Map<string, { n: number; nilai: number }>();
  const ambil = new Map<string, number>();
  const tingkatAmbil = new Map<string, Map<string, number>>();
  const pemesan = new Map<string, { nama: string; kelas: string; n: number; nilai: number; hari: Set<string> }>();
  for (const tx of aktif) {
    const tk = tx.customer.tingkat || (tx.source === "penjualan" ? "Penjualan langsung" : "Lainnya");
    const a = tingkat.get(tk) ?? { n: 0, nilai: 0 };
    a.n++; a.nilai += tx.total; tingkat.set(tk, a);
    if (tx.source === "preorder" && tx.waktuAmbil) {
      ambil.set(tx.waktuAmbil, (ambil.get(tx.waktuAmbil) ?? 0) + 1);
      const tkPO = tx.customer.tingkat || "Lainnya";
      const m = tingkatAmbil.get(tkPO) ?? new Map<string, number>();
      m.set(tx.waktuAmbil, (m.get(tx.waktuAmbil) ?? 0) + 1);
      tingkatAmbil.set(tkPO, m);
    }
    if (tx.source === "preorder" && tx.customer.nama) {
      const key = tx.customer.nama.trim().toLowerCase() + "|" + (tx.customer.kelas ?? "");
      const pm = pemesan.get(key) ?? { nama: toTitleCase(tx.customer.nama.trim()), kelas: [tx.customer.tingkat, tx.customer.kelas].filter(Boolean).join(" "), n: 0, nilai: 0, hari: new Set<string>() };
      pm.n++; pm.nilai += tx.total; pm.hari.add(tx.serviceDate ?? wibTanggal(tx.createdAt)); pemesan.set(key, pm);
    }
  }
  return {
    tingkat: [...tingkat.entries()].sort((a, b) => b[1].nilai - a[1].nilai),
    ambil: [...ambil.entries()].sort((a, b) => b[1] - a[1]),
    // Pre-order per tingkat, dipecah menurut Waktu Ambil (urutan Waktu Ambil mengikuti Pengaturan)
    ambilUrut: [...ambil.keys()].sort((a, b) => {
      const ia = urutAmbil.indexOf(a), ib = urutAmbil.indexOf(b);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || (ambil.get(b) ?? 0) - (ambil.get(a) ?? 0);
    }),
    tingkatAmbil: [...tingkatAmbil.entries()]
      .map(([k, m]) => ({ tingkat: k, per: m, total: [...m.values()].reduce((x, y) => x + y, 0) }))
      .sort((a, b) => b.total - a.total),
    pemesan: [...pemesan.values()].sort((a, b) => b.nilai - a.nilai).slice(0, 5),
    // Tingkat langganan: pemesan yang memesan di 2 hari berbeda atau lebih dalam bulan itu
    pemesanTotal: pemesan.size,
    pemesanKembali: [...pemesan.values()].filter((x) => x.hari.size >= 2).length,
  };
}

async function unduhPdf(txs: Transaction[], year: number, month: number, banding: Banding | null) {
  const { jsPDF } = await import("jspdf");
  const r = buildReport(txs);
  const u = buildUlasan(txs);
  const { hi, lo } = tinggiRendah(r);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const M = 16, W = 210 - M * 2;
  const GELAP: [number, number, number] = [42, 40, 32], REDUP: [number, number, number] = [95, 92, 77];
  const HIJAU: [number, number, number] = [31, 122, 46], MERAH: [number, number, number] = [168, 47, 36];
  const KUNING: [number, number, number] = [255, 230, 109], KHAKI: [number, number, number] = [214, 208, 176], MADU: [number, number, number] = [242, 181, 60];
  const GARIS: [number, number, number] = [232, 224, 210];
  const txt = (s: string, x: number, y: number, o?: { size?: number; bold?: boolean; color?: [number, number, number]; align?: "left" | "right" | "center" }) => {
    doc.setFont("helvetica", o?.bold ? "bold" : "normal");
    doc.setFontSize(o?.size ?? 10);
    doc.setTextColor(...(o?.color ?? GELAP));
    doc.text(s, x, y, { align: o?.align ?? "left" });
  };
  const judul = `${BULAN[month]} ${year}`;
  const dibuat = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
  const footer = (hal: number) => txt(`Canteen Gan En · dibuat ${dibuat} · hal. ${hal}`, M, 289, { size: 8, color: REDUP });

  /* Halaman 1 */
  txt("Laporan Kantin Gan En", M, 22, { size: 18, bold: true });
  txt(judul, M, 29, { size: 12, color: REDUP });
  doc.setFillColor(...KUNING); doc.rect(M, 32, W, 1.4, "F");

  const kotak = (x: number, w: number, label: string, nilai: string, warna: [number, number, number], sub: string) => {
    doc.setDrawColor(...GARIS); doc.setLineWidth(0.4); doc.roundedRect(x, 38, w, 24, 3, 3, "S");
    txt(label, x + 4, 45, { size: 9, color: REDUP });
    txt(nilai, x + 4, 54, { size: 15, bold: true, color: warna });
    txt(sub, x + 4, 59.5, { size: 8.5, color: REDUP });
  };
  kotak(M, (W - 4) / 2, "Masuk (Lunas)", rupiah(r.masuk), HIJAU, `${r.nMasuk} transaksi`);
  kotak(M + (W + 4) / 2, (W - 4) / 2, "Belum Dibayar", rupiah(r.belum), r.belum > 0 ? MERAH : GELAP, `${r.nBelum} transaksi`);

  let y = 70;
  const bandingTeks = teksBanding(r.masuk, banding);
  if (bandingTeks) { txt(bandingTeks, M, y, { size: 10 }); y += 5.5; }
  txt(`Dari Pre-order ${rupiah(r.masukPO)}  ·  Dari Penjualan ${rupiah(r.masukPJ)}  ·  Dibatalkan ${r.nBatal} (tidak dihitung)`, M, y, { size: 9, color: REDUP });
  y += 5.5;
  if (hi && lo) {
    txt(`Tertinggi ${labelHari(hi[0])} ${rupiah(hi[1].masuk)}  ·  Terendah ${labelHari(lo[0])} ${rupiah(lo[1].masuk)}`, M, y, { size: 9, color: REDUP });
    y += 5.5;
  }

  /* Grafik batang pemasukan per hari */
  y += 5;
  txt("Pemasukan per hari", M, y, { size: 12, bold: true });
  y += 4;
  const gTop = y, gH = 42, jumlahHari = new Date(year, month + 1, 0).getDate();
  const harian = new Map(r.hari);
  const maxMasuk = Math.max(1, ...r.hari.map(([, v]) => v.masuk));
  const slot = W / jumlahHari;
  for (let d = 1; d <= jumlahHari; d++) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const v = harian.get(key)?.masuk ?? 0;
    const h = v > 0 ? Math.max(0.8, (v / maxMasuk) * gH) : 0.4;
    doc.setFillColor(...(hi && hi[0] === key ? MADU : KHAKI));
    doc.rect(M + (d - 1) * slot + 0.3, gTop + gH - h, slot - 0.6, h, "F");
    if (d === 1 || d % 5 === 0 || d === jumlahHari) txt(String(d), M + (d - 0.5) * slot, gTop + gH + 4.5, { size: 7.5, color: REDUP, align: "center" });
  }
  y = gTop + gH + 12;

  /* Menu teratas (omzet) */
  txt("Menu teratas (berdasarkan omzet)", M, y, { size: 12, bold: true });
  y += 6;
  doc.setFillColor(...KUNING); doc.rect(M, y - 4.2, W, 6, "F");
  txt("Menu", M + 2, y, { size: 9, bold: true }); txt("Terjual", M + W - 40, y, { size: 9, bold: true, align: "right" }); txt("Omzet", M + W - 2, y, { size: 9, bold: true, align: "right" });
  y += 6;
  menuOmzet(r).slice(0, 5).forEach(([k, v], i) => {
    txt(`${i + 1}. ${k}`, M + 2, y, { size: 9.5 }); txt(String(v.qty), M + W - 40, y, { size: 9.5, align: "right" }); txt(rupiah(v.nilai), M + W - 2, y, { size: 9.5, align: "right" });
    y += 5.8;
  });

  /* Per tingkat */
  y += 5;
  txt("Per tingkat (nilai pesanan)", M, y, { size: 12, bold: true });
  y += 6;
  u.tingkat.slice(0, 7).forEach(([k, v]) => {
    txt(k, M + 2, y, { size: 9.5 }); txt(`${v.n} pesanan`, M + W - 40, y, { size: 9.5, align: "right" }); txt(rupiah(v.nilai), M + W - 2, y, { size: 9.5, align: "right" });
    y += 5.8;
  });
  footer(1);

  /* Halaman 2: tabel per hari (terbaru dulu) */
  doc.addPage();
  txt(`Pemasukan per hari · ${judul}`, M, 22, { size: 14, bold: true });
  let ty = 32;
  const kolom = (yy: number, a: string, b: string, c: string, d: string, bold = false) => {
    txt(a, M + 2, yy, { size: 9.5, bold }); txt(b, M + 62, yy, { size: 9.5, bold, align: "right" }); txt(c, M + 112, yy, { size: 9.5, bold, align: "right" }); txt(d, M + W - 2, yy, { size: 9.5, bold, align: "right" });
  };
  doc.setFillColor(...KUNING); doc.rect(M, ty - 4.5, W, 6.5, "F");
  kolom(ty, "Tanggal", "Transaksi", "Masuk (Lunas)", "Belum Dibayar", true);
  ty += 7;
  for (const [d, v] of [...r.hari].reverse()) {
    if (ty > 278) { footer(2); doc.addPage(); ty = 22; }
    kolom(ty, labelHari(d), String(v.n), rupiah(v.masuk), rupiah(v.belum));
    doc.setDrawColor(...GARIS); doc.setLineWidth(0.2); doc.line(M, ty + 1.8, M + W, ty + 1.8);
    ty += 6.2;
  }
  doc.setDrawColor(...GELAP); doc.setLineWidth(0.4); doc.line(M, ty - 3.2, M + W, ty - 3.2);
  kolom(ty + 1, "Total", String(r.nMasuk + r.nBelum), rupiah(r.masuk), rupiah(r.belum), true);
  footer(doc.getNumberOfPages());

  unduhBlob(doc.output("blob"), `Laporan Gan En ${BULAN[month]} ${year}.pdf`);
}

/** Unduh PDF satu bulan dengan data terbaru saat diketuk. Bulan berjalan dibandingkan dengan tanggal yang sama bulan lalu. */
export async function unduhPdfBulan(year: number, month: number) {
  const { txs, banding } = await bahan(year, month);
  await unduhPdf(txs, year, month, banding);
}
