import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Calendar, CookingPot, Printer,
  Box, Check, X, Search, Power, AlertCircle,
  ChevronDown, ChevronLeft, ChevronRight, Share2, Copy, Smile, Frown,
} from "lucide-react";
import RailKategori from "../components/RailKategori";
import JamHitung from "../components/JamHitung";
import LembarCetakPO from "../components/LembarCetakPO";
import { t, STRUK_MONO, STRUK_ZIGZAG } from "../../lib/theme";
import { rupiah, itemsText, serviceDateLabel, nextSchoolDayISO, hhmm, autoClosedNow, wibTimeHHMM, wibTodayISO, reopenActiveNow, wibClock, toTitleCase } from "../../lib/format";
import { tingkatColor } from "../../lib/constants";
import type { Transaction, PickupSchedule } from "../../types";


/* ============================================================
   PRE-ORDER (ADMIN) — versi SEDERHANA (untuk mama, gaptek-friendly)
   Satu SESI PO aktif = tanggal + status jadi satu kartu (bukan dua
   saklar terpisah). TANPA filter/dropdown pada daftar. Cuma kotak
   Cari. Daftar utama = preset pertama (mis. "Istirahat 1"), TANPA
   label. Bagian "Ambil beda waktu" untuk preset lainnya. Ketuk
   kartu pesanan = toggle Sudah Dikemas.
   Aturan sebenarnya (buka/tutup/jam tutup/tanggal) ditegakkan di
   SERVER (trigger DB) — lihat supabase/migration_2_session_rules.sql.
   Widget di sini hanya kontrol; kebenaran datanya di server.
   ============================================================ */

type AdminOrder = {
  id: string;
  nama: string;
  tingkat: string;
  kelas: string;
  ambil: string;
  packed: boolean;
  packedAt: string | null;
  masuk: string;
  items: Transaction["items"];
  total: number;
};

type MergedGroup = {
  key: string;
  ids: string[];
  nama: string;
  tingkat: string;
  kelas: string;
  ambil: string;
  allPacked: boolean;
  somePacked: boolean;
  /** Jam kemas TERBARU di antara pesanan dalam grup ini — tercatat otomatis
   * oleh sistem, bukan diketik admin, jadi jadi bukti objektif jam berapa
   * sebenarnya dikemas (mis. Papa/Mama bisa saling cek siapa lambat). */
  packedAt: string | null;
  /** Jam masuk pesanan TERBARU anak ini (ISO), dasar urutan daftar. */
  masuk: string;
  flatItems: Transaction["items"];
  /** Daftar item PER PESANAN — pesanan dobel tampil sebagai 2 daftar
   * terpisah (bukan digabung), supaya ketahuan kalau ortu tak sengaja
   * memesan dua kali. */
  perOrder: Transaction["items"][];
  total: number;
};

function mergeOrders(list: AdminOrder[]): MergedGroup[] {
  const map = new Map<string, MergedGroup & { _orders: AdminOrder[] }>();
  for (const o of list) {
    // Nama dinormalkan (spasi ganda/ujung) supaya pesanan anak yang sama
    // tidak pecah jadi dua kartu hanya karena beda ketikan spasi
    const key = `${o.nama.trim().replace(/\s+/g, " ").toLowerCase()}|${o.kelas.trim().toLowerCase()}|${o.ambil.trim().toLowerCase()}`;
    if (!map.has(key)) map.set(key, { key, ids: [], nama: o.nama, tingkat: o.tingkat, kelas: o.kelas, ambil: o.ambil, allPacked: true, somePacked: false, packedAt: null, masuk: "", flatItems: [], perOrder: [], total: 0, _orders: [] });
    const g = map.get(key)!;
    g.ids.push(o.id);
    g.allPacked = g.allPacked && o.packed;
    g.somePacked = g.somePacked || o.packed;
    if (o.packedAt && (!g.packedAt || o.packedAt > g.packedAt)) g.packedAt = o.packedAt;
    if (o.masuk > g.masuk) g.masuk = o.masuk;
    g.flatItems = [...g.flatItems, ...o.items];
    g.perOrder.push(o.items);
    g.total += o.total;
    g._orders.push(o);
  }
  return Array.from(map.values());
}

/* ---- Filter kelas: SD dipecah SD 1–2 / SD 3–6 (beda cara pengambilan) ---- */
type KelasGroup = "all" | "kb" | "tk" | "sd12" | "sd36" | "smp" | "sma" | "guru";
const KELAS_TABS: { id: KelasGroup; label: string; warna: string | null }[] = [
  { id: "all", label: "Semua", warna: null },
  { id: "kb", label: "KB", warna: tingkatColor("KB") },
  { id: "tk", label: "TK", warna: tingkatColor("TK A") },
  { id: "sd12", label: "SD 1–2", warna: tingkatColor("SD") },
  { id: "sd36", label: "SD 3–6", warna: tingkatColor("SD") },
  { id: "smp", label: "SMP", warna: tingkatColor("SMP") },
  { id: "sma", label: "SMA", warna: tingkatColor("SMA") },
  { id: "guru", label: "Guru", warna: tingkatColor("Guru/Karyawan") },
];
/** Kelompok dari data tersimpan (tingkat + kode kelas, mis. "1A", "TK B1",
 * "KB AI"). Data lama tanpa tingkat ditebak dari angka kelas. */
function kelasGroupOf(tingkat: string, kelas: string): Exclude<KelasGroup, "all"> | null {
  const tg = (tingkat || "").trim();
  const k = (kelas || "").trim().toUpperCase();
  if (tg === "Guru/Karyawan") return "guru";
  if (tg.startsWith("KB") || k.startsWith("KB")) return "kb";
  if (tg.startsWith("TK") || k.startsWith("TK")) return "tk";
  const n = parseInt(k, 10);
  if (tg === "SMP") return "smp";
  if (tg === "SMA") return "sma";
  if (tg === "SD") return n >= 1 && n <= 2 ? "sd12" : "sd36";
  if (n >= 1 && n <= 2) return "sd12";
  if (n >= 3 && n <= 6) return "sd36";
  if (n >= 7 && n <= 9) return "smp";
  if (n >= 10 && n <= 12) return "sma";
  return null;
}

const BULAN_PENDEK_PO: Record<string, string> = { Januari: "Jan", Februari: "Feb", Maret: "Mar", April: "Apr", Mei: "Mei", Juni: "Jun", Juli: "Jul", Agustus: "Agu", September: "Sep", Oktober: "Okt", November: "Nov", Desember: "Des" };
/** "Rabu, 14 Oktober 2026" -> "Rabu, 14 Okt" */
const tglPendekPO = (iso: string) => { const w = serviceDateLabel(iso).split(" "); return w[0] + " " + w[1] + " " + (BULAN_PENDEK_PO[w[2]] ?? w[2]); };

const HARI_P = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"], BLN_3 = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
/** "Jumat, 6 Nov 2026": nama hari penuh, bulan 3 huruf, supaya satu baris dengan jam tutup. */
/** Tanggal kepala: "Rabu, 23 Des"; tahun hanya ditulis bila lebih dari setengah tahun dari hari ini. */
const tglKepala = (iso: string) => { const s = tglRingkas(iso); return Math.abs(Date.parse(iso) - Date.parse(wibTodayISO())) < 180 * 86400000 ? s.replace(/ \d{4}$/, "") : s; };
/** "26 Desember" (tahun hanya bila jauh dari hari ini). */
const tglPanjang = (iso: string) => { const [d, , th] = tglKepala(iso).split(", ")[1].split(" "); return `${d} ${BULAN_PANJANG_PO[Number(iso.slice(5, 7)) - 1]}${th ? " " + th : ""}`; };
const tglRingkas = (iso: string) => { const d = new Date(iso + "T00:00:00"); return isNaN(d.getTime()) ? iso : `${HARI_P[d.getDay()]}, ${d.getDate()} ${BLN_3[d.getMonth()]} ${d.getFullYear()}`; };
export default function PreOrderAdmin({
  serviceDate,
  onServiceDateChange,
  open,
  onToggleOpen,
  autoCloseTime,
  onAutoCloseTimeChange,
  reopenUntil,
  onReopenUntilChange,
  presets,
  schedules,
  transactions,
  onTogglePacked,
  onLihatMenu,
  menuBelumDisimpan,
  onOpenSettings,
  viewDatePilihan,
  onViewDatePilihan,
}: {
  serviceDate: string;
  onServiceDateChange: (d: string) => void;
  open: boolean;
  onToggleOpen: () => void;
  autoCloseTime: string;
  onAutoCloseTimeChange: (t: string) => void;
  reopenUntil: string | null;
  onReopenUntilChange: (iso: string | null) => void;
  presets: string[];
  schedules: PickupSchedule[];
  transactions: Transaction[];
  onTogglePacked: (id: string) => void;
  onLihatMenu: () => void;
  /** true = tanggal sesi belum punya snapshot menu_harian — halaman ortu
   * kosong sampai admin menekan Simpan di tab Menu (kertas PO). */
  menuBelumDisimpan: boolean;
  onOpenSettings?: () => void;
  /** Tanggal lihat yang dipilih (null = tanggal sesi). Disimpan di induk supaya tidak hilang saat pindah tab. */
  viewDatePilihan?: string | null;
  onViewDatePilihan?: (d: string | null) => void;
}) {
  const [q, setQ] = useState("");
  const [tingkatFilter, setTingkatFilter] = useState<KelasGroup>("all");
  const [kalOffset, setKalOffset] = useState(0);
  const [sheet, setSheet] = useState<null | "waktu" | "rekap" | "cetak" | "gantiTanggal" | "jamTutup" | "bagikan" | "sesiTutup" | "yakinBuka">(null);
  /** Tanggal yang DIPILIH tapi belum dikonfirmasi — pindah sesi PO adalah
   * aksi nyata (ortu langsung bisa pesan di tanggal baru), jadi wajib
   * konfirmasi jelas dulu, tidak langsung commit begitu tanggal diketuk. */
  const [pendingDate, setPendingDate] = useState<string | null>(null);
  /** Struk rincian per-item Rekap Masak: ketuk nama menu -> siapa saja yang
   * pesan + jumlahnya (menjawab "siapa yang pesan Bakwan?" tanpa buka
   * satu-satu kartu pesanan). Digabung per anak (nama+kelas) supaya pesanan
   * susulan/dobel tidak tampil sebagai baris terpisah. */
  const [menuDetail, setMenuDetail] = useState<{ name: string; buyers: { nama: string; kelas: string; qty: number }[]; total: number } | null>(null);
  const openMenuDetail = (itemKey: string) => {
    const map = new Map<string, { nama: string; kelas: string; qty: number }>();
    orders.forEach((o) => {
      o.items.forEach((it) => {
        const key = it.name + (it.variant ? " " + it.variant : "");
        if (key !== itemKey) return;
        const buyerKey = `${o.nama.trim().toLowerCase()}|${o.kelas.trim().toLowerCase()}`;
        const existing = map.get(buyerKey);
        if (existing) existing.qty += it.qty;
        else map.set(buyerKey, { nama: o.nama, kelas: o.kelas || o.tingkat, qty: it.qty });
      });
    });
    const buyers = Array.from(map.values()).sort((a, b) => a.nama.localeCompare(b.nama, "id"));
    setMenuDetail({ name: itemKey, buyers, total: buyers.reduce((s, b) => s + b.qty, 0) });
  };
  const [linkCopied, setLinkCopied] = useState(false);
  const poLink = `${window.location.origin}/pesan`;
  const handleCopyLink = () => {
    navigator.clipboard.writeText(poLink).catch(() => {});
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };
  const handleShareLinkWA = () => {
    const text = encodeURIComponent(
      open
        ? `Halo Papa/Mama,\n\nPre-order Kantin Gan En untuk ${serviceDateLabel(serviceDate)} telah dibuka.\n\nSilakan melakukan pemesanan melalui tautan berikut:\n${poLink}\n\nGan En`
        : "Pre-order untuk tanggal ini sudah ditutup."
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };
  const [nowTick, setNowTick] = useState(0);
  const [showLateOnly, setShowLateOnly] = useState(false);
  const [packedFilter, setPackedFilter] = useState<"semua" | "sudah" | "belum">("semua");
  const gantiTanggalRef = useRef<HTMLInputElement>(null);
  /** Jam yang sedang diatur di lembar "Buka lagi sampai" / "Jam tutup"; baru berlaku saat tombolnya ditekan. */
  const [jamAtur, setJamAtur] = useState("08:00");

  useEffect(() => {
    const id = setInterval(() => setNowTick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  // "Buka Lagi" sementara masih berlaku? (re-evaluate tiap 30 detik)
  const reopenNow = useMemo(() => {
    void nowTick;
    return reopenActiveNow(reopenUntil);
  }, [reopenUntil, nowTick]);

  // Sisa waktu ke jam tutup (dasar 24 jam) untuk cincin timer
  const fracSisa = useMemo(() => {
    void nowTick;
    const tutup = reopenNow && reopenUntil ? new Date(reopenUntil).getTime()
      : new Date(`${serviceDate}T${autoCloseTime.length === 5 ? autoCloseTime + ":00" : autoCloseTime}+07:00`).getTime();
    if (isNaN(tutup)) return 1;
    return Math.max(0, Math.min(1, (tutup - Date.now()) / 86400000));
  }, [serviceDate, autoCloseTime, reopenUntil, reopenNow, nowTick]);

  // true jika sesi dibuka tapi jam WIB sudah lewat auto_close_time pada hari
  // serviceDate — dan tidak sedang "Buka Lagi"
  const isAutoClosed = useMemo(() => {
    void nowTick; // re-evaluate tiap 30 detik
    return open && autoClosedNow(serviceDate, autoCloseTime) && !reopenNow;
  }, [open, serviceDate, autoCloseTime, nowTick, reopenNow]);

  /** Sesi = HARI INI dan jam tutup sudah lewat (tanpa "buka lagi"): membuka saklar tidak ada gunanya — langsung kembali "tutup otomatis". */
  const sesiLewatJam = autoClosedNow(serviceDate, autoCloseTime) && !reopenNow;
  /** Hari sesi sudah LEWAT: tidak ada "buka lagi", hanya pindah ke hari lain. */
  const sesiLalu = serviceDate < wibTodayISO();
  /** Hari ini masih bisa dibuka: hari sekolah dan belum lewat jam tutup. */
  const hariIniBisa = ![0, 6].includes(new Date(wibTodayISO() + "T00:00:00").getDay()) && !autoClosedNow(wibTodayISO(), autoCloseTime);
  const bukaTanggal = (d: string) => { if (!open) onToggleOpen(); onServiceDateChange(d); setPendingDate(null); setSheet(null); };
  const onSaklar = () => { if (sesiLewatJam) { setJamAtur(jamDariSekarang(30)); setSheet("sesiTutup"); } else if (!open) setSheet("yakinBuka"); else onToggleOpen(); };
  /** Buka sementara sampai jam ini (WIB, hari ini). Jam tutup biasa tidak berubah. */
  const bukaSampai = (jam: string) => {
    if (!open) onToggleOpen();
    onReopenUntilChange(new Date(`${wibTodayISO()}T${jam}:00+07:00`).toISOString());
    setSheet(null);
  };
  /** Sedang dibuka lagi melewati jam tutup biasa. */
  const diperpanjang = open && reopenNow && !!reopenUntil && autoClosedNow(serviceDate, autoCloseTime);

  // Jam WIB sekarang (HH:MM) — di-refresh tiap 30 detik oleh nowTick
  const currentWIBTime = useMemo(() => {
    void nowTick;
    return wibTimeHHMM();
  }, [nowTick]);

  const defaultAmbil = presets[0] || "Istirahat 1";

  /* Tanggal yang DILIHAT di daftar pesanan — terpisah dari sesi live.
     Geser < > untuk menengok hari lain (kemarin/besok) tanpa pernah
     menyentuh buka/tutup/tanggal sesi PO yang sedang berjalan. */
  const [viewLokal, setViewLokal] = useState<string | null>(null);
  useEffect(() => { setViewLokal(null); }, [serviceDate]);
  const viewDate = (onViewDatePilihan ? viewDatePilihan : viewLokal) ?? serviceDate;
  const setViewDate = (d: string) => {
    const v = d === serviceDate ? null : d;
    if (onViewDatePilihan) onViewDatePilihan(v); else setViewLokal(v);
  };
  const shiftDay = (n: number) => {
    const d = new Date(viewDate + "T00:00:00");
    d.setDate(d.getDate() + n);
    setViewDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  };
  const lihatSesi = viewDate === serviceDate;
  const tanggalLewat = viewDate < wibTodayISO();
  const jumlahPerHari = useMemo(() => {
    const m = new Map<string, number>();
    transactions.forEach((tx) => { if (tx.source === "preorder" && tx.serviceDate && !tx.cancelledAt) m.set(tx.serviceDate, (m.get(tx.serviceDate) ?? 0) + 1); });
    return m;
  }, [transactions]);
  const hariTerakhir = useMemo(() => {
    const m = new Map<string, number>();
    transactions.forEach((tx) => {
      if (tx.source === "preorder" && tx.serviceDate && !tx.cancelledAt) m.set(tx.serviceDate, (m.get(tx.serviceDate) || 0) + 1);
    });
    return Array.from(m.entries()).filter(([d]) => d !== viewDate).sort((x, y) => y[0].localeCompare(x[0])).slice(0, 5);
  }, [transactions, viewDate]);
  const lihatTglRef = useRef<HTMLInputElement>(null);

  const orders: AdminOrder[] = useMemo(
    () =>
      transactions
        .filter((tx) => tx.source === "preorder" && tx.serviceDate === viewDate && !tx.cancelledAt)
        .map((tx) => ({
          id: tx.id,
          nama: tx.customer.nama,
          tingkat: tx.customer.tingkat || "",
          kelas: tx.customer.kelas,
          ambil: tx.waktuAmbil || defaultAmbil,
          packed: !!tx.packed,
          packedAt: tx.packedAt ?? null,
          masuk: tx.createdAt || "",
          items: tx.items,
          total: tx.total,
        })),
    [transactions, viewDate, defaultAmbil]
  );

  const packed = orders.filter((o) => o.packed).length;
  const belum = orders.length - packed;

  const ql = q.toLowerCase().trim();
  const match = (o: AdminOrder) =>
    `${o.nama} ${o.tingkat} ${o.kelas}`.toLowerCase().includes(ql) &&
    (tingkatFilter === "all" || kelasGroupOf(o.tingkat, o.kelas) === tingkatFilter);

  // Jam waktu ambil (HH:MM) untuk grup ini — Guru/Karyawan hanya dicek
  // jika byTingkat diisi eksplisit.
  const jamAmbilFor = (g: MergedGroup): string | null => {
    if (!schedules.length) return null;
    const sched = schedules.find(s => s.name === g.ambil);
    if (!sched) return null;
    const time = g.tingkat === "Guru/Karyawan"
      ? sched.byTingkat?.[g.tingkat]
      : (sched.byTingkat?.[g.tingkat] || sched.defaultTime);
    return time || null;
  };
  // Deteksi telat (BELUM dikemas): berdasarkan TANGGAL LAYANAN yang sedang
  // dilihat, bukan disamaratakan jadi "hanya hari ini". Sesi BESOK (viewDate
  // > hari ini) belum bisa telat. Sesi yang tanggalnya sudah LEWAT (viewDate
  // < hari ini) otomatis telat kalau belum dikemas — harinya sudah berakhir.
  // Sesi HARI INI dibandingkan jam WIB sekarang vs jam waktu ambil.
  const isGroupLate = (g: MergedGroup): boolean => {
    if (g.allPacked) return false;
    const time = jamAmbilFor(g);
    if (!time) return false;
    const today = wibTodayISO();
    if (viewDate > today) return false;
    if (viewDate < today) return true;
    return currentWIBTime > time;
  };
  /** Telat tetap telat: SUDAH dikemas tapi jam kemasnya (jam server, tak
   * bisa diubah) lewat dari jam ambil pada tanggal layanannya → pil merah
   * berisi jam. Berlaku juga saat menengok riwayat hari lain, karena
   * dihitung dari data tersimpan, bukan jam sekarang. Dikemas H-1
   * (disiapkan lebih awal) TIDAK dihitung telat. */
  const isPackedLate = (g: MergedGroup): boolean => {
    if (!g.allPacked || !g.packedAt) return false;
    const time = jamAmbilFor(g);
    if (!time) return false;
    const packedDateWib = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(g.packedAt));
    if (packedDateWib < viewDate) return false;
    if (packedDateWib > viewDate) return true;
    return wibClock(g.packedAt) > time;
  };

  // Filter Sudah/Belum Dikemas dari kotak ringkasan (grup campuran dihitung Belum)
  const byPacked = (g: MergedGroup) =>
    packedFilter === "semua" || (packedFilter === "sudah" ? g.allPacked : !g.allPacked);
  // Urut JAM MASUK, terbaru paling BAWAH (kebiasaan Mama). Anak yang memesan lagi ikut turun, supaya pesanan barunya tidak terselip.
  // Yang telat TIDAK dinaikkan; saringannya = baris merah "N pesanan lewat waktu ambil".
  const rawSemua = mergeOrders(orders.filter(match)).sort((a, b) => a.masuk.localeCompare(b.masuk));
  const utama = (showLateOnly ? rawSemua.filter(isGroupLate) : rawSemua).filter(byPacked);
  const lateCount = rawSemua.filter(isGroupLate).length;

  const handleGroupTap = (g: MergedGroup) => {
    const shouldBePacked = !g.allPacked;
    orders.forEach((o) => {
      if (g.ids.includes(o.id) && o.packed !== shouldBePacked) {
        onTogglePacked(o.id);
      }
    });
  };

  const dateLabel = useMemo(() => serviceDateLabel(serviceDate), [serviceDate]);

  const pickNextSchoolDay = () => setPendingDate(nextSchoolDayISO());

  /** Pindah tanggal TIDAK PERNAH ikut membuka sesi — buka/tutup murni
   * manual, terpisah dari tanggal. Kalau sesi sedang Dibuka, paksa Tutup
   * dulu saat tanggal pindah; admin wajib ketuk "Dibuka" sendiri lagi
   * untuk tanggal barunya. Mencegah sesi "kebuka sendiri" tanpa disadari. */
  const confirmPendingDate = (bukaSekalian: boolean) => {
    if (!pendingDate) return;
    // bukaSekalian = Mama sendiri yang memilih langsung membuka untuk tanggal baru; selain itu tetap TUTUP (aturan lama).
    if (bukaSekalian ? !open : open) onToggleOpen();
    onServiceDateChange(pendingDate);
    setPendingDate(null);
    setSheet(null);
  };

  return (
    <div style={{ background: t.bg, color: t.text, minHeight: "100%" }}>
      <div style={{ maxWidth: 460, margin: "0 auto", padding: "0 0 90px" }}>

        {/* KEPALA KUNING (pemilik 26 Des, susunan C): hanya hari + tanggal + saklar dan kapsul tiga angka. Seluruh bagian atas maks. ±25% layar. */}
        {/* Tepi segaris: kapsul dan kolom cari sama-sama mulai 16px dari kiri; lengkung sepusat: luar 32 = kapsul 16 + jarak 16. */}
        <div style={{ background: t.primary, borderRadius: "0 0 32px 32px", padding: "10px 16px 16px" }}>
          <div className="flex items-center justify-between" style={{ gap: 8, padding: "0 4px" }}>
            {/* TANPA judul halaman (nav bawah sudah menunjukkannya): tanggal di baris teratas, status menyatu dengan saklar di kanan. */}
            {/* Ketuk = kalender; jam tutup juga diatur DI DALAM lembar kalender itu, tidak tampil di kepala. */}
            <button onClick={() => { setKalOffset(0); setSheet("gantiTanggal"); }} aria-label="Ganti tanggal"
              style={{ minHeight: 48, minWidth: 0, padding: 0, border: "none", background: "transparent", cursor: "pointer", fontFamily: "inherit", textAlign: "left", color: t.text }}>
              {/* Hari di atas tanggal. Tulisan status HANYA saat tutup; saat dibuka cukup saklar hijau (pemilik 26 Des). */}
              <span style={{ display: "block", fontSize: 15, fontWeight: 600, lineHeight: 1.35, whiteSpace: "nowrap" }}>
                {tglKepala(viewDate).split(", ")[0]}
                {lihatSesi && diperpanjang && <span> · sampai {wibClock(reopenUntil!)}</span>}
                {lihatSesi && (isAutoClosed || !open) && <span style={{ color: t.error }}> · {sesiLalu ? "sudah lewat" : sesiLewatJam ? `tutup jam ${hhmm(autoCloseTime)}` : "ditutup"}</span>}
              </span>
              <span className="flex items-center" style={{ gap: 5, fontSize: 23, fontWeight: 800, letterSpacing: "-.025em", lineHeight: 1.2, whiteSpace: "nowrap" }}>{tglPanjang(viewDate)} <ChevronDown size={20} strokeWidth={2.4} style={{ flex: "none" }} /></span>
            </button>
            {/* Status sesi: saklar ON/OFF berbentuk pil dengan tulisan status di kirinya.
                Hijau = dibuka · merah = ditutup · merah lembut berbingkai = tutup otomatis.
                Gear Pengaturan TIDAK ada di halaman ini (tetap ada di tab lain) — mengurangi keramaian. */}
            {!lihatSesi ? (
              <div className="flex items-center" style={{ flex: "none", gap: 12 }}>
              {/* Kembali SELALU di kanan atas saat melihat tanggal lain. TANPA panah dan TANPA tanggal: menabrak panah tanggal di kiri (pemilik 26 Des). */}
              <button onClick={() => setViewDate(serviceDate)} aria-label={"Kembali ke " + serviceDateLabel(serviceDate)}
                style={{ minHeight: 44, padding: 0, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
                <span style={{ display: "block", padding: "7px 14px", borderRadius: 12, background: t.primaryLight, color: t.text, fontSize: 14.5, fontWeight: 700, lineHeight: 1.3, whiteSpace: "nowrap" }}>{serviceDate === wibTodayISO() ? "Hari ini" : "Kembali"}</span>
              </button>
              {!tanggalLewat && (
              /* Saklar mati untuk tanggal lain: ketuk = konfirmasi pindah sesi ke tanggal ini (tidak langsung membuka). */
              <button onClick={() => { setPendingDate(viewDate); setSheet("gantiTanggal"); }} aria-label={"Buka pemesanan untuk " + serviceDateLabel(viewDate)} className="flex items-center"
                style={{ flex: "none", gap: 8, minHeight: 44, fontFamily: "inherit", padding: 0, background: "transparent", border: "none", cursor: "pointer" }}>
                <span style={{ flex: "none", display: "block", position: "relative", width: 46, height: 26, borderRadius: 999, background: t.garisKelompok }}>
                  <span style={{ position: "absolute", top: 3, left: 3, width: 20, height: 20, borderRadius: "50%", background: "#fff", display: "grid", placeItems: "center", color: t.text2 }}><Power size={12} strokeWidth={3} /></span>
                </span>
              </button>
              )}
              </div>
            ) : (
            <div className="flex items-center" style={{ flex: "none", gap: 10 }}>
            <button onClick={onSaklar}
              aria-label={isAutoClosed ? "Pre-order tutup otomatis, ketuk untuk pilihan" : open ? "Pre-order dibuka, ketuk untuk menutup" : "Pre-order ditutup, ketuk untuk membuka"}
              title={isAutoClosed ? "Tutup otomatis" : open ? "Dibuka" : "Ditutup"}
              className="flex items-center"
              style={{ flex: "none", gap: 8, minHeight: 44, padding: 0, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
              {/* Saklar PIL: lintasan kapsul + kenop berikon power. Dibuka = hijau, kenop di kanan; ditutup = merah, kenop di kiri;
                  tutup otomatis = merah lembut berbingkai, kenop di kiri. */}
              <span style={{ flex: "none", position: "relative", width: 46, height: 26, borderRadius: 999,
                background: isAutoClosed ? t.errorBg : open ? t.success : t.error }}>
                <span style={{ position: "absolute", top: 3, left: open && !isAutoClosed ? 23 : 3, width: 20, height: 20, borderRadius: "50%", background: "#fff", display: "grid", placeItems: "center",
                  color: isAutoClosed || !open ? t.error : t.successText }}>
                  <Power size={12} strokeWidth={3} />
                </span>
              </span>
            </button>
            </div>
            )}
          </div>

          {/* Tiga angka = saring cepat: SATU kapsul terang, angka di atas nama, yang aktif di bagian putih. Sengaja lebih kecil dari tanggal. */}
          <div className="flex" style={{ marginTop: 10, background: t.primaryLight, borderRadius: 16, padding: 3 }}>
            {([["semua", "Pesanan", orders.length, t.text], ["sudah", "Sudah", packed, t.successText], ["belum", "Belum", belum, t.error]] as const).map(([id, l, n, w]) => {
              const on = packedFilter === id;
              return (
                <button key={id} onClick={() => setPackedFilter(on ? "semua" : id)} aria-pressed={on}
                  style={{ flex: 1, minHeight: 46, padding: "4px 0 5px", border: "none", borderRadius: 13, background: on ? t.surface : "transparent", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
                  <span style={{ display: "block", fontSize: 19, fontWeight: 800, lineHeight: 1.15, letterSpacing: "-.02em", color: w }}>{n}</span>
                  <span style={{ display: "block", fontSize: 13.5, fontWeight: on ? 700 : 500, lineHeight: 1.25, color: t.text }}>{l}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ padding: "0 0 16px" }}>
        {/* CARI selalu terbuka (kotak bekal datang acak) + tiga ikon alat sebaris, lalu KELAS satu baris sendiri (jangan digabung dengan angka, jangan jadi tombol pilihan).
            Keduanya menempel di atas saat daftar digulir. */}
        <div style={{ position: "sticky", top: 0, zIndex: 11, background: t.bg, padding: "14px 10px 4px" }}>
          <div className="flex items-center" style={{ gap: 6, padding: "0 0 0 6px" }}>
            <div className="flex items-center gap-2" style={{ flex: 1, minWidth: 0, background: t.surface, borderRadius: 16, padding: "0 14px", height: 44, boxSizing: "border-box" }}>
              <Search size={18} color={t.text2} style={{ flex: "none" }} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama…" aria-label="Cari nama pemesan"
                style={{ border: "none", outline: "none", background: "transparent", fontSize: 16, width: "100%", minWidth: 0, color: t.text, fontFamily: "inherit" }} />
              {q && <X size={20} color={t.text2} style={{ cursor: "pointer", flex: "none" }} aria-label="Hapus pencarian" onClick={() => setQ("")} />}
            </div>
            <div className="flex" style={{ flex: "none" }}>
              {([[Share2, "bagikan", "Bagikan Link"], [CookingPot, "rekap", "Rekap Masak"], [Printer, "cetak", "Cetak"]] as const).map(([Ic, sh, aria]) => (
                <button key={sh} onClick={() => setSheet(sh)} aria-label={aria} title={aria}
                  style={{ width: 40, height: 44, padding: 0, border: "none", background: "none", display: "grid", placeItems: "center", cursor: "pointer", color: t.text }}>
                  <Ic size={21} strokeWidth={1.9} />
                </button>
              ))}
            </div>
          </div>
          <RailKategori<KelasGroup> kecil pilihan={KELAS_TABS} nilai={tingkatFilter} onPilih={setTingkatFilter} />
        </div>

        {/* Daftar utama — preset pertama, TANPA label */}
        <div>
          <div style={{ padding: "0 16px" }}>
          {/* Guard: menu tanggal sesi belum disimpan → halaman ortu kosong */}
          {menuBelumDisimpan && (
            <button onClick={onLihatMenu} className="flex items-center gap-2"
              style={{ width: "100%", padding: "11px 14px", marginBottom: 10, background: t.primaryLight, border: "none", borderRadius: 12, color: t.amberText, fontWeight: 700, fontSize: 13.5, cursor: "pointer", textAlign: "left" }}>
              <AlertCircle size={16} style={{ flex: "none" }} />
              <span style={{ flex: 1 }}>Menu belum disimpan</span>
              <span className="flex items-center" style={{ gap: 2 }}>Atur <ChevronRight size={16} /></span>
            </button>
          )}

          {/* Banner pesanan telat — sticky, diketuk untuk toggle filter */}
          {lateCount > 0 && (
            <button onClick={() => setShowLateOnly(v => !v)} className="flex items-center gap-2"
              style={{ width: "100%", minHeight: 44, padding: "0 2px", marginBottom: 4, background: "transparent", color: t.error, border: "none", fontWeight: 600, fontSize: 14.5, cursor: "pointer", fontFamily: "inherit" }}>
              <AlertCircle size={16} />
              <span style={{ flex: 1, textAlign: "left" }}>
                {showLateOnly ? "← Semua pesanan" : `${lateCount} pesanan lewat waktu ambil`}
              </span>
            </button>
          )}

          </div>
          {utama.length === 0 ? (
            <div style={{ textAlign: "center", padding: "24px 0", color: t.text2, fontSize: 14 }}>{q ? "Tidak ada yang cocok." : "Belum ada pesanan."}</div>
          ) : utama.map((g, i) => (
            <MergedOrderCard key={g.key} alt={i % 2 === 1} g={g} onTap={() => handleGroupTap(g)} isLate={isGroupLate(g)} packedLate={isPackedLate(g)} lateTime={jamAmbilFor(g)} />
          ))}

        </div>
        </div>
      </div>

      {/* Sheets */}
      {sheet === "gantiTanggal" && (
        <Sheet title="Tanggal" onClose={() => { setSheet(null); setPendingDate(null); }}>
          {pendingDate ? (
            /* Konfirmasi wajib: pindah sesi = aksi nyata, ortu bisa langsung
               pesan di tanggal baru. Jelaskan juga status buka/tutup yang
               akan berlaku, supaya tidak "kebuka sendiri" tanpa disadari. */
            <div>
              <div style={{ fontSize: 15, lineHeight: 1.6, marginBottom: 4 }}>
                Pindahkan sesi Pre-order ke
              </div>
              <div style={{ fontSize: 21, fontWeight: 800, color: t.amberText, marginBottom: 12 }}>
                {serviceDateLabel(pendingDate)}?
              </div>
              <div style={{ fontSize: 15, lineHeight: 1.55, color: t.text, background: t.primaryLight, borderRadius: 12, padding: 14, marginBottom: 14 }}>
                Pilih: <b>Pindahkan dan Buka</b> = orang tua langsung bisa memesan. <b>Pindahkan saja</b> = pemesanan tetap TUTUP; buka sendiri nanti lewat saklar di kanan atas.
              </div>
              <div className="flex flex-col gap-2">
                {!autoClosedNow(pendingDate, autoCloseTime) && (
                  <button onClick={() => confirmPendingDate(true)}
                    style={{ width: "100%", height: 54, borderRadius: 12, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 800, fontSize: 15.5, cursor: "pointer" }}>
                    Ya, Pindahkan dan Buka
                  </button>
                )}
                <button onClick={() => confirmPendingDate(false)}
                  style={{ width: "100%", height: 50, borderRadius: 12, border: `1.5px solid ${t.border}`, background: t.surface, color: t.text, fontWeight: 700, fontSize: 15, cursor: "pointer" }}>
                  Pindahkan saja (tetap tutup)
                </button>
                <button onClick={() => { if (pendingDate === viewDate) setSheet(null); setPendingDate(null); }}
                  style={{ width: "100%", height: 44, border: "none", background: "transparent", color: t.text2, fontWeight: 700, fontSize: 15, cursor: "pointer" }}>
                  Batal
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Kalender bulan: ketuk tanggal = LIHAT pesanan hari itu (hanya melihat). Warna = banyaknya pesanan. */}
              <KalenderPO viewDate={viewDate} offset={kalOffset} onOffset={setKalOffset} jumlah={jumlahPerHari}
                onPilih={(d) => { setViewDate(d); setSheet(null); }} />
              <button onClick={() => { setJamAtur(diperpanjang ? wibClock(reopenUntil!) : hhmm(autoCloseTime)); setSheet(diperpanjang ? "sesiTutup" : "jamTutup"); }} aria-label={`${diperpanjang ? "Buka sampai " + wibClock(reopenUntil!) : "Jam tutup " + hhmm(autoCloseTime)}, ketuk untuk mengubah`} className="flex items-center"
                style={{ width: "100%", minHeight: 56, gap: 10, marginTop: 14, padding: "0 2px", border: "none", borderTop: `1px solid ${t.divider}`, borderBottom: `1px solid ${t.divider}`, background: "transparent", cursor: "pointer", fontFamily: "inherit", color: t.text, textAlign: "left" }}>
                <JamHitung size={18} beku={!open || isAutoClosed} warn={false} frac={fracSisa} />
                <span style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{diperpanjang ? "Buka sampai" : "Jam tutup"}</span>
                <span style={{ fontSize: 17, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{diperpanjang ? wibClock(reopenUntil!) : hhmm(autoCloseTime)}</span>
                <ChevronRight size={18} color={t.text2} />
              </button>
              <div style={{ height: 14 }} />

              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Pindahkan sesi ke</div>
              <button onClick={pickNextSchoolDay} className="flex items-center justify-center gap-2"
                style={{ width: "100%", height: 56, borderRadius: 14, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 800, fontSize: 15, cursor: "pointer" }}>
                <Calendar size={18} /> Hari Sekolah Berikutnya
              </button>
              <div style={{ textAlign: "center", fontSize: 12, color: t.textDis, margin: "12px 0" }}>atau</div>
              {/* Pola wajib CLAUDE.md: input date overlay inset:0 MENERIMA ketukan
                  langsung (bukan pointerEvents:none + skrip pembuka yang gagal
                  senyap di HP). showPicker di onClick = pemanis desktop. Memilih
                  tanggal di sini TIDAK langsung commit — lihat langkah konfirmasi
                  di atas, supaya tidak ada sesi yang "kebuka sendiri" tanpa sadar. */}
              <div className="flex items-center gap-3"
                style={{ position: "relative", height: 56, borderRadius: 14, border: `1.5px solid ${t.border}`, background: t.surface, padding: "0 16px", cursor: "pointer" }}>
                <Calendar size={18} color={t.amberText} />
                <span style={{ fontWeight: 700, fontSize: 15 }}>Pilih tanggal lain</span>
                <input
                  ref={gantiTanggalRef}
                  type="date"
                  value={serviceDate}
                  onChange={(e) => { if (e.target.value) setPendingDate(e.target.value); }}
                  onClick={() => { try { gantiTanggalRef.current?.showPicker?.(); } catch { /* native fallback */ } }}
                  aria-label="Pilih tanggal lain"
                  style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", width: "100%", height: "100%" }}
                />
              </div>
            </>
          )}
        </Sheet>
      )}
      {sheet === "sesiTutup" && sesiLalu && (
        <Sheet title={`${tglPanjang(serviceDate)} sudah lewat`} onClose={() => setSheet(null)}>
          <div className="flex flex-col gap-2">
            {[...(hariIniBisa ? [wibTodayISO()] : []), nextSchoolDayISO()].map((d, i) => (
              <button key={d} onClick={() => bukaTanggal(d)}
                style={{ width: "100%", height: 56, borderRadius: 14, border: i ? `1.5px solid ${t.primaryLine}` : "none", background: i ? t.primaryLight : t.primary, color: t.onPrimary, fontWeight: 800, fontSize: 16, cursor: "pointer", fontFamily: "inherit" }}>
                Buka {d === wibTodayISO() ? "hari ini" : tglKepala(d)}
              </button>
            ))}
            <button onClick={() => { setKalOffset(0); setSheet("gantiTanggal"); }}
              style={{ width: "100%", height: 56, borderRadius: 14, border: `1.5px solid ${t.border}`, background: t.surface, color: t.text, fontWeight: 700, fontSize: 16, cursor: "pointer", fontFamily: "inherit" }}>
              Tanggal lain
            </button>
          </div>
        </Sheet>
      )}
      {sheet === "sesiTutup" && !sesiLalu && (() => {
        const lewat = jamAtur <= currentWIBTime;
        return (
        <Sheet polos title={`${diperpanjang ? "Buka sampai" : "Buka lagi"}, ${tglKepala(serviceDate).replace(",", "")}`} onClose={() => setSheet(null)}>
          <RodaJam jam={jamAtur} onUbah={setJamAtur} />
          <button onClick={() => { if (!lewat) bukaSampai(jamAtur); }} aria-disabled={lewat}
            style={{ width: "100%", height: 56, marginTop: 18, borderRadius: 16, border: "none", background: lewat ? t.bg : t.primary, color: lewat ? t.text2 : t.onPrimary, fontWeight: 700, fontSize: 17, cursor: "pointer", fontFamily: "inherit" }}>
            {lewat ? "Jam sudah lewat" : "Buka"}
          </button>
        </Sheet>
        );
      })()}
      {sheet === "yakinBuka" && (
        <Sheet title="Buka Pre-order?" onClose={() => setSheet(null)}>
          <button onClick={() => { onToggleOpen(); setSheet(null); }}
            style={{ width: "100%", height: 54, borderRadius: 14, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 800, fontSize: 16, cursor: "pointer", fontFamily: "inherit" }}>
            Buka
          </button>
        </Sheet>
      )}
      {sheet === "jamTutup" && (
        <Sheet polos title="Jam tutup setiap hari" onClose={() => setSheet(null)}>
          <RodaJam jam={jamAtur} onUbah={setJamAtur} />
          <button onClick={() => { onAutoCloseTimeChange(jamAtur + ":00"); setSheet(null); }}
            style={{ width: "100%", height: 56, marginTop: 18, borderRadius: 16, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 700, fontSize: 17, cursor: "pointer", fontFamily: "inherit" }}>
            Simpan
          </button>
        </Sheet>
      )}
      {sheet === "bagikan" && (
        <Sheet title="Bagikan Link Pemesanan" onClose={() => setSheet(null)}>
          <div style={{ fontSize: 14, color: t.text2, marginBottom: 12 }}>
            Link untuk {serviceDateLabel(serviceDate)}.
          </div>
          <div style={{ background: t.surfaceSoft, border: `1px solid ${t.border}`, borderRadius: 10, padding: "12px 14px", fontSize: 14, color: t.text2, wordBreak: "break-all", marginBottom: 14 }}>{poLink}</div>
          <div className="flex gap-2">
            <button onClick={handleCopyLink} className="flex items-center justify-center gap-2"
              style={{ flex: 1, height: 52, borderRadius: 12, border: `1.5px solid ${t.border}`, background: t.surface, color: t.text, fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
              {linkCopied ? <Check size={18} /> : <Copy size={18} />} {linkCopied ? "Tersalin!" : "Salin Link"}
            </button>
            <button onClick={handleShareLinkWA} className="flex items-center justify-center gap-2"
              style={{ flex: 1, height: 52, borderRadius: 12, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
              <Share2 size={18} /> WhatsApp
            </button>
          </div>
        </Sheet>
      )}
      {sheet === "rekap" && (
        <Sheet title="Rekap Masak" onClose={() => setSheet(null)}>
          <div style={{ fontSize: 13, color: t.text2, marginBottom: 6 }}>{serviceDateLabel(viewDate)} · semua pesanan</div>
          {Object.entries(
            orders.reduce<Record<string, number>>((acc, o) => {
              o.items.forEach((it) => { const k = it.name + (it.variant ? " " + it.variant : ""); acc[k] = (acc[k] || 0) + it.qty; });
              return acc;
            }, {})
          ).sort((a, b) => a[0].localeCompare(b[0], "id")).map(([name, qty]) => (
            <button key={name} onClick={() => openMenuDetail(name)}
              className="flex items-center justify-between" style={{ width: "100%", padding: "13px 0", borderBottom: `1px solid ${t.divider}`, background: "transparent", border: "none", borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: t.divider, cursor: "pointer", textAlign: "left" }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{toTitleCase(name)}</span>
              <span style={{ fontSize: 20, fontWeight: 800 }}>{qty}</span>
            </button>
          ))}
          {orders.length === 0 && <div style={{ textAlign: "center", padding: "24px 0", color: t.text2, fontSize: 14 }}>Belum ada pesanan.</div>}
          <div style={{ fontSize: 12.5, color: t.text2, marginTop: 14 }}>Ketuk nama menu untuk melihat siapa saja yang pesan.</div>
        </Sheet>
      )}
      {sheet === "cetak" && (
        <LembarCetakPO tanggal={serviceDateLabel(viewDate)} kunci={viewDate} onClose={() => setSheet(null)}
          grup={mergeOrders(orders).map((g) => ({ nama: g.nama, tingkat: g.tingkat, kelas: g.kelas, ambil: g.ambil, allPacked: g.allPacked, items: g.flatItems, jumlahPesanan: g.perOrder.length, kode: g.ids.map((id) => transactions.find((x) => x.id === id)?.orderNo || ""),
            pesanan: g.ids.map((id, i) => { const tx = transactions.find((x) => x.id === id); return { masuk: tx?.createdAt || "", items: g.perOrder[i] ?? [], kode: tx?.orderNo || "" }; }) }))} />
      )}

      {/* Popup struk RINCIAN PER-MENU (dari Rekap Masak) — siapa saja yang
          pesan menu ini + jumlahnya. Melayang di tengah seperti struk lain. */}
      {menuDetail && (
        <div style={{ position: "fixed", inset: 0, zIndex: 85, display: "grid", placeItems: "center", padding: 20 }}>
          <div onClick={() => setMenuDetail(null)} style={{ position: "absolute", inset: 0, background: "rgba(47,42,36,.4)" }} />
          <div style={{ position: "relative", width: "100%", maxWidth: 330, filter: "drop-shadow(0 12px 30px rgba(47,42,36,.32))" }}>
            <div style={{ background: t.surface, clipPath: STRUK_ZIGZAG, padding: "20px 18px 18px", fontWeight: 600 }}>
              <div style={{ textAlign: "center", fontSize: 15, fontWeight: 800 }}>{toTitleCase(menuDetail.name)}</div>
              <div style={{ borderTop: `1.5px dashed ${t.border}`, margin: "10px 0" }} />
              {menuDetail.buyers.length === 0 ? (
                <div style={{ textAlign: "center", fontSize: 13, color: t.text2, padding: "8px 0" }}>Belum ada yang pesan.</div>
              ) : menuDetail.buyers.map((b, i) => (
                <div key={i} className="flex justify-between" style={{ fontSize: 13, lineHeight: 1.85, gap: 8 }}>
                  <span>{b.nama} {b.kelas}</span>
                  <span style={{ flex: "none" }}>({b.qty})</span>
                </div>
              ))}
              <div style={{ borderTop: `1.5px dashed ${t.border}`, margin: "10px 0" }} />
              <div className="flex justify-between" style={{ fontSize: 14, fontWeight: 800 }}>
                <span>TOTAL</span><span>{menuDetail.total}</span>
              </div>
            </div>
            <button onClick={() => setMenuDetail(null)} aria-label="Tutup rincian menu"
              style={{ position: "absolute", top: -12, right: -8, width: 42, height: 42, borderRadius: "50%", border: `1.5px solid ${t.border}`, background: t.surface, color: t.text2, cursor: "pointer", display: "grid", placeItems: "center", boxShadow: "0 4px 12px rgba(47,42,36,.2)" }}>
              <X size={19} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---- bits ---- */
function ItemLines({ items }: { items: Transaction["items"] }) {
  return (
    <>
      {items.map((it, i) => (
        <div key={i} style={{ fontWeight: 500, fontSize: 15, lineHeight: 1.6, color: "inherit" }}>
          {toTitleCase(it.name)}{it.variant ? ` (${it.variant})` : ""} ×{it.qty}
        </div>
      ))}
    </>
  );
}

function MergedOrderCard({ g, alt, onTap, isLate, packedLate, lateTime }: { g: MergedGroup; alt?: boolean; onTap: () => void; isLate?: boolean; packedLate?: boolean; lateTime?: string | null }) {
  const partial = g.somePacked && !g.allPacked;
  const checkBg = g.allPacked ? t.success : partial ? t.primary : t.surface;
  const checkBorder = g.allPacked ? t.success : partial ? t.primary : t.border;
  const late = isLate && !g.allPacked;
  return (
    /* BARIS di dalam lembar (bukan kartu): selang-seling polos / hijau SANGAT muda, tanpa bingkai, bayangan, atau garis tengah. */
    <div style={{ background: alt ? t.successBg : "transparent", borderRadius: 18, margin: "0 10px", padding: "14px 10px" }}>
      <div className="flex" style={{ gap: 6, alignItems: "flex-start" }}>
        {/* HANYA kotak centang ini yang menandai dikemas / mengembalikan.
            Area ketuk 44px; mengetuk bagian kartu lain tidak melakukan apa-apa. */}
        <button onClick={onTap} aria-label={g.allPacked ? `Kembalikan ${g.nama} ke belum dikemas` : `Tandai ${g.nama} sudah dikemas`} aria-pressed={g.allPacked}
          style={{ width: 44, height: 44, margin: "-8px 0 -8px -10px", border: "none", background: "none", display: "grid", placeItems: "center", padding: 0, flex: "none", cursor: "pointer" }}>
          <span style={{ width: 26, height: 26, borderRadius: 8, display: "grid", placeItems: "center",
            background: checkBg, border: `1.5px solid ${g.allPacked || partial ? checkBorder : t.text2}`, color: t.surface }}>
            {g.allPacked && <Check size={17} strokeWidth={3} />}
            {partial && <span style={{ width: 12, height: 2.5, background: t.text, borderRadius: 2, display: "block" }} />}
          </span>
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.25, overflowWrap: "break-word", textDecoration: g.allPacked ? "line-through" : "none", color: g.allPacked ? t.text2 : t.text }}>{g.nama}</div>
          <div style={{ marginTop: 1, fontSize: 14.5, fontWeight: 500, color: t.text2, lineHeight: 1.4 }}>
            <b style={{ fontWeight: 700, color: g.allPacked ? t.text2 : t.text }}>{g.kelas || g.tingkat}</b> · {g.ambil}{g.ids.length > 1 ? ` · ${g.ids.length} pesanan` : ""}
          </div>
        </div>
        {/* Telat = merah (jam = batas waktu ambil). Dikemas = jam SERVER otomatis
            (bukti objektif): hijau Smile tepat waktu, merah Frown bila telat. */}
        {(late || (g.allPacked && g.packedAt)) && (
          <div style={{ flex: "none", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2, paddingTop: 2 }}>
            {late && (
              <span className="flex items-center gap-1" aria-label={`Telat, lewat ${lateTime ?? ""}`}
                style={{ color: t.error, fontSize: 13.5, fontWeight: 600 }}>
                <Frown size={16} />{lateTime ? <span style={{ fontFamily: STRUK_MONO, fontWeight: 500 }}>{lateTime}</span> : " Telat"}
              </span>
            )}
            {g.allPacked && g.packedAt && (
              <span className="flex items-center gap-1" aria-label={`Dikemas ${wibClock(g.packedAt)}${packedLate ? ", telat" : ""}`}
                style={{ color: packedLate ? t.error : t.successText, fontSize: 13.5, fontWeight: 600 }}>
                {packedLate ? <Frown size={16} /> : <Smile size={16} />}
                <span style={{ fontFamily: STRUK_MONO, fontWeight: 500 }}>{wibClock(g.packedAt)}</span>
              </span>
            )}
          </div>
        )}
      </div>
      {/* Isi pesanan, sejajar dengan nama */}
      <div style={{ paddingLeft: 40, marginTop: 6, color: g.allPacked ? t.text2 : t.text }}>
        <div>
          {g.perOrder.length <= 1 ? (
            <ItemLines items={g.flatItems} />
          ) : (
            /* Pesanan dobel/tripel: daftar per pesanan DIPISAH, tidak digabung —
               supaya langsung kelihatan kalau ortu tak sengaja pesan 2× */
            /* Satu strip vertikal per pesanan: hanya muncul kalau ada 2 pesanan atau lebih. */
            g.perOrder.map((items, oi) => (
              <div key={oi} style={{ marginBottom: oi < g.perOrder.length - 1 ? 12 : 0, paddingLeft: 10, borderLeft: `4px solid ${t.garisKelompok}` }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: t.text2 }}>Pesanan {oi + 1}</div>
                <ItemLines items={items} />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
const keMenit = (jam: string) => { const [h, m] = jam.split(":").map(Number); return h * 60 + m; };
const keJam = (menit: number) => { const x = Math.max(0, Math.min(23 * 60 + 55, menit)); return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
/** Jam WIB sekarang + n menit, dibulatkan ke atas ke kelipatan 5; tidak melewati tengah malam. */
const jamDariSekarang = (n: number) => keJam(Math.ceil((keMenit(wibTimeHHMM()) + n) / 5) * 5);

const TINGGI_RODA = 46;
/** Satu roda angka gaya alarm HP: digeser dan berhenti sendiri di angka; angka lain boleh diketuk. */
function Roda({ pilihan, nilai, onUbah, label }: { pilihan: string[]; nilai: string; onUbah: (v: string) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // Posisi awal saja; setelah itu roda yang menentukan nilainya.
  useLayoutEffect(() => { if (ref.current) ref.current.scrollTop = Math.max(0, pilihan.indexOf(nilai)) * TINGGI_RODA; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={ref} role="listbox" aria-label={label} className="roda-jam"
      onScroll={(e) => { const v = pilihan[Math.max(0, Math.min(pilihan.length - 1, Math.round(e.currentTarget.scrollTop / TINGGI_RODA)))]; if (v !== nilai) onUbah(v); }}
      style={{ position: "relative", width: 78, height: TINGGI_RODA * 3, overflowY: "auto", overscrollBehavior: "contain", scrollSnapType: "y mandatory", scrollbarWidth: "none" }}>
      <div style={{ height: TINGGI_RODA }} />
      {pilihan.map((p, i) => {
        const on = p === nilai;
        return (
          <div key={p} role="option" aria-selected={on} onClick={() => ref.current?.scrollTo({ top: i * TINGGI_RODA, behavior: "smooth" })}
            style={{ height: TINGGI_RODA, scrollSnapAlign: "center", display: "grid", placeItems: "center", cursor: "pointer", fontSize: on ? 29 : 21, fontWeight: on ? 700 : 500, letterSpacing: "-.02em", color: on ? t.text : t.textDis }}>{p}</div>
        );
      })}
      <div style={{ height: TINGGI_RODA }} />
    </div>
  );
}
const JAM_RODA = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MENIT_RODA = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));
/** Dua roda: JAM dan MENIT (kelipatan 5) digeser sendiri-sendiri (pilihan pemilik 26 Des). */
function RodaJam({ jam, onUbah }: { jam: string; onUbah: (jam: string) => void }) {
  const [h, m] = jam.split(":");
  const m5 = String(Math.floor(Number(m) / 5) * 5).padStart(2, "0");
  return (
    <div style={{ position: "relative" }}>
      <style>{".roda-jam::-webkit-scrollbar{display:none}"}</style>
      <div style={{ position: "absolute", left: 0, right: 0, top: TINGGI_RODA, height: TINGGI_RODA, borderRadius: 14, background: t.bg }} />
      <div className="flex items-center justify-center" style={{ position: "relative" }}>
        <Roda label="Jam" pilihan={JAM_RODA} nilai={h} onUbah={(v) => onUbah(`${v}:${m5}`)} />
        <span style={{ fontSize: 27, fontWeight: 700, color: t.text, paddingBottom: 3 }}>:</span>
        <Roda label="Menit" pilihan={MENIT_RODA} nilai={m5} onUbah={(v) => onUbah(`${h}:${v}`)} />
      </div>
    </div>
  );
}

function Sheet({ title, children, onClose, polos }: { title: string; children: React.ReactNode; onClose: () => void; /** Tanpa garis kepala dan tanpa lingkaran di tombol X. */ polos?: boolean }) {
  // Pelindung ghost-tap di HP: ketukan yang membuka sheet tidak boleh ikut
  // menekan tombol yang muncul di posisi jari (mis. "Hari Sekolah Berikutnya").
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 300);
    return () => clearTimeout(id);
  }, []);
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", flexDirection: "column", justifyContent: "flex-end", pointerEvents: ready ? "auto" : "none" }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(47,42,36,.35)" }} />
      <div style={{ position: "relative", background: t.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxWidth: 460, width: "100%", margin: "0 auto", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 -10px 40px rgba(47,42,36,.18)" }}>
        <div style={{ position: "sticky", top: 0, background: t.surface, zIndex: 1, padding: polos ? "16px 20px 6px" : "16px 20px 12px", borderBottom: polos ? "none" : `1px solid ${t.divider}` }} className="flex items-center justify-between">
          <div style={{ fontSize: 18, fontWeight: 800 }}>{title}</div>
          <button onClick={onClose} aria-label="Tutup"
            style={polos
              ? { border: "none", background: "transparent", cursor: "pointer", color: t.text2, width: 44, height: 44, margin: "-4px -11px -4px 0", display: "grid", placeItems: "center" }
              : { border: `1.5px solid ${t.border}`, background: t.surface, cursor: "pointer", color: t.text, width: 36, height: 36, borderRadius: "50%", display: "grid", placeItems: "center", boxShadow: "0 2px 6px rgba(47,42,36,.1)" }}><X size={18} /></button>
        </div>
        <div style={{ padding: 20 }}>{children}</div>
      </div>
    </div>
  );
}

const BULAN_PANJANG_PO = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
/** Kalender bulan untuk melihat pesanan hari lain: tanggal berwarna kuning = ada pesanan (makin pekat makin banyak). */
function KalenderPO({ viewDate, offset, onOffset, jumlah, onPilih }: {
  viewDate: string; offset: number; onOffset: (n: number) => void; jumlah: Map<string, number>; onPilih: (d: string) => void;
}) {
  const [vy, vm] = viewDate.split("-").map(Number);
  const tot = vy * 12 + (vm - 1) + offset;
  const y = Math.floor(tot / 12), m = tot % 12;
  const hari = new Date(y, m + 1, 0).getDate();
  const awal = (new Date(y, m, 1).getDay() + 6) % 7;
  const ymd = (d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const maks = Math.max(1, ...Array.from({ length: hari }, (_, i) => jumlah.get(ymd(i + 1)) ?? 0));
  const nav: React.CSSProperties = { width: 44, height: 44, borderRadius: 12, border: `1.5px solid ${t.border}`, background: t.surface, color: t.text, cursor: "pointer", display: "grid", placeItems: "center", flex: "none" };
  return (
    <div>
      <div className="flex items-center justify-between" style={{ marginBottom: 10 }}>
        <button onClick={() => onOffset(offset - 1)} aria-label="Bulan sebelumnya" style={nav}><ChevronLeft size={20} /></button>
        <div style={{ fontSize: 16, fontWeight: 700 }}>{BULAN_PANJANG_PO[m]} {y}</div>
        <button onClick={() => onOffset(offset + 1)} aria-label="Bulan berikutnya" style={nav}><ChevronRight size={20} /></button>
      </div>
      <div className="grid" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 5, textAlign: "center" }}>
        {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => <div key={h} style={{ fontSize: 12, fontWeight: 600, color: t.text2, paddingBottom: 2 }}>{h}</div>)}
        {Array.from({ length: awal }, (_, i) => <div key={"k" + i} />)}
        {Array.from({ length: hari }, (_, i) => {
          const d = ymd(i + 1);
          const n = jumlah.get(d) ?? 0;
          const on = d === viewDate;
          return (
            <button key={d} onClick={() => onPilih(d)} aria-label={`${i + 1} ${BULAN_PANJANG_PO[m]}${n ? `, ${n} pesanan` : ""}`}
              style={{ height: 46, borderRadius: 10, border: on ? `2.5px solid ${t.text}` : "none", padding: 0, cursor: "pointer", fontFamily: "inherit", fontSize: 15, fontWeight: 600,
                background: n ? `rgba(255,230,109,${(0.3 + 0.7 * Math.sqrt(n / maks)).toFixed(2)})` : "transparent", color: n ? t.text : t.textDis }}>
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
