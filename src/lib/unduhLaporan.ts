import { rupiah, toTitleCase } from "./format";
import { fetchTransactionsMonth, fetchItemBulan, fetchJejakBayar, fetchMasukBulan } from "./canteenApi";
import { fetchCatatanBulan, type Catatan } from "./catatan";
import { JENIS_PANJANG, isiCatatan, ringkas } from "./bacaCatatan";
import { bacaNamaCatatan } from "./siapa";
import type { Transaction } from "../types";

/* Isi berkas laporan bulanan (Excel dan PDF). Hanya MEMBACA. Layar Laporan sudah tidak ada (28 Des): angkanya di tab Kantin, rinciannya di berkas ini. */

const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const HARI = ["Min","Sen","Sel","Rab","Kam","Jum","Sab"];
const BLN_PENDEK = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

/** Waktu WIB (UTC+7) dari ISO — tanggal "YYYY-MM-DD" dan jam "HH:MM". */
const wib = (iso: string) => new Date(new Date(iso).getTime() + 7 * 3_600_000).toISOString();
const wibTanggal = (iso: string) => wib(iso).slice(0, 10);
const wibDetik = (iso: string) => wib(iso).slice(11, 19);
/** "2026-12-29 07:16:05", kosong kalau belum terjadi */
const wibLengkap = (iso?: string | null) => (iso ? `${wibTanggal(iso)} ${wibDetik(iso)}` : "");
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

/** Berapa hari dari ditagih sampai lunas (tanggal WIB). tengah = nilai tengah, supaya satu orang yang telat sebulan tidak mengubah semuanya; null = kurang dari 3 pembayaran. */
function lamaBayar(xs: { billedAt?: string | null; paidAt?: string | null }[]) {
  const hari = xs.filter((x) => x.billedAt && x.paidAt && x.paidAt >= x.billedAt).map((x) => Math.round((Date.parse(wibTanggal(x.paidAt!)) - Date.parse(wibTanggal(x.billedAt!))) / 86_400_000)).sort((a, b) => a - b);
  return hari.length >= 3 ? hari[Math.floor((hari.length - 1) / 2)] : null;
}

/** Isi Rincian di tab Kantin: angka yang SAMA dengan berkas PDF/Excel. tunai = Penjualan lunas tanpa nama. */
export async function isiBulan(year: number, month: number) {
  const kini = new Date(Date.now() + 7 * 3_600_000), berjalan = year === kini.getUTCFullYear() && month === kini.getUTCMonth();
  const [txs, lalu] = await Promise.all([fetchTransactionsMonth(year, month), fetchJejakBayar(month ? year : year - 1, month ? month - 1 : 11, berjalan ? kini.getUTCDate() : undefined).catch(() => null)]);
  const aktif = txs.filter((x) => !x.cancelledAt), r = buildReport(txs), n = aktif.length;
  const ditagih = aktif.filter((x) => !x.paid && x.billedAt).reduce((j, x) => j + x.total, 0);
  return {
    pesanan: n, persenPesanan: lalu?.length ? Math.round(((n - lalu.length) / lalu.length) * 100) : null,
    sudah: r.masuk, ditagih, belumDitagih: r.belum - ditagih,
    rata: n ? Math.round((r.masuk + r.belum) / n) : null, rataLalu: lalu?.length ? Math.round(lalu.reduce((j, x) => j + x.total, 0) / lalu.length) : null,
    bayar: lamaBayar(aktif.map((x) => ({ billedAt: x.billedAt, paidAt: x.paid ? x.paidAt : null }))), bayarLalu: lalu && lamaBayar(lalu),
    menu: r.menuList.map(([nama, m]) => ({ nama, qty: m.qty })),
  };
}
/** Satu menu paling laku untuk catatan kaki kartu uang. Hemat kuota: bulan berjalan diambil paling banyak sekali sehari per HP, bulan lewat sekali saja. */
export async function menuTeratas(year: number, month: number): Promise<string | null> {
  const kini = new Date(Date.now() + 7 * 3_600_000), berjalan = year === kini.getUTCFullYear() && month === kini.getUTCMonth();
  const kunci = `ganen_laku_${year}_${month}`, cap = berjalan ? kini.toISOString().slice(0, 10) : "tetap";
  try { const s = JSON.parse(localStorage.getItem(kunci) ?? "null"); if (s?.cap === cap) return s.nama; } catch { /* simpanan rusak: ambil lagi */ }
  const m = new Map<string, number>();
  for (const i of await fetchItemBulan(year, month)) { const k = itemLabel(i); m.set(k, (m.get(k) ?? 0) + i.qty); }
  const nama = [...m].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  try { localStorage.setItem(kunci, JSON.stringify({ cap, nama })); } catch { /* penyimpanan penuh: tidak apa-apa */ }
  return nama;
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

async function unduhExcel(txs: Transaction[], year: number, month: number, banding: Banding | null, log: Catatan[] | null) {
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
    [kepala("Tanggal"), kepala("Jam", "center"), kepala("No. Pesanan"), kepala("Sumber"), kepala("Nama"), kepala("Tingkat"), kepala("Kelas"), kepala("Waktu Ambil"), kepala("Tanggal Layanan"), kepala("Status", "center"), kepala("Dikemas"), kepala("Ditagih"), kepala("Lunas"), kepala("Dibatalkan"), kepala("No. WhatsApp"), kepala("Total", "right"), kepala("Isi Pesanan")],
    ...txs.map((tx, i) => {
      const st = statusOf(tx);
      const redup = st === "Dibatalkan" ? { textColor: REDUP, textDecoration: { strikethrough: true } } : {};
      const atas = { alignVertical: "top" as const };
      const baris2 = tx.items.length;
      const tinggi = Math.max(26, baris2 * 19 + 7);
      return [
        teks(wibTanggal(tx.createdAt), i, { ...atas, height: tinggi }),
        teks(wibDetik(tx.createdAt), i, { align: "center" as const, ...atas }),
        teks(tx.orderNo ?? "", i, { ...atas }),
        teks(tx.source === "preorder" ? "Pre-order" : "Penjualan", i, { ...atas }),
        teks(tx.customer.nama ?? "", i, { fontWeight: "bold" as const, ...atas }),
        teks(tx.customer.tingkat ?? "", i, { ...atas }),
        teks(tx.customer.kelas ?? "", i, { ...atas }),
        teks(tx.waktuAmbil ?? "", i, { ...atas }),
        teks(tx.serviceDate ?? "", i, { ...atas }),
        teks(st, i, { align: "center" as const, ...atas, ...warnaStatus(st) }),
        ...[tx.packed ? tx.packedAt : null, tx.billedAt, tx.paid ? tx.paidAt : null, tx.cancelledAt].map((w) => teks(wibLengkap(w), i, { ...atas })),
        teks(tx.customer.wa ?? "", i, { ...atas }),
        rp(tx.total, i, { ...atas, ...redup }),
        teks(tx.items.map((it) => `${itemLabel(it)} x${it.qty}`).join("\n"), i, { wrap: true, ...atas, ...redup }),
      ];
    }),
  ];

  /* ---------- Catatan: SEMUA kejadian sebulan sampai detiknya (pemilik 29 Des: cadangan untuk Mama; jangan dihapus) ---------- */
  const catatan = [
    [kepala("Tanggal"), kepala("Jam", "center"), kepala("Kejadian"), kepala("Nama / Barang"), kepala("Perubahan"), kepala("Oleh"), kepala("Kode HP")],
    ...(log ? log.map((c, i) => {
      const [jenis, tambahan] = ringkas(c), masuk = c.tabel === "login";
      const ubah = isiCatatan(c).filter(([a]) => !/^(Ditagih|Dibatalkan|Tong Sampah|Jam lunas)$/.test(a)).map(([a, dulu, kini]) => `${a}: ${dulu ? `${dulu} → ` : ""}${kini}`).join("\n") || tambahan;
      return [teks(wibTanggal(c.waktu), i), teks(wibDetik(c.waktu), i, { align: "center" as const }), teks(JENIS_PANJANG[jenis] ?? jenis, i, { fontWeight: "bold" as const }),
        teks(masuk ? "" : (c.ket ?? "").replace(/Rp(\d+)/g, (_, n) => rupiah(Number(n))).replace(/ · preorder$/, " · Pre-order").replace(/ · penjualan$/, " · Penjualan"), i, { wrap: true }), teks(ubah, i, { wrap: true, height: Math.max(26, ubah.split("\n").length * 19 + 7) }), teks(bacaNamaCatatan(c.siapa) || (c.tabel === "transaksi" && c.aksi === "tambah" ? "Pemesan" : ""), i), teks(c.hp ?? "", i)];
    }) : [[teks("Catatan gagal dimuat. Unduh ulang saat internet lancar.", 0, { columnSpan: 7, textColor: MERAH, fontWeight: "bold" as const }), null, null, null, null, null, null]]),
  ];

  const blob = await writeExcelFile([
    { data: ringkasan, sheet: "Ringkasan", columns: [{ width: 34 }, { width: 40 }], showGridLines: false },
    { data: belumDibayar, sheet: "Belum Dibayar", columns: [{ width: 28 }, { width: 10 }, { width: 18 }, { width: 11 }, { width: 24 }, { width: 34 }], stickyRowsCount: 1, showGridLines: false },
    { data: perHari, sheet: "Per Hari", columns: [{ width: 20 }, { width: 14 }, { width: 22 }, { width: 22 }], stickyRowsCount: 1, showGridLines: false },
    { data: perMenu, sheet: "Per Menu", columns: [{ width: 7 }, { width: 44 }, { width: 12 }, { width: 22 }], stickyRowsCount: 1, showGridLines: false },
    { data: catatan, sheet: "Catatan", columns: [{ width: 13 }, { width: 11 }, { width: 24 }, { width: 44 }, { width: 60 }, { width: 14 }, { width: 14 }], stickyRowsCount: 1, showGridLines: false },
    { data: rincian, sheet: "Rincian Transaksi", columns: [{ width: 13 }, { width: 11 }, { width: 13 }, { width: 13 }, { width: 28 }, { width: 11 }, { width: 9 }, { width: 18 }, { width: 16 }, { width: 17 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 18 }, { width: 18 }, { width: 56 }], stickyRowsCount: 1, showGridLines: false },
  ], { fontFamily: "Arial", fontSize: 13 }).toBlob();
  unduhBlob(blob, `Laporan Gan En ${BULAN[month]} ${year}.xlsx`);
}

/** Unduh Excel lengkap satu bulan langsung. month = 0–11. */
export async function unduhExcelBulan(year: number, month: number) {
  const [{ txs, banding }, log] = await Promise.all([bahan(year, month), fetchCatatanBulan(year, month).catch(() => null)]);
  await unduhExcel(txs, year, month, banding, log);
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

/** PDF = SATU laporan lengkap yang padat dan santai (pemilik 29 Des: tanpa kalender, tidak terlalu bisnis, jangan boros halaman). Ringkasannya ada di layar Rincian. */
async function unduhPdf(txs: Transaction[], year: number, month: number, banding: Banding | null) {
  const { jsPDF } = await import("jspdf");
  const r = buildReport(txs), u = buildUlasan(txs), { hi } = tinggiRendah(r);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  type Rgb = [number, number, number];
  const M = 18, W = 210 - M * 2, SELA = 10, KOL = (W - SELA) / 2, BARIS = 6.3, BATAS = 277;
  const GELAP: Rgb = [42, 40, 32], REDUP: Rgb = [95, 92, 77], MERAH: Rgb = [168, 47, 36], KUNING: Rgb = [255, 244, 191], GARIS: Rgb = [232, 224, 210];
  const txt = (s: string, x: number, y: number, o: { size?: number; bold?: boolean; color?: Rgb; kanan?: boolean } = {}) => {
    doc.setFont("helvetica", o.bold ? "bold" : "normal"); doc.setFontSize(o.size ?? 10); doc.setTextColor(...(o.color ?? GELAP));
    doc.text(s, x, y, { align: o.kanan ? "right" : "left" });
  };
  /** Nama panjang dipotong dengan "..." supaya tidak menabrak angka di kanannya. */
  const muat = (s: string, lebar: number) => { doc.setFont("helvetica", "normal"); doc.setFontSize(10); if (doc.getTextWidth(s) <= lebar) return s; let n = s.length; while (n > 1 && doc.getTextWidth(s.slice(0, n) + "...") > lebar) n--; return s.slice(0, n).trimEnd() + "..."; };

  txt("Laporan Kantin", M, 24, { size: 20, bold: true });
  txt(`${BULAN[month]} ${year}`, M, 31, { size: 12, color: REDUP });
  txt("Canteen Gan En", M + W, 24, { size: 11, bold: true, kanan: true });

  const bandingTeks = teksBanding(r.masuk, banding);
  doc.setFillColor(...KUNING); doc.roundedRect(M, 37, W, 34, 4, 4, "F");
  txt("Uang masuk", M + 7, 46, { size: 10, color: REDUP });
  txt(rupiah(r.masuk), M + 7, 56, { size: 23, bold: true });
  if (bandingTeks) txt(bandingTeks, M + 7, 64, { size: 9.5, color: REDUP });
  ([["Pre-order", rupiah(r.masukPO), GELAP], ["Penjualan", rupiah(r.masukPJ), GELAP], ["Belum bayar", rupiah(r.belum), r.belum > 0 ? MERAH : GELAP]] as [string, string, Rgb][])
    .forEach(([a, b, c], n) => { txt(a, M + W - 66, 48 + n * 8, { size: 10.5, color: REDUP }); txt(b, M + W - 7, 48 + n * 8, { size: 10.5, bold: true, color: c, kanan: true }); });

  /* Tiap kolom mengalir sendiri; penuh = lanjut di halaman berikutnya, kolom yang sama. */
  type Titik = { hal: number; y: number };
  const turun = (p: Titik, perlu = BARIS) => { if (p.y + perlu > BATAS) { p.hal++; p.y = 24; if (p.hal > doc.getNumberOfPages()) doc.addPage(); } doc.setPage(p.hal); };
  const garis = (x: number, y: number) => { doc.setDrawColor(...GARIS); doc.setLineWidth(0.2); doc.line(x, y, x + KOL, y); };
  const daftar = (p: Titik, x: number, judul: string, ket: string, isi: { kiri: string; tengah?: string; kanan: string; warna?: Rgb }[], kosong: string) => {
    turun(p, BARIS * 4);
    txt(judul, x, p.y, { size: 12.5, bold: true }); if (ket) txt(ket, x + KOL, p.y, { size: 9.5, color: REDUP, kanan: true });
    p.y += 7;
    if (!isi.length) { txt(kosong, x, p.y, { color: REDUP }); p.y += BARIS; }
    for (const b of isi) {
      turun(p);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10);
      txt(muat(b.kiri, KOL - 28 - (b.tengah ? doc.getTextWidth(b.tengah) : 0)), x, p.y); if (b.tengah) txt(b.tengah, x + KOL - 25, p.y, { color: REDUP, kanan: true });
      txt(b.kanan, x + KOL, p.y, { bold: true, color: b.warna, kanan: true });
      garis(x, p.y + 2); p.y += BARIS;
    }
    p.y += 7;
  };

  /* Uang per hari: dua kolom berdampingan; hari paling ramai diberi kuning */
  let y = 82;
  txt("Uang per hari", M, y, { size: 12.5, bold: true });
  if (hi) txt(`Paling ramai ${labelHari(hi[0])}`, M + W, y, { size: 9.5, color: REDUP, kanan: true });
  y += 7;
  const tengah = Math.ceil(r.hari.length / 2);
  [r.hari.slice(0, tengah), r.hari.slice(tengah)].forEach((bagian, k) => {
    if (!bagian.length) return;
    const x = M + k * (KOL + SELA);
    txt("Tanggal", x, y, { size: 9, color: REDUP }); txt("Masuk", x + KOL - 28, y, { size: 9, color: REDUP, kanan: true }); txt("Belum bayar", x + KOL, y, { size: 9, color: REDUP, kanan: true });
    bagian.forEach(([d, v], n) => {
      const yy = y + (n + 1) * BARIS;
      if (hi && hi[0] === d) { doc.setFillColor(...KUNING); doc.rect(x - 2, yy - 4.3, KOL + 4, BARIS, "F"); }
      txt(labelHari(d), x, yy); txt(rupiah(v.masuk), x + KOL - 28, yy, { bold: true, kanan: true }); txt(v.belum ? rupiah(v.belum) : "-", x + KOL, yy, { color: v.belum ? MERAH : REDUP, kanan: true });
      garis(x, yy + 2);
    });
  });
  y += (tengah + 1) * BARIS + 8;

  const kiri: Titik = { hal: 1, y }, kanan: Titik = { hal: 1, y };
  const utang = perOrang(txs).filter((o) => o.belum > 0).sort((a, b) => b.belum - a.belum);
  daftar(kiri, M, "Paling laku", "10 teratas, x = porsi", r.menuList.slice(0, 10).map(([k, v]) => ({ kiri: k, tengah: `${v.qty}x`, kanan: rupiah(v.nilai) })), "Belum ada pesanan.");
  daftar(kanan, M + KOL + SELA, "Belum bayar", utang.length ? `${utang.length} orang` : "", utang.map((o) => ({ kiri: o.nama, tengah: o.kelas.replace(/^(SD|SMP|SMA) (?=\d)/, ""), kanan: rupiah(o.belum), warna: MERAH })), "Semua sudah bayar.");
  daftar(kiri, M, "Per tingkat", "", u.tingkat.map(([k, v]) => ({ kiri: k, tengah: `${v.n} pesanan`, kanan: rupiah(v.nilai) })), "-");

  const dibuat = new Date(Date.now() + 7 * 3_600_000), jumlahHal = doc.getNumberOfPages();
  for (let h = 1; h <= jumlahHal; h++) {
    doc.setPage(h);
    txt(`Dibuat ${dibuat.getUTCDate()} ${BULAN[dibuat.getUTCMonth()]} ${dibuat.getUTCFullYear()}${r.nBatal ? `. ${r.nBatal} pesanan dibatalkan tidak dihitung.` : ""}`, M, 288, { size: 8.5, color: REDUP });
    txt(`Halaman ${h} dari ${jumlahHal}`, M + W, 288, { size: 8.5, color: REDUP, kanan: true });
  }
  unduhBlob(doc.output("blob"), `Laporan Gan En ${BULAN[month]} ${year}.pdf`);
}

/** Unduh PDF satu bulan dengan data terbaru saat diketuk. Bulan berjalan dibandingkan dengan tanggal yang sama bulan lalu. */
export async function unduhPdfBulan(year: number, month: number) {
  const { txs, banding } = await bahan(year, month);
  await unduhPdf(txs, year, month, banding);
}
