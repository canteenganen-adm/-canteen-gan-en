import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Plus, Minus, ChevronRight, ChevronDown, ArrowLeft, Check, Clock, Trash2,
  Files, Utensils, Calendar, StickyNote, ShoppingBag, AlertCircle, X, Search, HelpCircle,
} from "lucide-react";
import { t, BAR_BAWAH } from "../../lib/theme";
import { rupiah, orderNo, serviceDateLabel, toTitleCase, wibClock, wibTodayISO } from "../../lib/format";
import { fetchAppState, fetchMenuHarian } from "../../lib/canteenApi";
import { TINGKAT_LIST, NO_KELAS_TINGKAT, KATEGORI_ORTU_EMOJI, KATEGORI_ORTU_ORDER } from "../../lib/constants";
import type { MenuItem, Variant, Kelas, Transaction } from "../../types";

/* ============================================================
   PRE-ORDER (PARENT) — Canteen Gan En  ·  halaman link orang tua
   Landing: ikon teratai 🪷, slogan "Sehangat pelukan Ibu".
   Menu: kotak cari + chip 5 kelompok besar (sticky), tile emoji
   per kategori. Orang tua TIDAK PERNAH memilih tanggal.
   Checkout ("Konfirmasi Pesanan"): daftar item +/-, data pemesan.
   Done: satu tombol "Salin Bukti Pesanan" (copy teks clipboard,
   bukan foto).
   ============================================================ */

/* --- Taksonomi 8 kategori versi orang tua (kategori_ortu, vegan-safe) ---
   Emoji + urutan dari lib/constants (dipakai juga pratinjau tab Menu admin).
   "Lainnya" = fallback item yang belum dikategorikan (tidak pernah
   disembunyikan); "Paket" tampil sebagai banner khusus, bukan tile. */
const KAT_EMOJI = KATEGORI_ORTU_EMOJI;
const KAT_ORDER = KATEGORI_ORTU_ORDER;
/** Nama kategori di bawah emoji: satu baris saja */
/** Gambar kategori buatan sendiri (pemilik 2 Jan): garis pena tipis + cat air buku cerita KLASIK, tanpa kotak; gaya stiker gemuk bergaris tebal ditolak ("jangan childish like AI"); kategori tanpa gambar memakai emoji */
const KAT_GAMBAR: Record<string, string> = { "Makanan Utama": "utama", "Lauk": "lauk", "Gorengan": "gorengan", "Camilan Sehat": "camilan", "Dessert": "dessert", "Snack": "snack", "Buah": "buah" };
const KAT_PENDEK: Record<string, string> = { "Makanan Utama": "Utama", "Camilan Sehat": "Camilan" };
const katOf = (m: MenuItem) => m.kategoriOrtu || "Lainnya";

/** Banner "Paket Spesial Hari Ini" — sedang DITUTUP atas permintaan pemilik.
 * Ubah ke true untuk menampilkan kembali (posisi: paling atas, di bawah Cari).
 * Item kategori Paket tetap tampil & bisa dipesan lewat section di daftar. */
const PAKET_BANNER_AKTIF = false;

const DEFAULT_PICKUP_FALLBACK = "Istirahat 1";
const MIN_WA_DIGITS = 10;

export interface PreOrderReceipt {
  no: string;
  nama: string;
  tingkat: string;
  kelas: string;
  kelasLabel: string;
  wa: string;
  ambil: string;
  serviceDate: string;
  submittedAt: string;
  items: { name: string; variant: string | null; price: number; qty: number; note: string }[];
  total: number;
}

interface CartLine {
  menu: MenuItem;
  variant: Variant | null;
  qty: number;
  note: string;
}

export default function PreOrderParent({
  kantin,
  serviceDate,
  serviceISO,
  autoCloseTime,
  reopenUntil,
  open,
  menus,
  kelasList,
  pickupOptions,
  onSubmit,
  stokMap,
  onStokRefresh,
  coba,
}: {
  kantin: string;
  serviceDate: string;
  /** Tanggal Layanan ISO (YYYY-MM-DD), untuk laman masuk. */
  serviceISO?: string;
  /** Jam tutup otomatis "HH:MM:SS" (app_state), untuk laman masuk. */
  autoCloseTime?: string;
  /** Bila pembukaan sementara aktif, dipakai sebagai jam tutup. */
  reopenUntil?: string | null;
  open: boolean;
  menus: MenuItem[];
  kelasList: Kelas[];
  pickupOptions: string[];
  onSubmit: (r: PreOrderReceipt) => Promise<Transaction>;
  /** Sisa stok per id menu (hanya menu yang diberi stok). undefined = fitur
   * stok belum aktif. Server tetap yang menegakkan; ini untuk tampilan. */
  stokMap?: Record<string, { stok: number; terpakai: number; sisa: number }>;
  onStokRefresh?: () => void;
  /** Halaman coba untuk kasir: tidak memeriksa buka/tutup, tidak menyimpan nama di HP; onSubmit-nya juga tidak mengirim apa pun. */
  coba?: boolean;
}) {
  const defaultPickup = pickupOptions[0] || DEFAULT_PICKUP_FALLBACK;
  const [step, setStep] = useState<"landing" | "menu" | "checkout" | "done">("landing");
  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [variantFor, setVariantFor] = useState<MenuItem | null>(null);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAmbil, setShowAmbil] = useState(false);
  const [showKelasSheet, setShowKelasSheet] = useState(false);
  const [form, setForm] = useState({ nama: "", tingkat: "", kelas: "", wa: "", ambil: defaultPickup });
  const [tried, setTried] = useState(false);
  const [isiForm, setIsiForm] = useState(false);
  const [catatanUntuk, setCatatanUntuk] = useState<string | null>(null);

  /* "Akun" tanpa akun: data pemesan yang berhasil dipakai DISIMPAN DI HP INI
     (localStorage) — kunjungan berikutnya form terisi otomatis, dan kalau
     satu HP dipakai untuk beberapa anak (kakak-adik) muncul pilihan cepat.
     Tidak membaca data keluarga lain sama sekali → tanpa risiko salah tempel
     nomor orang, tanpa akun, tanpa biaya. */
  type SavedAnak = { nama: string; tingkat: string; kelas: string; wa: string };
  const [savedAnak, setSavedAnak] = useState<SavedAnak[]>(() => {
    try { return JSON.parse(localStorage.getItem("ganen_anak") || "[]"); } catch { return []; }
  });
  useEffect(() => {
    // Prefill sekali dengan anak terakhir yang dipakai di HP ini
    setForm((f) => {
      if (f.nama || savedAnak.length === 0) return f;
      const a = savedAnak[0];
      return { ...f, nama: a.nama, tingkat: a.tingkat, kelas: a.kelas, wa: a.wa };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pilihAnak = (a: SavedAnak) => setForm((f) => ({ ...f, nama: a.nama, tingkat: a.tingkat, kelas: a.kelas, wa: a.wa }));
  const simpanAnak = (a: SavedAnak) => {
    const key = (x: SavedAnak) => `${x.nama.trim().toLowerCase()}|${x.kelas.trim().toLowerCase()}`;
    const next = [a, ...savedAnak.filter((x) => key(x) !== key(a))].slice(0, 4);
    setSavedAnak(next);
    try { localStorage.setItem("ganen_anak", JSON.stringify(next)); } catch { /* penuh/di-blok: abaikan */ }
  };
  const [receipt, setReceipt] = useState<PreOrderReceipt | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sessionClosed, setSessionClosed] = useState(false);
  const [menuQ, setMenuQ] = useState("");
  const [menuCat, setMenuCat] = useState("Semua");
  const [showHelp, setShowHelp] = useState(false);

  const kelasNeeded = form.tingkat !== "" && form.tingkat !== NO_KELAS_TINGKAT;
  const availableKelas = kelasList.filter((k) => k.tingkat === form.tingkat);
  const pre = menus.filter((m) => m.channels.preorder);
  const lines = Object.values(cart);
  const total = lines.reduce((s, l) => s + (l.variant ? l.variant.price : l.menu.price ?? 0) * l.qty, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const waDigits = form.wa.replace(/\D/g, "");

  // Tile kategori: tanpa "Paket" (banner khusus) dan tanpa "Lainnya" (hanya
  // section terakhir di tampilan Semua). Kategori kosong tidak diberi tile.
  const tileCats = useMemo(
    () => KAT_ORDER.filter((k) => k !== "Paket" && k !== "Lainnya" && pre.some((m) => katOf(m) === k)),
    [pre]
  );
  const paketItems = useMemo(() => pre.filter((m) => katOf(m) === "Paket"), [pre]);

  /** Keranjang WAJIB dibersihkan otomatis begitu suatu menu tidak lagi
   * tersedia (admin mematikan Pre-order-nya) — kalau tidak, HP orang tua
   * yang tab-nya lama tidak aktif (koneksi realtime tertunda) bisa terus
   * menampilkan item yang sudah dimatikan, lalu tetap terkirim. `pre`
   * mengikuti `menus` yang disegarkan realtime, jadi ini sudah menutup
   * celah untuk kasus umum; submit() masih memeriksa ulang sekali lagi
   * langsung ke server sebagai jaring pengaman terakhir. */
  const [unavailNotice, setUnavailNotice] = useState<string[] | null>(null);
  useEffect(() => {
    const availIds = new Set(pre.map((m) => m.id));
    setCart((c) => {
      const dropped: string[] = [];
      const next: Record<string, CartLine> = {};
      for (const [key, line] of Object.entries(c)) {
        const menu = pre.find((m) => m.id === line.menu.id);
        const variantStillThere = !line.variant || menu?.variants.some((v) => v.id === line.variant!.id);
        if (availIds.has(line.menu.id) && variantStillThere) next[key] = line;
        else dropped.push(line.menu.name + (line.variant ? ` (${line.variant.name})` : ""));
      }
      if (dropped.length) setUnavailNotice(dropped);
      return dropped.length ? next : c;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pre]);
  useEffect(() => {
    if (!unavailNotice) return;
    const id = setTimeout(() => setUnavailNotice(null), 5000);
    return () => clearTimeout(id);
  }, [unavailNotice]);

  const keyOf = (l: CartLine) => l.menu.id + (l.variant ? ":" + l.variant.id : "");
  const add = (menu: MenuItem, variant?: Variant) => {
    const key = menu.id + (variant ? ":" + variant.id : "");
    const batas = stokMap?.[menu.id]?.sisa;
    if (batas !== undefined && Object.values(cart).filter((l) => l.menu.id === menu.id).reduce((s, l) => s + l.qty, 0) >= batas) return;
    setCart((c) => ({ ...c, [key]: { menu, variant: variant || null, qty: (c[key]?.qty || 0) + 1, note: c[key]?.note || "" } }));
  };
  const ubahCatatan = (key: string, note: string) => setCart((c) => (c[key] ? { ...c, [key]: { ...c[key], note } } : c));
  const dec = (key: string) => setCart((c) => {
    const n = { ...c };
    if (!n[key]) return n;
    if (n[key].qty <= 1) delete n[key]; else n[key] = { ...n[key], qty: n[key].qty - 1 };
    return n;
  });
  const tap = (m: MenuItem) => (m.variants.length ? setVariantFor(m) : add(m));
  const qtyOf = (id: string) => Object.values(cart).filter((l) => l.menu.id === id).reduce((s, l) => s + l.qty, 0);
  const pickTingkat = (tg: string) => setForm({ ...form, tingkat: tg, kelas: "" });
  const invalid = () =>
    !form.nama.trim() || !form.tingkat || waDigits.length < MIN_WA_DIGITS || (kelasNeeded && !form.kelas) || count === 0;


  const copyReceipt = () => {
    if (!receipt) return;
    const items = receipt.items
      .map((i) => `- ${i.name}${i.variant ? " (" + i.variant + ")" : ""} ×${i.qty} = ${rupiah(i.price * i.qty)}${i.note ? `\n  (${i.note})` : ""}`)
      .join("\n");
    const txt = `BUKTI PESANAN ${receipt.no}\nNama: ${receipt.nama}\nTingkat/Kelas: ${receipt.kelasLabel}\nTanggal Layanan: ${receipt.serviceDate}\nWaktu Ambil: ${receipt.ambil}\n\n${items}\n\nTotal: ${rupiah(receipt.total)}\n${receipt.submittedAt}`;
    navigator.clipboard?.writeText(txt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const submit = async () => {
    if (invalid()) { setTried(true); setIsiForm(true); document.getElementById("data-pemesan")?.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const fresh = await fetchAppState();
      if (!coba && !fresh.preorderOpen) {
        setSessionClosed(true);
        setSubmitError("Pre-order sudah ditutup. Silakan hubungi kantin.");
        setSubmitting(false);
        return;
      }
      // Jaring pengaman TERAKHIR: ambil langsung snapshot menu tersimpan
      // untuk tanggal sesi dari server (bukan state lokal yang bisa basi
      // kalau realtime sempat putus/tab lama tidak aktif) — tolak kirim
      // kalau ternyata ada item di keranjang yang sudah tidak tersedia.
      try {
        const snap = await fetchMenuHarian([fresh.serviceDate]);
        const freshMenus = snap[fresh.serviceDate];
        if (freshMenus) {
          const freshAvail = new Map(freshMenus.filter((m) => m.channels.preorder).map((m) => [m.id, m]));
          const stale = lines.filter((l) => {
            const m = freshAvail.get(l.menu.id);
            return !m || (l.variant && !m.variants.some((v) => v.id === l.variant!.id));
          });
          if (stale.length) {
            setCart((c) => {
              const next = { ...c };
              stale.forEach((l) => { delete next[keyOf(l)]; });
              return next;
            });
            setUnavailNotice(stale.map((l) => l.menu.name + (l.variant ? ` (${l.variant.name})` : "")));
            setSubmitError("Sebagian menu di keranjang sudah tidak tersedia — sudah dihapus otomatis. Silakan periksa keranjang lagi.");
            setSubmitting(false);
            return;
          }
        }
      } catch {
        // Snapshot gagal diambil (migration_9 belum jalan / jaringan) —
        // jangan blokir pemesanan hanya karena pemeriksaan ekstra ini gagal.
      }
      const kelasLbl = kelasNeeded ? `${form.tingkat} · ${form.kelas}` : form.tingkat;
      // toLocaleString("id-ID") default menulis jam pakai titik (15.06.28) —
      // disamakan ke titik dua (15:06:28) seperti konvensi jam di seluruh app.
      const now = new Date();
      const jamColon = [now.getHours(), now.getMinutes(), now.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
      const r: PreOrderReceipt = {
        no: orderNo(), nama: form.nama, tingkat: form.tingkat, kelas: kelasNeeded ? form.kelas : "",
        kelasLabel: kelasLbl, wa: waDigits, ambil: form.ambil, serviceDate,
        submittedAt: `${now.toLocaleDateString("id-ID")}, ${jamColon}`,
        items: lines.map((l) => ({ name: l.menu.name, variant: l.variant?.name || null, price: l.variant ? l.variant.price : l.menu.price ?? 0, qty: l.qty, note: l.note || "" })),
        total,
      };
      const confirmed = await onSubmit(r);
      if (!coba) simpanAnak({ nama: form.nama.trim(), tingkat: form.tingkat, kelas: kelasNeeded ? form.kelas : "", wa: waDigits });
      setReceipt({ ...r, serviceDate: confirmed.serviceDate ? serviceDateLabel(confirmed.serviceDate) : serviceDate });
      setIsiForm(false);
      setStep("done");
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Gagal mengirim pesanan. Coba lagi.");
      onStokRefresh?.();
    } finally {
      setSubmitting(false);
    }
  };

  /* Hitung mundur ke jam tutup (WIB), tiap 30 detik (pemilik 1 Jan: "malam ini apa besok pagi?") */
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);
  const bukaLagi = reopenUntil && new Date(reopenUntil).getTime() > now ? new Date(reopenUntil).getTime() : NaN;
  const tutupMs = bukaLagi || (serviceISO && autoCloseTime ? Date.parse(`${serviceISO}T${autoCloseTime.slice(0, 5)}:00+07:00`) : NaN);
  const sisaMenit = Math.floor((tutupMs - now) / 60000);
  const sisaTeks = isNaN(tutupMs) ? "" : sisaMenit < 0 ? "Sudah ditutup" : "buka";
  const kapanTutup = (() => {
    if (isNaN(tutupMs) || sisaMenit < 0) return "";
    const w = new Date(tutupMs + 7 * 3600_000), iso = w.toISOString();
    const beda = Math.round((Date.parse(iso.slice(0, 10)) - Date.parse(wibTodayISO())) / 86_400_000);
    return `Tutup ${beda === 0 ? "hari ini" : beda === 1 ? "besok" : ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][w.getUTCDay()]} ${iso.slice(11, 16)}`;
  })();

  /* ---------- LANDING ---------- */
  if (step === "landing") {
    const closed = !open || sessionClosed;
    const HARI3 = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"], BLN3 = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const dd = serviceISO ? new Date(serviceISO + "T00:00:00") : null;
    const tglTeks = dd && !isNaN(dd.getTime()) ? `${HARI3[dd.getDay()]}, ${dd.getDate()} ${BLN3[dd.getMonth()]}` : serviceDate;
    const reMs = reopenUntil ? new Date(reopenUntil).getTime() : NaN;
    const jamTutup = reopenUntil && !isNaN(reMs) && reMs > Date.now() ? wibClock(reopenUntil) : (autoCloseTime || "").slice(0, 5);
    return (
      <Screen showHelp={showHelp} onCloseHelp={() => setShowHelp(false)}>
        <div style={{ minHeight: "100dvh", position: "relative", display: "flex", flexDirection: "column", alignItems: "center", paddingTop: "min(130px, 15vh)", paddingBottom: 130, boxSizing: "border-box", textAlign: "center" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: "min(130px, 15vh)", paddingBottom: 262, background: `linear-gradient(${t.primaryLight} 35%, ${t.bg})`, filter: closed ? "grayscale(.6)" : undefined }}><Motif utuh /></div>
          <img src="/brand/panda.webp" alt="" width={238} height={262} loading="eager" decoding="async" style={{ position: "relative", height: 262, width: "auto", filter: closed ? "grayscale(.6) contrast(.7) brightness(1.15)" : undefined }} />
          <div style={{ marginTop: 18, fontSize: 26, fontWeight: 800, letterSpacing: "-.5px", color: t.text }}>{kantin || "Canteen Gan En"}</div>
          <div style={{ marginTop: 4, fontSize: 15, fontWeight: 400, color: t.text2 }}>Masakan sehangat pelukan Ibu</div>
          <div style={{ marginTop: 26, width: 40, height: 2, background: closed ? t.borderStrong : t.primary }} />
          <div style={{ marginTop: 22, fontSize: 16, color: t.text }}>
            {closed ? <>Mohon maaf, Pre-order <b style={{ fontWeight: 700 }}>sudah ditutup</b>{"\u{1F64F}\u{1F3FB}"}</> : <><Utensils size={16} style={ikonPO} />Pre-order <b style={{ fontWeight: 700 }}>{tglTeks}</b></>}
          </div>
          <div style={{ marginTop: 4, fontSize: 14.5, color: t.text2 }}>
            {closed ? "Sampai jumpa lagi di sesi layanan berikutnya\u{1F44B}\u{1F3FB}" : `sedang dibuka sampai jam ${jamTutup || "08:00"}\u{1F60A}`}
          </div>
        </div>
        {!closed && (
          <button onClick={() => setStep("menu")}
            style={{ position: "fixed", left: 20, right: 20, bottom: "calc(43px + env(safe-area-inset-bottom))", maxWidth: 420, margin: "0 auto", height: 58, borderRadius: 18, border: "none", background: t.band, color: t.onPrimary, fontWeight: 800, fontSize: 17, cursor: "pointer", fontFamily: "inherit" }}>
            Mulai Pesan
          </button>
        )}
      </Screen>
    );
  }

  /* ---------- DONE ---------- */
  if (step === "done" && receipt) {
    return (
      <Screen>
        <div style={{ position: "relative", height: receipt.items.length > 4 ? 92 : 142, background: t.primaryLight }}><Motif utuh /></div>
        <div style={{ position: "relative", boxSizing: "border-box", minHeight: `calc(100dvh - ${receipt.items.length > 4 ? 64 : 114}px)`, margin: "-28px 0 -96px", padding: "1px 24px 40px", borderRadius: "28px 28px 0 0", background: t.surface, boxShadow: "0 -4px 18px rgba(80,60,20,.08)" }}>
          {/* Bukti (pemilik 2 Jan: "border bulat di mana-mana, atas tengah bawah semua kuning, capek"): LEMBAR NAIK (pilihan nomor 8), HANYA di halaman ini: kepala kuning bermotif lalu satu lembar besar, tanpa kartu di dalamnya, TANPA panda. Halaman lain senada (motif, kuning lembut, panda) tetapi susunannya sendiri: "vibes mirip, bukan semua naik dari bawah". Centang hijau LEMBUT (yang pekat = "lampu lalu lintas") bergerak sekali. Nama, tanggal, kode satu kelompok; jumlah di bawah nama menu, kanan hanya harga. Salin = ikon di kanan nama (menyalin TEKS); tombol bawah = Pesan lagi */}
          {/* Dari centang sampai 感恩 selalu muat SATU LAYAR supaya sekali tangkapan layar sudah lengkap (pemilik 2 Jan) */}
          <PasLayar>
            <div className="flex items-center" style={{ flexDirection: "column", gap: 4, marginTop: -37, marginBottom: 20 }}>
              <CentangGerak />
              <div style={{ fontSize: 23, fontWeight: 800, letterSpacing: "-.03em", lineHeight: 1.25 }}>Pesanan terkirim</div>
            </div>
            <div>
              {/* Rata KIRI, Salin di kanan nama. Versi semua di tengah DITOLAK pemilik 2 Jan ("makin aneh") */}
              <div style={{ position: "relative", lineHeight: 1.45, overflowWrap: "anywhere", paddingRight: 52 }}>
                <button data-salin onClick={copyReceipt} aria-label={copied ? "Tersalin" : "Salin"} className="flex items-center justify-center" style={{ position: "absolute", right: -11, top: 1, width: 44, height: 44, border: "none", background: "transparent", color: copied ? t.successText : "#8A7B5E", cursor: "pointer" }}>{copied ? <Check size={22} /> : <Files size={22} strokeWidth={1.7} />}</button>
                <div style={{ fontSize: 16.5, fontWeight: 700, letterSpacing: "-.01em" }}>{receipt.nama} · {receipt.kelasLabel.replace(" · ", " ")}</div>
                <div style={{ fontSize: 16 }}>{receipt.serviceDate.replace(/ \d{4}$/, "")} · {receipt.ambil}</div>
                <div data-kode-po style={{ fontSize: 14.5, color: t.text2 }}><Utensils size={15} style={ikonPO} />{receipt.no}</div>
              </div>
              <div style={{ margin: "16px 0 12px", padding: "10px 0", borderTop: `1px solid ${t.borderStrong}`, borderBottom: `1px solid ${t.borderStrong}` }}>
                {receipt.items.map((it, i) => (
                  <div key={i} className="flex justify-between" style={{ gap: 12, padding: "4px 0", fontSize: 16, lineHeight: 1.4 }}>
                    <span className="flex" style={{ minWidth: 0, overflowWrap: "anywhere" }}><span style={{ flex: "none", minWidth: 30, color: t.text2 }}>{it.qty}×</span><span style={{ minWidth: 0 }}>{toTitleCase(it.name)}{it.variant ? ` (${it.variant})` : ""}{it.note && <span style={{ display: "block", fontSize: 14, lineHeight: 1.3, color: t.text2 }}>{it.note}</span>}</span></span>
                    <span style={{ flex: "none" }}>{rupiah(it.price * it.qty)}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between" style={{ minHeight: 36 }}>
                <span style={{ fontSize: 16 }}>Total</span>
                <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-.02em" }}>{rupiah(receipt.total)}</span>
              </div>
            </div>

          {/* Catatan bekal TIDAK di sini lagi: pindah ke Konfirmasi, sebelum dikirim (pemilik 2 Jan) */}
          <div style={{ padding: "14px 0 18px", textAlign: "center", fontSize: 15, fontWeight: 600 }}>🪷 感恩 Gan En 🙏🏻✨</div>
          </PasLayar>
          {/* Pesan lagi = untuk nama atau waktu ambil lain, data pemesan tetap terisi (pemilik 2 Jan: menggantikan Selesai) */}
          <button onClick={() => { setCart({}); setTried(false); setReceipt(null); setMenuQ(""); setMenuCat("Semua"); setStep("menu"); }} style={{ width: "100%", height: 56, borderRadius: 18, border: "none", background: t.band, color: t.onPrimary, fontFamily: "inherit", fontWeight: 700, fontSize: 16.5, cursor: "pointer" }}>Pesan lagi</button>
        </div>
      </Screen>
    );
  }

  /* ---------- KONFIRMASI PESANAN (checkout) ---------- */
  if (step === "checkout") {
    return (
      <Screen showHelp={showHelp} onCloseHelp={() => setShowHelp(false)} unavailNotice={unavailNotice}>
        <div style={{ position: "relative", padding: "14px 20px 14px 8px", background: `linear-gradient(${t.primaryLight}, ${t.bg})` }}>
          <Motif teks={46} />
          <div className="flex items-center" style={{ position: "relative", minHeight: 66 }}>
            <button onClick={() => setStep("menu")} aria-label="Kembali" style={{ width: 44, height: 44, flex: "none", border: "none", background: "transparent", color: t.text, display: "grid", placeItems: "center", cursor: "pointer" }}><ArrowLeft size={21} /></button>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 21, fontWeight: 800, letterSpacing: "-.025em", lineHeight: 1.25 }}>Konfirmasi Pesanan</div>
              <div style={{ marginTop: 2, fontSize: 14.5, color: t.text2 }}>{serviceDate.replace(/ \d{4}$/, "")}</div>
            </div>
          </div>
        </div>
        <div style={{ padding: "4px 20px 20px" }}>
          {count > 0 && <Kepala judul="Pesanan" aksi="Tambah menu" onAksi={() => setStep("menu")} />}
          {count === 0 ? (
            <div style={{ background: t.surface, borderRadius: 18, padding: 20, textAlign: "center", color: t.text2, marginBottom: 18 }}>
              Belum ada item. <button onClick={() => setStep("menu")} style={{ border: "none", background: "transparent", color: t.amberText, fontWeight: 700, cursor: "pointer" }}>Tambah menu</button>
            </div>
          ) : (
            <div style={{ background: t.surface, borderRadius: 18, padding: "0 16px", marginBottom: 24 }}>
              {lines.map((l, i) => {
                const key = keyOf(l);
                return (
                  <div key={key} style={{ padding: "16px 0", borderTop: i ? `1px solid ${t.divider}` : undefined }}>
                    <div className="flex items-center" style={{ gap: 12 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 16, fontWeight: 500, lineHeight: 1.3, overflowWrap: "anywhere" }}>{toTitleCase(l.menu.name)}{l.variant ? ` (${l.variant.name})` : ""}</div>
                        <div style={{ fontSize: 14.5, color: t.text2, marginTop: 2 }}>{rupiah((l.variant ? l.variant.price : l.menu.price ?? 0) * l.qty)}</div>
                      </div>
                      <div style={{ width: 116, flex: "none" }}><Stepper val={l.qty} hapus onMinus={() => dec(key)} onPlus={() => add(l.menu, l.variant || undefined)} /></div>
                    </div>
                    {noteFor === key ? (
                      <input autoFocus value={l.note} placeholder="Tulis catatan untuk menu ini" aria-label="Catatan" onBlur={() => setNoteFor(null)}
                        onChange={(e) => { const note = e.target.value; setCart((c) => (c[key] ? { ...c, [key]: { ...c[key], note } } : c)); }}
                        style={{ ...isian, marginTop: 12, height: 44 }} />
                    ) : (
                      <button onClick={() => setNoteFor(key)} className="flex items-center" style={{ width: "100%", minHeight: 44, margin: "2px 0 -12px", gap: 7, padding: 0, border: "none", background: "transparent", color: t.text2, fontSize: 14.5, fontWeight: 400, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
                        <StickyNote size={15} style={{ flex: "none" }} /> <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{l.note || "Tambah catatan"}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Info bekal: kalimat ASLI pemilik, jangan diringkas; ikut bergulir di bawah Pesanan (2 Jan) */}
          <div data-info-bekal style={{ background: t.primaryLight, borderRadius: 18, padding: "14px 16px", marginBottom: 24, fontSize: 14.5, lineHeight: 1.5 }}>Jangan lupa titipkan kotak bekal Ananda di pos satpam sebelum jam masuk sekolah. Untuk menu berkuah, mohon sertakan wadah tambahan. Kantin tidak menyediakan wadah maupun alat makan.</div>

          <Kepala judul="Data pemesan" aksi={savedAnak.length > 0 && !isiForm ? "Nama lain" : undefined} onAksi={() => { setForm({ ...form, nama: "", tingkat: "", kelas: "" }); setTried(false); setIsiForm(true); }} />
          <div id="data-pemesan" style={{ background: t.surface, borderRadius: 18, padding: 6, marginBottom: 24 }}>
            {/* Nama yang pernah dipakai di HP ini: satu baris per orang, isian hanya dibuka bila perlu (pemilik 1 Jan) */}
            {savedAnak.map((a) => {
              const on = !isiForm && form.nama === a.nama && form.kelas === a.kelas;
              return (
                <div key={`${a.nama}|${a.kelas}`} className="flex items-center" style={{ borderRadius: 13, background: on && savedAnak.length > 1 ? t.divider : "transparent" }}>
                  <button onClick={() => { pilihAnak(a); setIsiForm(false); }} aria-pressed={on} className="flex items-center" style={{ flex: 1, minWidth: 0, minHeight: 60, gap: 12, padding: "8px 10px", border: "none", background: "transparent", color: t.text, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
                    {/* TANPA centang di nama (pemilik 2 Jan): yang dipilih = baris berlatar krem dan tebal */}
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: "block", fontSize: 16, fontWeight: on ? 700 : 500, lineHeight: 1.3, overflowWrap: "anywhere" }}>{a.nama}</span>
                      <span style={{ display: "block", marginTop: 1, fontSize: 14.5, fontWeight: 400, color: t.text2 }}>{[a.tingkat, a.kelas].filter(Boolean).join(" ")} · {a.wa}</span>
                    </span>
                  </button>
                  {on && <button onClick={() => setIsiForm(true)} style={{ flex: "none", height: 44, padding: "0 10px", border: "none", background: "transparent", color: t.text2, fontSize: 14.5, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>Ubah</button>}
                </div>
              );
            })}
            {(isiForm || !savedAnak.length) && (
              <div style={{ padding: "8px 10px 10px", borderTop: savedAnak.length ? `1px solid ${t.divider}` : undefined, marginTop: savedAnak.length ? 6 : 0 }}>
                <Isian label="Nama" salah={tried && !form.nama.trim() ? "Wajib diisi" : ""}>
                  <input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} placeholder="Nama lengkap" aria-label="Nama" style={isian} />
                </Isian>
                <Isian label="Kelas" salah={tried && (!form.tingkat || (kelasNeeded && !form.kelas)) ? "Wajib dipilih" : ""}>
                  <button onClick={() => setShowKelasSheet(true)} aria-label="Pilih kelas" className="flex items-center justify-between" style={{ ...isian, cursor: "pointer" }}>
                    <span style={{ color: form.tingkat ? t.text : "#757575" }}>{form.tingkat ? [form.tingkat, form.kelas].filter(Boolean).join(" ") : "Pilih kelas"}</span>
                    <ChevronDown size={18} color={t.text2} style={{ flex: "none" }} />
                  </button>
                </Isian>
                <Isian label="Nomor WhatsApp" salah={tried && waDigits.length < MIN_WA_DIGITS ? `Minimal ${MIN_WA_DIGITS} angka` : ""}>
                  <input value={form.wa} onChange={(e) => setForm({ ...form, wa: e.target.value.replace(/\D/g, "") })} placeholder="08…" inputMode="numeric" aria-label="WhatsApp" style={isian} />
                </Isian>
              </div>
            )}
          </div>

          {/* Waktu ambil: kotak kecil di kanan labelnya, daftarnya turun DI TEMPAT, bukan lembar kedua (pemilik 2 Jan: "roll, no 2nd page") */}
          <div className="flex items-center justify-between" style={{ position: "relative", zIndex: showAmbil ? 8 : undefined, minHeight: 64, gap: 12, padding: "0 16px", borderRadius: 18, background: t.surface }}>
            <span style={{ fontSize: 14.5, fontWeight: 600, color: t.text2 }}>Waktu ambil</span>
            <button onClick={() => setShowAmbil(!showAmbil)} aria-label="Pilih waktu ambil" aria-expanded={showAmbil} className="flex items-center justify-between" style={{ width: 138, minHeight: 44, gap: 8, padding: "6px 10px 6px 14px", border: "none", borderRadius: 12, background: t.bg, color: t.text, fontSize: 16, fontWeight: 600, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
              {form.ambil}<ChevronDown size={19} color={t.text2} style={{ flex: "none", transform: showAmbil ? "rotate(180deg)" : undefined, transition: "transform .18s" }} />
            </button>
            {showAmbil && (
              <>
                <div aria-hidden onClick={() => setShowAmbil(false)} style={{ position: "fixed", inset: 0 }} />
                <div ref={(el) => el?.scrollIntoView({ block: "nearest" })} style={{ position: "absolute", right: 16, top: 58, width: 138, padding: 4, borderRadius: 18, background: t.surface, boxShadow: "0 8px 26px rgba(80,60,20,.18)", scrollMarginBottom: 110 }}>
                  {pickupOptions.map((p) => <button key={p} onClick={() => { setForm({ ...form, ambil: p }); setShowAmbil(false); }} aria-pressed={p === form.ambil} style={{ display: "block", width: "100%", minHeight: 46, padding: "6px 10px", border: "none", borderRadius: 13, background: p === form.ambil ? t.divider : "transparent", color: t.text, fontSize: 16, fontWeight: p === form.ambil ? 700 : 500, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>{p}</button>)}
                </div>
              </>
            )}
          </div>
          <div style={{ height: showAmbil ? 46 * pickupOptions.length + 20 : submitError ? 84 : 10 }} />
        </div>

        {/* Tombol Kirim menempel di bawah, tipis. Info bekal TIDAK di sini: panelnya memakan 30% layar (pemilik 2 Jan) */}
        <div data-panel-kirim style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 6, padding: "10px 20px calc(14px + env(safe-area-inset-bottom, 0px))", background: t.bg }}>
          <div style={{ maxWidth: 420, margin: "0 auto", pointerEvents: "auto" }}>
            {submitError && (
              <div className="flex items-center gap-2" role="alert" style={{ background: t.errorBg, borderRadius: 14, padding: "12px 14px", color: t.error, fontSize: 14, lineHeight: 1.4, marginBottom: 10 }}>
                <AlertCircle size={16} style={{ flex: "none" }} /> {submitError}
              </div>
            )}
            <button onClick={submit} disabled={submitting}
              style={{ width: "100%", height: 56, borderRadius: 18, border: "none", background: "#FFE88C", color: t.onPrimary, fontFamily: "inherit", fontWeight: 700, fontSize: 16.5, cursor: submitting ? "default" : "pointer", opacity: submitting ? 0.6 : 1 }}>
              {submitting ? "Mengirim…" : `Kirim Pesanan · ${rupiah(total)}`}
            </button>
          </div>
        </div>

        {showKelasSheet && (
          <BottomSheet title="Kelas" onClose={() => setShowKelasSheet(false)}>
            <div className="flex" style={{ flexWrap: "wrap", gap: 8 }}>
              {TINGKAT_LIST.map((tg) => <button key={tg} onClick={() => { if (tg !== form.tingkat) pickTingkat(tg); if (tg === NO_KELAS_TINGKAT) setShowKelasSheet(false); }} style={chip(tg === form.tingkat)}>{tg}</button>)}
            </div>
            {kelasNeeded && (
              <div style={{ borderTop: `1px solid ${t.divider}`, marginTop: 16, paddingTop: 16 }}>
                {availableKelas.length === 0
                  ? <div style={{ color: t.text2, fontSize: 14 }}>Belum ada kelas untuk {form.tingkat}. Hubungi kantin.</div>
                  : <div className="flex" style={{ flexWrap: "wrap", gap: 8 }}>{availableKelas.map((k) => <button key={k.id} onClick={() => { setForm({ ...form, kelas: k.nama }); setShowKelasSheet(false); }} style={chip(k.nama === form.kelas)}>{k.nama}</button>)}</div>}
              </div>
            )}
            <div style={{ height: 12 }} />
          </BottomSheet>
        )}
      </Screen>
    );
  }

  /* ---------- MENU (redesign sesuai prototipe-redesign-parent.html) ---------- */
  const filteredPre = pre.filter(
    (m) => (menuCat === "Semua" || katOf(m) === menuCat) &&
      m.name.toLowerCase().includes(menuQ.toLowerCase().trim())
  );
  const byCatMap: Record<string, MenuItem[]> = {};
  filteredPre.forEach((m) => {
    const k = katOf(m);
    if (!byCatMap[k]) byCatMap[k] = [];
    byCatMap[k].push(m);
  });

  return (
    <Screen showHelp={showHelp} onCloseHelp={() => setShowHelp(false)} unavailNotice={unavailNotice}>
      <style>{`.catscroll::-webkit-scrollbar{display:none}`}</style>

      {/* Kepala: kuning lembut memudar ke krem, kepala Mama dan Papa panda di kanan, TANPA panah kembali. Kecil, BESAR, kecil: nama kantin, tanggal layanan, lalu SATU baris waktu tutup + hitung mundur. Tanpa kotak, tanpa huruf tebal di baris ketiga (pemilik 1 Jan: "badgenya jelek", "too noisy", "tgl haruse gede") */}
      <div className="flex items-center justify-between" style={{ position: "relative", padding: "22px 20px 14px", gap: 8, background: `linear-gradient(${t.primaryLight}, ${t.bg})` }}>
        <Motif teks={60} />
        <div style={{ position: "relative", minWidth: 0 }}>
          <div style={{ fontSize: 14.5, fontWeight: 600, color: t.text2 }}>{kantin}</div>
          <div style={{ margin: "2px 0 5px", fontSize: 21, fontWeight: 800, letterSpacing: "-.025em", lineHeight: 1.25 }}>{serviceDate.replace(/ \d{4}$/, "")}</div>
          {sisaTeks && <div style={{ fontSize: 14.5, color: t.text2, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{sisaMenit < 0 ? sisaTeks : <>{kapanTutup} · <HitungMundur sampai={tutupMs} /></>}</div>}
        </div>
        {/* Mama dan Papa berdua, KEPALANYA SAJA (pemilik 2 Jan: "pp mm" = papa mama, BUKAN foto profil). Mata kanan Papa selalu terpejam lembut */}
        <div aria-hidden className="flex" style={{ position: "relative", flex: "none" }}>
          <img src="/brand/mama.webp" alt="" style={{ height: 56, width: "auto", marginRight: -5 }} />
          <img src="/brand/papa.webp" alt="" style={{ height: 56, width: "auto" }} />
        </div>
      </div>

      {/* Cari: menempel di atas saat menu digulir */}
      <div style={{ position: "sticky", top: 0, zIndex: 5, background: t.bg, padding: "8px 20px" }}>
        <div className="flex items-center gap-2" style={{ background: t.surface, borderRadius: 14, padding: "0 14px", height: 46 }}>
          <Search size={18} color={t.text2} style={{ flex: "none" }} />
          <input value={menuQ} onChange={(e) => setMenuQ(e.target.value)} placeholder="Cari menu…" aria-label="Cari menu"
            style={{ border: "none", outline: "none", background: "transparent", fontSize: 16, width: "100%", minWidth: 0, color: t.text, fontFamily: "inherit" }} />
          {menuQ && <button onClick={() => setMenuQ("")} aria-label="Hapus pencarian" style={{ flex: "none", width: 44, height: 44, marginRight: -14, border: "none", background: "transparent", color: t.text2, display: "grid", placeItems: "center", cursor: "pointer" }}><X size={17} /></button>}
        </div>
      </div>

      {/* Banner Paket — PALING ATAS saat aktif; hanya saat ada item Paket */}
      {PAKET_BANNER_AKTIF && paketItems.length > 0 && (
        <button onClick={() => setMenuCat(menuCat === "Paket" ? "Semua" : "Paket")}
          className="flex items-center gap-3"
          style={{ margin: "14px 16px 0", width: "calc(100% - 32px)", textAlign: "left", cursor: "pointer",
            background: `linear-gradient(135deg, ${t.primaryLight}, ${t.surfaceSoft})`,
            border: `1px solid ${t.primaryLine}`, borderRadius: 16, padding: 14 }}>
          <span style={{ fontSize: 28, flex: "none" }}>🍱</span>
          <span>
            <span style={{ display: "block", fontSize: 12.5, fontWeight: 800, color: t.amberText }}>Paket Spesial Hari Ini</span>
            <span style={{ display: "block", fontSize: 11.5, color: t.text2 }}>{paketItems.length} pilihan tersedia</span>
          </span>
        </button>
      )}

      {/* Kategori: emoji di petak putih tanpa garis; ketuk yang aktif = kembali ke Semua */}
      <div className="catscroll" style={{ display: "flex", justifyContent: "space-between", gap: 4, overflowX: "auto", padding: "10px 20px 2px", scrollbarWidth: "none" }}>
        {tileCats.map((c) => {
          const on = c === menuCat;
          return (
            <button key={c} onClick={() => setMenuCat(on ? "Semua" : c)} aria-label={c} aria-pressed={on}
              className="flex flex-col items-center"
              style={{ flex: "none", width: 60, gap: 3, background: "transparent", border: "none", cursor: "pointer", padding: 0, fontFamily: "inherit" }}>
              <span style={{ width: 48, height: 48, borderRadius: 14, background: on ? t.primaryLight : "transparent", display: "grid", placeItems: "center", fontSize: 26 }}>
                {KAT_GAMBAR[c] ? <img src={`/brand/kategori/${KAT_GAMBAR[c]}.webp`} alt="" width={44} height={44} style={{ width: 44, height: 44 }} /> : KAT_EMOJI[c]}
              </span>
              <span style={{ fontSize: 12, fontWeight: on ? 700 : 500, color: on ? t.text : t.text2, textAlign: "center", lineHeight: 1.2, whiteSpace: "nowrap" }}>{KAT_PENDEK[c] ?? c}</span>
            </button>
          );
        })}
      </div>

      {filteredPre.length === 0 && (
        <div style={{ textAlign: "center", color: t.text2, fontSize: 14.5, padding: "36px 16px" }}>Tidak ada menu yang cocok.</div>
      )}

      {/* Petak dua kolom (pemilik 30 Des: "nggak balance"): tanpa garis; tombol krem, jadi kuning begitu dipilih, ukurannya sama; catatan ada di Konfirmasi */}
      {KAT_ORDER.filter((k) => byCatMap[k]).map((k) => (
        <div key={k} style={{ padding: "20px 20px 0" }}>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>{k}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
            {byCatMap[k].map((m) => {
              const inCart = qtyOf(m.id);
              const sisa = stokMap?.[m.id]?.sisa;
              const habis = sisa !== undefined && sisa <= 0;
              const hs = m.variants.map((v) => v.price), a = Math.min(...hs), z = Math.max(...hs);
              return (
                <div key={m.id} className="flex flex-col" style={{ position: "relative", background: t.surface, borderRadius: 18, padding: 14, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3, overflowWrap: "anywhere", color: habis ? t.text2 : t.text }}>{toTitleCase(m.name)}</div>
                  <div style={{ position: "relative", fontSize: 13.5, color: t.text2, margin: "3px 0 12px", lineHeight: 1.4 }}>
                    {hs.length ? (a === z ? rupiah(a) : `${rupiah(a)}–${z.toLocaleString("id-ID")}`) : rupiah(m.price)}
                    {sisa !== undefined && !habis && <span style={{ display: "block", fontWeight: 600, color: sisa <= 5 ? t.error : t.text2 }}>Sisa {sisa}</span>}
                  </div>
                  <div style={{ marginTop: "auto" }}>
                    {habis ? (
                      <div style={{ ...tombolPetak, background: "transparent", color: t.error, cursor: "default" }}>Habis</div>
                    ) : inCart > 0 && !m.variants.length ? (
                      <Stepper val={inCart} onMinus={() => dec(m.id)} onPlus={() => add(m)} />
                    ) : (
                      <button onClick={() => tap(m)} style={{ ...tombolPetak, ...(inCart ? { background: t.primaryLight, fontWeight: 700 } : {}) }}>
                        {m.variants.length ? (inCart ? `${inCart} dipilih` : "Pilih ukuran") : "Tambah"}
                      </button>
                    )}
                    {inCart > 0 && !habis && (
                      <button onClick={() => (m.variants.length ? setVariantFor(m) : setCatatanUntuk(m.id))} className="flex items-center justify-center" style={{ width: "100%", height: 44, margin: "4px 0 -8px", gap: 6, padding: 0, border: "none", background: "transparent", color: t.text2, fontSize: 13.5, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>
                        <StickyNote size={15} style={{ flex: "none" }} /><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{lines.find((l) => l.menu.id === m.id && l.note)?.note || "Catatan"}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <div style={{ height: 16 }} />

      {variantFor && (
        <BottomSheet title={toTitleCase(variantFor.name)} onClose={() => setVariantFor(null)}>
          <div style={{ background: t.surface, borderRadius: 18, padding: "2px 14px 2px 16px" }}>
            {variantFor.variants.map((v, i) => {
              const n = cart[variantFor.id + ":" + v.id]?.qty ?? 0;
              return (
                <div key={v.id} style={{ borderTop: i ? `1px solid ${t.divider}` : undefined }}>
                <div className="flex items-center justify-between" style={{ minHeight: 68, gap: 12 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 16, fontWeight: 600, overflowWrap: "anywhere" }}>{v.name}</div>
                    <div style={{ fontSize: 13.5, color: t.text2 }}>{rupiah(v.price)}</div>
                  </div>
                  <div style={{ width: 124, flex: "none" }}>
                    {n ? <Stepper val={n} onMinus={() => dec(variantFor.id + ":" + v.id)} onPlus={() => add(variantFor, v)} />
                      : <button onClick={() => add(variantFor, v)} aria-label={`Tambah ${v.name}`} style={tombolPetak}>Tambah</button>}
                  </div>
                </div>
                {n > 0 && <input value={cart[variantFor.id + ":" + v.id].note} onChange={(e) => ubahCatatan(variantFor.id + ":" + v.id, e.target.value)} placeholder="Tulis catatan untuk menu ini" aria-label={`Catatan ${v.name}`} style={{ ...isian, height: 46, marginBottom: 14 }} />}
                </div>
              );
            })}
          </div>
          <button onClick={() => setVariantFor(null)} style={{ width: "100%", height: 54, marginTop: 16, borderRadius: 16, border: "none", background: t.band, color: t.onPrimary, fontSize: 16, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Selesai</button>
        </BottomSheet>
      )}

      {catatanUntuk && cart[catatanUntuk] && (
        <BottomSheet title={toTitleCase(cart[catatanUntuk].menu.name)} onClose={() => setCatatanUntuk(null)}>
          <input autoFocus value={cart[catatanUntuk].note} onChange={(e) => ubahCatatan(catatanUntuk, e.target.value)} placeholder="Tulis catatan untuk menu ini" aria-label="Catatan" style={{ ...isian, height: 54, background: t.surface }} />
          <button onClick={() => setCatatanUntuk(null)} style={{ width: "100%", height: 54, marginTop: 16, borderRadius: 16, border: "none", background: t.band, color: t.onPrimary, fontSize: 16, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Selesai</button>
        </BottomSheet>
      )}

      {count > 0 && !variantFor && !catatanUntuk && (
        <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 6, padding: "0 20px calc(14px + env(safe-area-inset-bottom, 0px))", pointerEvents: "none" }}>
          <div style={{ maxWidth: 420, margin: "0 auto" }}>
            <button onClick={() => setStep("checkout")} className="flex items-center justify-between"
              style={{ width: "100%", ...BAR_BAWAH, background: t.band, height: 56, border: "none", padding: "0 14px 0 20px", pointerEvents: "auto", fontSize: 16, fontWeight: 700, whiteSpace: "nowrap", cursor: "pointer", fontFamily: "inherit" }}>
              <span>{count} item · {rupiah(total)}</span>
              <span className="flex items-center" style={{ gap: 2 }}>Lanjut <ChevronRight size={20} /></span>
            </button>
          </div>
        </div>
      )}
    </Screen>
  );
}

/** Konfirmasi: satu-satunya kuning = Kirim; isi 16, keterangan 14.5 abu, pilihan = centang gelap (pemilik 1 Jan: "kaya teriak liat aku liat aku").
 *  Judul bagian; tombol tambahannya di kanan judul, bukan ekor di bawah kartu (pemilik 1 Jan: "besar kecil kaya ngekor") */
function Kepala({ judul, aksi, onAksi }: { judul: string; aksi?: string; onAksi?: () => void }) {
  return (
    <div className="flex items-center justify-between" style={{ minHeight: 44, padding: "0 16px" }}>
      <div style={{ fontSize: 14.5, fontWeight: 600, color: t.text2 }}>{judul}</div>
      {aksi && <button onClick={onAksi} className="flex items-center" style={{ height: 44, gap: 5, padding: 0, border: "none", background: "transparent", color: t.text, fontSize: 14.5, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}><Plus size={16} />{aksi}</button>}
    </div>
  );
}
/** Konfirmasi: judul bagian, isi kartu, catatan, nama, dan Waktu ambil mulai di SATU garis kiri (16 dari tepi kartu) dan berakhir di satu garis kanan (pemilik 2 Jan: "ratio") */
/** Hitung mundur yang berdetik, punya pewaktu sendiri supaya daftar menu tidak ikut digambar ulang tiap detik. Lebih dari sehari = "2 hari 5 jam". */
function HitungMundur({ sampai }: { sampai: number }) {
  const [kini, setKini] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setKini(Date.now()), 1000); return () => clearInterval(id); }, []);
  const d = Math.max(0, Math.floor((sampai - kini) / 1000)), jam = Math.floor(d / 3600);
  return <span role="timer" style={{ color: d < 3600 ? t.error : undefined }}>{jam >= 24 ? `${Math.floor(jam / 24)} hari ${jam % 24} jam` : [jam, Math.floor(d / 60) % 60, d % 60].map((n) => String(n).padStart(2, "0")).join(":")}</span>;
}

/** Garpu-pisau kecil di samping PO (pemilik 2 Jan) */
const ikonPO: React.CSSProperties = { display: "inline", verticalAlign: "-2px", marginRight: 6 };
/** Motif kain sayur di kepala kuning (pemilik 2 Jan): 12 gambar kecil dari pemilik, pucat, memudar ke bawah. `teks` = separuh tinggi daerah tulisan di kiri yang dikosongkan; tanpa `teks` = tidak ada yang dikosongkan. */
function Motif({ teks, utuh }: { teks?: number; /** tidak memudar cepat: pembuka dan bukti */ utuh?: boolean }) {
  const topeng = `linear-gradient(#000 ${utuh ? 45 : 25}%, transparent ${utuh ? 100 : 96}%)${teks ? `, radial-gradient(ellipse 250px ${teks}px at 120px 54%, transparent 72%, #000)` : ""}`;
  return <div aria-hidden style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, opacity: 0.3, filter: "saturate(.7)", pointerEvents: "none", background: "url(/brand/motif.webp) center 0 / 168px auto", WebkitMaskImage: topeng, maskImage: topeng, WebkitMaskComposite: "source-in", maskComposite: "intersect" }} />;
}
/** Isi yang harus muat satu layar: bila lebih tinggi dari sisa layar, dikecilkan sedikit (paling kecil 72%, di bawah itu tidak terbaca). */
function PasLayar({ children }: { children: React.ReactNode }) {
  const isi = useRef<HTMLDivElement>(null), [skala, setSkala] = useState(1);
  useLayoutEffect(() => {
    const ukur = () => {
      const e = isi.current; if (!e) return;
      e.style.setProperty("zoom", "1");
      const r = e.getBoundingClientRect(), z = Math.max(0.72, Math.min(1, (window.innerHeight - (r.top + window.scrollY)) / r.height));
      e.style.setProperty("zoom", String(z)); setSkala(z);
    };
    ukur(); void document.fonts?.ready.then(ukur);
    window.addEventListener("resize", ukur);
    return () => window.removeEventListener("resize", ukur);
  }, []);
  return <div ref={isi} data-pas-layar style={{ position: "relative", zoom: skala }}>{children}</div>;
}
/** Centang pesanan terkirim: lingkaran membal masuk, lalu garisnya tergores. Sekali saja; diam bila HP disetel mengurangi gerakan. */
function CentangGerak() {
  return (
    <span aria-hidden className="centang-gerak" style={{ width: 72, height: 72, flex: "none", boxSizing: "border-box", borderRadius: 999, border: `6px solid ${t.surface}`, background: t.bandAlt, color: t.successText, display: "grid", placeItems: "center" }}>
      <style>{`@keyframes cgMasuk{0%{transform:scale(0)}60%{transform:scale(1.18)}100%{transform:scale(1)}}@keyframes cgGores{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}.centang-gerak{animation:cgMasuk .5s .15s cubic-bezier(.3,.7,.4,1) both}.centang-gerak path{stroke-dasharray:1;animation:cgGores .4s .55s ease-out both}@media (prefers-reduced-motion:reduce){.centang-gerak,.centang-gerak path{animation:none}}`}</style>
      <svg width="33" height="33" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path pathLength={1} d="M4 12l5 5L20 6" /></svg>
    </span>
  );
}
/* ---- shared sub-components ---- */
function Screen({ children, onHelp, showHelp, onCloseHelp, unavailNotice }: {
  children: React.ReactNode;
  onHelp?: () => void;
  showHelp?: boolean;
  onCloseHelp?: () => void;
  /** Nama menu yang baru saja dihapus otomatis dari keranjang karena sudah
   * tidak tersedia (admin mematikan/menghabiskannya). */
  unavailNotice?: string[] | null;
}) {
  return (
    <>
      <div style={{ background: t.bg, color: t.text, minHeight: "100%" }}>
        <div style={{ maxWidth: 460, margin: "0 auto", paddingBottom: 96, position: "relative" }}>{children}</div>
      </div>
      {unavailNotice && unavailNotice.length > 0 && (
        /* Di ATAS, bukan bawah — laman ini punya kolom isian (Nama/WA);
           toast bawah bisa ketutup keyboard pas orang tua sedang mengetik.
           top:74 memberi jarak dari tombol bantuan (?) di pojok kanan atas. */
        <div style={{ position: "fixed", left: 16, right: 16, top: 74, zIndex: 60, display: "flex", justifyContent: "center" }}>
          <div className="flex items-start gap-2" style={{ maxWidth: 420, width: "100%", background: t.band, color: t.onPrimary, borderRadius: 14, padding: "13px 16px", fontSize: 13.5, fontWeight: 600, lineHeight: 1.5, boxShadow: "0 14px 34px rgba(47,42,36,.3)" }}>
            <AlertCircle size={17} style={{ flex: "none", marginTop: 1 }} />
            <span>{unavailNotice.join(", ")} sudah tidak tersedia dan dihapus dari keranjang.</span>
          </div>
        </div>
      )}
      {onHelp && (
        <button onClick={onHelp} aria-label="Panduan pemesanan"
          style={{ position: "fixed", right: 16, top: 16, zIndex: 10, width: 48, height: 48, borderRadius: "50%", border: "none", background: t.band, color: t.onPrimary, cursor: "pointer", display: "grid", placeItems: "center", boxShadow: "0 2px 8px rgba(47,42,36,.16)", flexShrink: 0 }}
          onMouseEnter={(e) => (e.currentTarget.style.background = t.primaryHover)}
          onMouseLeave={(e) => (e.currentTarget.style.background = t.band)}>
          <HelpCircle size={24} strokeWidth={2.2} />
        </button>
      )}
      {showHelp && onCloseHelp && <HelpModal onClose={onCloseHelp} />}
    </>
  );
}
function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(47,42,36,.4)" }} />
      <div style={{ position: "relative", background: t.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxWidth: 460, width: "100%", margin: "0 auto", maxHeight: "88vh", overflowY: "auto", boxShadow: "0 -10px 40px rgba(47,42,36,.18)" }}>
        <div style={{ position: "sticky", top: 0, background: t.surface, padding: "16px 20px 12px", borderBottom: `1px solid ${t.divider}` }} className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span style={{ fontSize: 20 }}>🪷</span>
            <div style={{ fontSize: 18, fontWeight: 800 }}>Panduan Pemesanan</div>
          </div>
          <button onClick={onClose} aria-label="Tutup" style={{ border: `1.5px solid ${t.border}`, background: t.surface, cursor: "pointer", color: t.text, width: 36, height: 36, borderRadius: "50%", display: "grid", placeItems: "center" }}>
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: "20px 20px 32px" }}>
          <div style={{ fontSize: 13.5, color: t.text2, marginBottom: 20 }}>Cara memesan makanan untuk Ananda sangat mudah dan hanya membutuhkan waktu sekitar 2 menit.</div>

          {/* 5 Langkah */}
          {[
            ["Buka halaman pemesanan", "Masuk ke tautan canteen-gan-en.vercel.app/pesan, lalu tekan Mulai Memesan. Tanggal pemesanan sudah disiapkan secara otomatis."],
            ["Pilih menu yang diinginkan", "Jelajahi menu lewat deretan kategori (Makanan Utama, Lauk, Gorengan, Camilan Sehat, Snack, Buah, Dessert) atau gunakan kolom Cari. Tekan + Tambah pada setiap menu yang ingin dipesan; menu dengan pilihan ukuran menampilkan tombol Pilih."],
            ["Lanjut ke konfirmasi", "Setelah selesai memilih menu, tekan tombol kuning di bagian bawah layar, kemudian pilih Lanjut."],
            ["Lengkapi data Ananda", "Isi nama, tingkat, kelas, nomor WhatsApp, dan waktu pengambilan. Papa/Mama masih dapat mengubah jumlah pesanan di halaman ini."],
            ["Kirim pesanan", "Setelah semua data benar, tekan Kirim Pesanan. Jika muncul halaman hijau \"Pesanan Berhasil Dikirim\", pesanan telah kami terima. Tekan Salin Bukti Pesanan untuk menyimpan arsip."],
          ].map(([judul, isi], i) => (
            <div key={i} className="flex gap-3" style={{ background: t.surfaceSoft, border: `1px solid ${t.border}`, borderRadius: 14, padding: 14, marginBottom: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: "50%", background: t.band, color: t.onPrimary, display: "grid", placeItems: "center", fontWeight: 800, fontSize: 16, flex: "none" }}>{i + 1}</div>
              <div>
                <div style={{ fontSize: 15.5, fontWeight: 800, marginBottom: 4 }}>{judul}</div>
                <div style={{ fontSize: 14.5, color: t.text2, lineHeight: 1.55 }}>{isi}</div>
              </div>
            </div>
          ))}

          {/* Hal yang Perlu Diketahui */}
          <div style={{ background: t.surfaceSoft, border: `1px solid ${t.border}`, borderRadius: 14, padding: 16, marginTop: 16 }}>
            <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 10 }}>📌 Hal yang Perlu Diketahui</div>
            {[
              ["Pemesanan ditutup otomatis pukul 08.00 pada hari makan.", "Agar tidak terlewat, kami menyarankan melakukan pemesanan pada malam sebelumnya."],
              ["Pesanan yang sudah dikirim tidak dapat diubah melalui aplikasi.", "Mohon pastikan kembali menu dan jumlah pesanan sebelum menekan Kirim Pesanan."],
              ["Mohon menitipkan kotak bekal Ananda (beserta wadah tambahan untuk menu berkuah bila diperlukan) di pos satpam sebelum jam masuk sekolah.", "Untuk KB, TK, dan SD Kelas 1–2, pesanan akan diantarkan ke kelas. Untuk SD Kelas 3 ke atas hingga SMA, pesanan dapat diambil di lemari pengambilan bekal di lobby. Kantin tidak menyediakan wadah maupun alat makan."],
              ["Pembayaran dapat dilakukan secara tunai atau transfer ke rekening berikut.", ""],
            ].map(([bold, rest], i) => (
              <div key={i} style={{ fontSize: 14.5, lineHeight: 1.55, marginBottom: 10, paddingLeft: 14, borderLeft: `3px solid ${t.border}` }}>
                <span style={{ fontWeight: 700, color: t.text }}>{bold}</span>{rest && " "}
                <span style={{ color: t.text2 }}>{rest}</span>
              </div>
            ))}
            {/* Rekening — frame TERPISAH dari bullet supaya tidak "kayak
                list", langsung kebaca sebagai satu kartu pembayaran */}
            <div style={{ background: t.surface, border: `1.5px solid ${t.primaryLine}`, borderRadius: 14, padding: "14px 16px" }}>
              <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: ".05em", textTransform: "uppercase", color: t.amberText, marginBottom: 5 }}>Transfer ke</div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>BCA 7347028990</div>
              <div style={{ fontSize: 15, color: t.text2, marginTop: 2 }}>a.n. Roswinarti</div>
            </div>
            <div style={{ fontSize: 14, color: t.text2, marginTop: 14 }}>Apabila ada pertanyaan, Papa/Mama dapat menghubungi kantin melalui WhatsApp.</div>
          </div>

          {/* FAQ */}
          <div style={{ background: t.surfaceSoft, border: `1px solid ${t.border}`, borderRadius: 14, padding: 16, marginTop: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 10 }}>❓ Pertanyaan Umum</div>
            {[
              ["Apakah link pemesanan berbeda setiap hari?", "Tidak. Link selalu sama. Tanggal layanan ditentukan otomatis oleh kantin."],
              ["Memesan untuk 2 anak atau 2 waktu istirahat?", "Buat pesanan terpisah. Setelah pesanan pertama terkirim, tekan Buat Pesanan Lagi — data tidak perlu diisi ulang."],
              ["Bolehkah memesan lebih dari satu menu?", "Boleh. Papa/Mama dapat memilih beberapa menu sekaligus dalam satu pesanan."],
              ["Tombol \"Salin Bukti Pesanan\" menyalin apa?", "Menyalin teks bukti pesanan — bisa langsung ditempel (paste) ke chat WhatsApp, atau ke aplikasi Catatan/Notes di HP Papa/Mama untuk disimpan."],
            ].map(([q, a], i) => (
              <div key={i} style={{ marginBottom: i < 3 ? 12 : 0 }}>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: t.text, marginBottom: 3 }}>{q}</div>
                <div style={{ fontSize: 14, color: t.text2, lineHeight: 1.55 }}>{a}</div>
              </div>
            ))}
          </div>

          <div style={{ textAlign: "center", color: t.text2, fontSize: 13, marginTop: 22 }}>🪷 感恩 Gan En 🙏🏻✨</div>
        </div>
      </div>
    </div>
  );
}
function Top({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="flex items-center" style={{ gap: 4, padding: "14px 20px 8px", position: "sticky", top: 0, background: t.bg, zIndex: 5 }}>
      <button onClick={onBack} aria-label="Kembali" style={{ width: 44, height: 44, marginLeft: -12, border: "none", background: "transparent", cursor: "pointer", display: "grid", placeItems: "center", color: t.text }}>
        <ArrowLeft size={22} />
      </button>
      <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-.02em" }}>{title}</div>
    </div>
  );
}
function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 16, fontWeight: 700, color: t.text, margin: "4px 0 10px" }}>{children}</div>;
}
function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between" style={{ gap: 12, padding: "5px 0", fontSize: 14.5 }}>
      <span style={{ flex: "none", color: t.text2 }}>{k}</span><span style={{ fontWeight: 700, textAlign: "right" }}>{v}</span>
    </div>
  );
}
function Stepper({ val, onMinus, onPlus, hapus }: { val: number; onMinus: () => void; onPlus: () => void; /** jumlah 1: tong sampah, bukan minus */ hapus?: boolean }) {
  return (
    <div className="flex items-center justify-between" style={{ height: 42, borderRadius: 12, background: hapus ? t.bg : t.primaryLight }}>
      <button onClick={onMinus} aria-label={hapus && val <= 1 ? "Hapus" : "Kurangi"} style={stepBtn}>{hapus && val <= 1 ? <Trash2 size={17} /> : <Minus size={18} />}</button>
      <span style={{ minWidth: 22, textAlign: "center", fontWeight: hapus ? 600 : 700, fontSize: 16 }}>{val}</span>
      <button onClick={onPlus} aria-label="Tambah" style={stepBtn}><Plus size={18} /></button>
    </div>
  );
}
function BottomSheet({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(47,42,36,.35)" }} />
      <div style={{ position: "relative", background: t.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, boxSizing: "border-box", maxWidth: 460, width: "100%", margin: "0 auto", maxHeight: "75vh", overflowY: "auto", padding: 20 }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{title}</div>
          <button onClick={onClose} aria-label="Tutup" style={{ flex: "none", border: "none", background: "transparent", cursor: "pointer", color: t.text2, width: 44, height: 44, marginRight: -12, padding: 0, display: "grid", placeItems: "center" }}><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
const stepBtn: React.CSSProperties = { width: 44, height: 42, flex: "none", padding: 0, border: "none", background: "transparent", color: t.text, cursor: "pointer", display: "grid", placeItems: "center" };
/** Pilihan: krem-putih = belum, kuning lembut = terpilih */
const chip = (on: boolean): React.CSSProperties => ({ minHeight: 44, padding: "0 16px", borderRadius: 12, border: "none", background: on ? t.primaryLight : t.surface, color: t.text, fontSize: 14.5, fontWeight: on ? 700 : 500, cursor: "pointer", fontFamily: "inherit" });
const isian: React.CSSProperties = { width: "100%", height: 50, padding: "0 14px", border: "none", outline: "none", borderRadius: 12, background: t.bg, color: t.text, fontSize: 16, textAlign: "left", fontFamily: "inherit" };
/** Satu isian: nama kolom di atas, salahnya di sebelahnya */
function Isian({ label, salah, children }: { label: string; salah: string; children: React.ReactNode }) {
  return (
    <div style={{ padding: "6px 0" }}>
      <div className="flex justify-between" style={{ fontSize: 13.5, fontWeight: 600, color: t.text2, margin: "0 2px 6px" }}><span>{label}</span>{salah && <span style={{ color: t.error }}>{salah}</span>}</div>
      {children}
    </div>
  );
}
const tombolPetak: React.CSSProperties = { width: "100%", height: 42, borderRadius: 12, border: "none", background: t.divider, color: t.text, fontSize: 14.5, fontWeight: 600, display: "grid", placeItems: "center", cursor: "pointer", fontFamily: "inherit" };
const inp = (err: boolean): React.CSSProperties => ({ width: "100%", height: 52, fontSize: 16, color: t.text, background: t.surface, border: `1.5px solid ${err ? t.error : "transparent"}`, borderRadius: 14, padding: "0 14px", outline: "none", fontFamily: "inherit" });
function Field({ label, children, req, err }: { label: string; children: React.ReactNode; req?: boolean; err?: boolean }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>{label}{req && <span style={{ color: t.error }}> *</span>}</div>
      {children}{err && <div style={{ fontSize: 12.5, color: t.error, marginTop: 6 }}>Wajib diisi.</div>}
    </div>
  );
}
