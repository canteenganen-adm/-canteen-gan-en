import { useMemo, useState, useEffect, useRef } from "react";
import {
  Search, X, Plus, Minus, Check,
  Wallet, Trash2, Undo2, Calendar, ChevronDown,
} from "lucide-react";
import { Lembar } from "../components/LembarKantin";
import { SIMULASI, keranjangAsli } from "../components/PetunjukSorot";
import { IkonStruk } from "../components/IkonStruk";
import RailKategori from "../components/RailKategori";
import { TINGGI_CARI, PIL_KEMBALI, SUDUT, t, NAV_HEIGHT, BAR_BAWAH, NAMA_DAFTAR, KET_DAFTAR } from "../../lib/theme";
import { rupiah, uid, nowLabel, todayISO, serviceDateLabel, toTitleCase } from "../../lib/format";
import { TINGKAT_LIST, NO_KELAS_TINGKAT } from "../../lib/constants";
import { isAkhirPekan, namaHari, labelHariTgl, hariKerjaSebelum } from "../../lib/pekan";
import type { MenuItem, Transaction, Variant, Kelas } from "../../types";

/* ============================================================
   PENJUALAN — Canteen Gan En (Kasir Kilat, Buku Perintah bagian 3)
   Menu 3 kolom + panel struk yang SELALU terlihat (tanpa layar
   Ringkasan). Tunai = langsung tercatat Lunas, bisa diurungkan 5 detik
   (Urungkan = tandai Dibatalkan / soft-delete, TIDAK menghapus).
   Tagihan = pilih nama dari riwayat (satu ketukan) atau "Anak baru".
   Auto catat Tanggal+Waktu. Snapshot harga saat transaksi.
   ============================================================ */

interface CartLine {
  key: string;
  menuId: string;
  name: string;
  variant: string | null;
  price: number;
  qty: number;
}

type Cust = { nama: string; tingkat: string; kelas: string; wa: string };
type Snack = { msg: string; ok: boolean; undo: () => void };

function isToday(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

export default function Penjualan({
  menus,
  transactions,
  kelasList,
  menuHarian,
  menuHarianReady,
  onLoadDate,
  onTransaction,
  onCancelTransaction,
}: {
  menus: MenuItem[];
  transactions: Transaction[];
  kelasList: Kelas[];
  menuHarian: Record<string, MenuItem[] | null>;
  menuHarianReady: boolean;
  onLoadDate: (tanggal: string) => void;
  onTransaction: (tx: Transaction) => void | Promise<void>;
  /** Urungkan = tandai Dibatalkan (soft-delete), bukan hapus permanen. */
  onCancelTransaction: (id: string) => void;
}) {
  /* Tanggal kerja Penjualan — TERPISAH dari sesi PO. Default hari ini;
     dipilih mundur untuk input OTS susulan. */
  const todayIso = todayISO();
  const kunciTgl = "ganen_tgl_penjualan";
  const tglTersimpan = (): string | null => {
    try {
      const v = JSON.parse(localStorage.getItem(kunciTgl) || "null");
      if (v && v.hari === todayIso && typeof v.tgl === "string" && v.tgl <= todayIso) return v.tgl;
    } catch { /* tanpa penyimpanan: kembali ke hari ini */ }
    return null;
  };
  const [txDate, setTxDateState] = useState(() => tglTersimpan() || todayIso);
  const setTxDate = (tgl: string) => {
    setTxDateState(tgl);
    setPerluTanya(false); // tanggal sudah dipilih sendiri
    try { localStorage.setItem(kunciTgl, JSON.stringify({ hari: todayIso, tgl })); } catch { /* abaikan */ }
  };
  const isBackdate = txDate !== todayIso;
  /* Uang Penjualan yang masuk hari ini, di bawah judul (pemilik 28 Des: "Des · Masuk Rp xxx", menggantikan jam berjalan) */
  const masukHariIni = useMemo(() => transactions.reduce((n, x) => {
    const tgl = x.serviceDate || new Date(new Date(x.createdAt).getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
    return x.source === "penjualan" && x.paid && !x.cancelledAt && !x.deletedAt && tgl === todayIso ? n + x.total : n;
  }, 0), [transactions, todayIso]);
  const kunciTanya = `ganen_tanya_tgl_${todayIso}`;
  /* Sabtu/Minggu: tanya "Catat untuk Jumat?" BARU saat menu pertama diketuk, bukan saat tab dibuka (pemilik 26 Des: "kalau cuma lihat-lihat, tidak bisa keluar").
     Ditutup tanpa menjawab = tidak ada yang dicatat, dan ditanya lagi pada ketukan menu berikutnya. */
  const [tanyaTgl, setTanyaTgl] = useState(false);
  const [perluTanya, setPerluTanya] = useState(() => {
    if (!isAkhirPekan(todayIso) || tglTersimpan()) return false;
    try { return sessionStorage.getItem(kunciTanya) !== "1"; } catch { return true; }
  });
  const jawabTgl = (tgl: string) => {
    try { sessionStorage.setItem(kunciTanya, "1"); } catch { /* tanya lagi di muat ulang */ }
    setTxDate(tgl);
    setTanyaTgl(false);
  };
  const snapTx = menuHarian[txDate];
  useEffect(() => {
    if (isBackdate && menuHarianReady && snapTx === undefined) onLoadDate(txDate);
  }, [txDate, isBackdate, menuHarianReady, snapTx, onLoadDate]);
  const pakaiSnapshot = isBackdate && menuHarianReady && !!snapTx;
  const sourceMenus = pakaiSnapshot ? (snapTx as MenuItem[]) : menus;

  const sales = useMemo(() => sourceMenus.filter((m) => m.channels.sales), [sourceMenus]);
  const cats = useMemo(
    () => ["Semua", ...Array.from(new Set(sales.map((m) => m.category))).sort((a, b) => a.localeCompare(b, "id"))],
    [sales]
  );

  const [cat, setCat] = useState("Semua");
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [variantFor, setVariantFor] = useState<MenuItem | null>(null);
  const [billing, setBilling] = useState<null | "baru">(null);
  const [saranTertutup, setSaranTertutup] = useState(false);
  const [form, setForm] = useState({ nama: "", tingkat: "", kelas: "", wa: "" });
  const [tried, setTried] = useState(false);
  const [snack, setSnack] = useState<Snack | null>(null);
  const [cartUndo, setCartUndo] = useState<{ type: "line"; line: CartLine } | { type: "all"; cart: CartLine[] } | null>(null);

  useEffect(() => {
    if (!snack) return;
    const id = setTimeout(() => setSnack(null), 5000);
    return () => clearTimeout(id);
  }, [snack]);
  useEffect(() => {
    if (!cartUndo) return;
    const id = setTimeout(() => setCartUndo(null), 5000);
    return () => clearTimeout(id);
  }, [cartUndo]);

  /* Tinggi panel struk diukur supaya petak menu terakhir tidak tertutup. */
  const kosong = cart.length === 0;
  /* Bar ringkas (badge) di atas nav; rincian pesanan = lembar yang naik dari bawah saat "Lihat Pesanan" diketuk. */
  const [lihatPesanan, setLihatPesanan] = useState(false);
  const panelH = kosong ? 0 : 84;
  useEffect(() => { if (kosong) setLihatPesanan(false); }, [kosong]);

  const filtered = useMemo(
    () => sales.filter((m) => (cat === "Semua" || m.category === cat) && m.name.toLowerCase().includes(q.toLowerCase())),
    [sales, cat, q]
  );

  const count = cart.reduce((s, l) => s + l.qty, 0);
  const total = cart.reduce((s, l) => s + l.price * l.qty, 0);
  const qtyOf = (menuId: string) => cart.filter((l) => l.menuId === menuId).reduce((s, l) => s + l.qty, 0);

  const addLine = (menu: MenuItem, variant?: Variant) => {
    const key = menu.id + (variant ? ":" + variant.id : "");
    const price = variant ? variant.price : (menu.price ?? 0);
    setCart((c) => {
      const i = c.findIndex((l) => l.key === key);
      if (i >= 0) { const n = [...c]; n[i] = { ...n[i], qty: n[i].qty + 1 }; return n; }
      return [...c, { key, menuId: menu.id, name: menu.name, variant: variant?.name || null, price, qty: 1 }];
    });
  };
  /* Simulasi petunjuk: keranjang asli disimpan dulu, dikembalikan sesudahnya; selama simulasi tidak ada yang bisa dicatat (commit ditolak). */
  const simulasi = useRef<CartLine[] | null>(null), cartKini = useRef(cart); cartKini.current = cart;
  keranjangAsli.isi = (simulasi.current ?? cart).length;
  useEffect(() => () => { keranjangAsli.isi = 0; }, []);
  useEffect(() => {
    const f = (e: Event) => {
      if ((e as CustomEvent<boolean>).detail) { if (!simulasi.current) simulasi.current = cartKini.current; setCart([]); }
      else if (simulasi.current) { setCart(simulasi.current); simulasi.current = null; }
      setCartUndo(null); setVariantFor(null); setBilling(null); setLihatPesanan(false);
    };
    window.addEventListener(SIMULASI, f);
    return () => window.removeEventListener(SIMULASI, f);
  }, []);
  const tapMenu = (menu: MenuItem) => {
    if (perluTanya && !simulasi.current) { setTanyaTgl(true); return; }
    if (menu.variants.length) setVariantFor(menu); else addLine(menu);
  };
  /** Minus pada jumlah 1 = hapus baris LEWAT jalur Undo (bukan hilang senyap). */
  const changeQty = (key: string, d: number) => {
    const line = cart.find((l) => l.key === key);
    if (line && line.qty + d <= 0) { removeCartLine(key); return; }
    setCart((c) => c.map((l) => (l.key === key ? { ...l, qty: l.qty + d } : l)));
  };
  const removeCartLine = (key: string) => {
    const line = cart.find((l) => l.key === key);
    if (!line) return;
    setCart((c) => c.filter((l) => l.key !== key));
    setCartUndo({ type: "line", line });
  };
  const clearCart = () => {
    if (cart.length === 0) return;
    setCartUndo({ type: "all", cart });
    setCart([]);
  };
  const undoCart = () => {
    if (!cartUndo) return;
    if (cartUndo.type === "line") setCart((c) => [...c, cartUndo.line]);
    else setCart(cartUndo.cart);
    setCartUndo(null);
  };

  const kelasNeeded = form.tingkat !== "" && form.tingkat !== NO_KELAS_TINGKAT;
  const kelasOptions = kelasList.filter((k) => k.tingkat === form.tingkat);

  /* Pelanggan dikenal dari riwayat transaksi. Dedupe per (nama, kelas) — dua
     anak beda kelas dengan nama sama tampil TERPISAH. Utang = total transaksi
     belum lunas (tidak dibatalkan) milik pasangan itu. */
  const knownCustomers = useMemo(() => {
    const map = new Map<string, { nama: string; wa: string; tingkat: string; kelas: string; terakhir: string; utang: number }>();
    [...transactions]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .forEach((tx) => {
        const nama = tx.customer.nama.trim();
        if (!nama) return;
        const key = `${nama.toLowerCase()}|${(tx.customer.kelas || "").toLowerCase()}`;
        if (!map.has(key)) {
          map.set(key, {
            nama, wa: tx.customer.wa || "", tingkat: tx.customer.tingkat || "",
            kelas: tx.customer.kelas || "",
            terakhir: tx.serviceDate || tx.createdAt.slice(0, 10), utang: 0,
          });
        }
        if (!tx.paid && !tx.cancelledAt) map.get(key)!.utang += tx.total;
      });
    return Array.from(map.values());
  }, [transactions]);

  /* Alur lama: ketik nama, saran dari riwayat muncul; ketuk saran = isi nama, tingkat, kelas, WA sekaligus; lalu Simpan. */
  const namaQ = form.nama.trim().toLowerCase();
  const saranNama = useMemo(() => {
    if (saranTertutup || namaQ.length < 2) return [];
    return knownCustomers.filter((c) => c.nama.toLowerCase().includes(namaQ)).slice(0, 5);
  }, [knownCustomers, namaQ, saranTertutup]);
  const pilihSaran = (c: { nama: string; wa: string; tingkat: string; kelas: string }) => {
    setForm({ nama: c.nama, tingkat: c.tingkat, kelas: c.kelas, wa: c.wa });
    setSaranTertutup(true);
  };
  /** Isi otomatis kolom KOSONG hanya bila nama persis cocok dengan TEPAT SATU pelanggan; nama kembar beda kelas dipilih lewat saran. */
  const namaBerubah = (nama: string) => {
    setSaranTertutup(false);
    const m = knownCustomers.filter((c) => c.nama.toLowerCase() === nama.trim().toLowerCase());
    setForm((f) => m.length === 1
      ? { nama, tingkat: f.tingkat || m[0].tingkat, kelas: f.kelas || m[0].kelas, wa: f.wa || m[0].wa }
      : { ...f, nama });
  };

  /** Pengaman ketuk dua kali / sinyal lambat: satu pencatatan per 2 detik (dua ketukan cepat dulu bisa jadi dua transaksi sama). */
  const catatTerakhir = useRef(0);
  const commit = (paid: boolean, customer?: Cust) => {
    if (cart.length === 0 || simulasi.current) return;
    const sekarang = Date.now();
    if (sekarang - catatTerakhir.current < 2000) return;
    catatTerakhir.current = sekarang;
    const savedCart = cart, savedForm = form;
    const tx: Transaction = {
      id: uid(),
      source: "penjualan",
      paid,
      customer: customer
        ? { nama: customer.nama, tingkat: customer.tingkat, kelas: customer.kelas, wa: customer.wa || undefined }
        : { nama: "", kelas: "" },
      createdAt: new Date().toISOString(),
      label: nowLabel(),
      serviceDate: txDate,
      items: cart.map((l) => ({ name: l.name, variant: l.variant, price: l.price, qty: l.qty })),
      total,
    };
    const inserted = Promise.resolve(onTransaction(tx)).catch(() => {});
    setCart([]); setBilling(null); setForm({ nama: "", tingkat: "", kelas: "", wa: "" }); setTried(false);
    const utk = isBackdate ? ` untuk ${serviceDateLabel(txDate)}` : "";
    /* Urungkan = MUNDUR SATU LANGKAH, bukan batal pesan (pemilik 30 Des): transaksinya ditandai Dibatalkan sesudah simpan selesai, lalu lembar yang tadi terbuka lagi dengan isinya
       (Tunai → Pesanan; Tagihan → isian nama yang masih lengkap). Kalau keranjang sudah diisi pesanan baru, keranjang baru itu tidak ditimpa. */
    const undo = () => {
      inserted.then(() => onCancelTransaction(tx.id));
      catatTerakhir.current = 0;
      setSnack(null);
      if (cartKini.current.length) return;
      setCart(savedCart); setCartUndo(null); setLihatPesanan(true);
      if (!paid) { setForm(savedForm); setTried(false); setSaranTertutup(true); setBilling("baru"); }
    };
    setSnack(paid
      ? { ok: true, msg: `Lunas · ${rupiah(tx.total)}${utk}`, undo }
      : { ok: false, msg: `Tagihan${utk} · ${customer?.nama} (${customer?.kelas || customer?.tingkat})`, undo });
  };
  const submitBaru = () => {
    if (!form.nama.trim() || !form.tingkat || (kelasNeeded && !form.kelas)) { setTried(true); return; }
    commit(false, { ...form, kelas: kelasNeeded ? form.kelas : "" });
  };

  // Petak 3 kolom dengan harga singkat kecil di bawah nama (pemilik 30 Des): "12k", ukuran beda harga "10–15k".
  const hargaSingkat = (m: MenuItem) => {
    const hs = (m.variants.length ? m.variants.map((v) => v.price) : [m.price ?? 0]).filter((h) => h > 0);
    if (!hs.length) return "";
    const k = (n: number) => (n / 1000).toLocaleString("id-ID"), a = Math.min(...hs), z = Math.max(...hs);
    if (a < 1000) return a === z ? rupiah(a) : `${rupiah(a)}–${rupiah(z)}`; // harga salah ketik (Rp30) harus terlihat, bukan "0,03k"
    return a === z ? `${k(a)}k` : `${k(a)}–${k(z)}k`;
  };
  const menuCard = (m: MenuItem) => {
    const inCart = qtyOf(m.id), harga = hargaSingkat(m);
    return (
      <button key={m.id} data-sorot="jajan" data-ukuran={m.variants.length ? "" : undefined} onClick={() => tapMenu(m)}
        className="flex flex-col justify-center"
        style={{ position: "relative", minWidth: 0, width: "100%", minHeight: 62, boxSizing: "border-box", textAlign: "left", cursor: "pointer", background: inCart ? t.primaryLight : t.surface, border: "none", borderRadius: 14, padding: "10px 12px", fontFamily: "inherit", color: t.text }}>
        {inCart > 0 && (
          <span style={{ position: "absolute", top: -6, right: -4, minWidth: 22, height: 22, padding: "0 6px", borderRadius: 999, background: t.text, color: t.surface, fontSize: 13, fontWeight: 700, display: "grid", placeItems: "center" }}>{inCart}</span>
        )}
        <div style={{ fontSize: 14.5, fontWeight: 600, lineHeight: 1.35, display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden", wordBreak: "break-word" }}>{toTitleCase(m.name)}</div>
        {harga && <div style={{ marginTop: 3, fontSize: 14, fontWeight: 500, color: t.text2 }}>{harga}</div>}
      </button>
    );
  };

  const byCat: Record<string, MenuItem[]> = {};
  filtered.forEach((m) => { (byCat[m.category] = byCat[m.category] || []).push(m); });
  const sectionCats = cats.filter((c) => c !== "Semua" && byCat[c]);
  const grid3: React.CSSProperties = { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 };
  const tglPil = `${namaHari(txDate)}, ${parseInt(txDate.slice(8, 10), 10)} ${["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"][parseInt(txDate.slice(5, 7), 10) - 1]}`;
  void isToday;
  const pilihTgl = (
    <input type="date" value={txDate} max={todayIso}
      onChange={(e) => e.target.value && setTxDate(e.target.value)}
      onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* sudah terbuka / tidak didukung */ } }}
      aria-label="Tanggal transaksi"
      style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", width: "100%", height: "100%" }} />
  );

  return (
    <div style={{ background: t.bg, color: t.text, height: "100%", position: "relative", display: "flex", flexDirection: "column" }}>
      <style>{`.pos-scroll::-webkit-scrollbar{display:none}`}</style>
      {tanyaTgl && (
        <div style={{ position: "fixed", inset: 0, zIndex: 90, display: "grid", placeItems: "center", padding: 24 }}>
          <div onClick={() => setTanyaTgl(false)} style={{ position: "absolute", inset: 0, background: "rgba(47,42,36,.4)" }} />
          <div role="dialog" aria-label="Tanggal penjualan" style={{ position: "relative", background: t.surface, borderRadius: SUDUT.lembar, width: "100%", maxWidth: 340, padding: "22px 20px 18px", boxShadow: "0 18px 50px rgba(47,42,36,.3)" }}>
            <button onClick={() => setTanyaTgl(false)} aria-label="Tutup" style={{ position: "absolute", top: 8, right: 8, width: 44, height: 44, border: "none", background: "transparent", color: t.text2, display: "grid", placeItems: "center", cursor: "pointer" }}><X size={20} /></button>
            <div style={{ fontSize: 14.5, color: t.text2, fontWeight: 500 }}>Hari ini {labelHariTgl(todayIso)}</div>
            <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-.02em", lineHeight: 1.2, margin: "4px 0 18px" }}>Catat untuk<br />{labelHariTgl(hariKerjaSebelum(todayIso, 1)[0])}?</div>
            <div className="flex gap-2">
              <div style={{ position: "relative", flex: 1, minWidth: 0, height: 56, borderRadius: SUDUT.tombol, background: t.divider, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, color: t.text, fontWeight: 700, fontSize: 15.5 }}>
                <Calendar size={18} /> Tanggal lain
                <input type="date" max={todayIso} aria-label="Pilih tanggal lain"
                  onChange={(e) => e.target.value && jawabTgl(e.target.value)}
                  onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* picker native */ } }}
                  style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", width: "100%", height: "100%" }} />
              </div>
              <button onClick={() => jawabTgl(hariKerjaSebelum(todayIso, 1)[0])}
                style={{ flex: 1, minWidth: 0, height: 56, borderRadius: SUDUT.tombol, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 800, fontSize: 18, cursor: "pointer", fontFamily: "inherit" }}>
                Ya
              </button>
            </div>
          </div>
        </div>
      )}
      <div style={{ maxWidth: 460, margin: "0 auto", width: "100%", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>

        {/* Judul + pil tanggal */}
        <div style={{ padding: "10px 20px 10px", flex: "none" }}>
          <div className="flex items-center justify-between" style={{ minHeight: 44 }}>
            {/* Hari ini: tanggal dan uang masuk + ikon kalender. Susulan: tanggalnya WAJIB terlihat (uang bisa masuk hari yang salah), kanan "Hari ini". */}
            <div style={{ position: "relative", minWidth: 0 }}>
              <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-.02em" }}>Penjualan</div>
              {isBackdate && <div className="flex items-center" style={{ gap: 3, marginTop: 1, fontSize: 14, fontWeight: 700, whiteSpace: "nowrap" }}>{tglPil} <ChevronDown size={16} strokeWidth={2.2} style={{ flex: "none" }} /></div>}
              {!isBackdate && <div style={{ marginTop: 1, fontSize: 14, fontWeight: 500, color: t.text2, whiteSpace: "nowrap" }}>{tglPil} · Masuk <b style={{ fontWeight: 700, color: t.successText }}>{rupiah(masukHariIni)}</b></div>}
              {isBackdate && pilihTgl}
            </div>
            {!isBackdate && (
              <div style={{ position: "relative", flex: "none", width: 44, height: 44, marginRight: -11, display: "grid", placeItems: "center", color: t.text2 }}>
                <Calendar size={22} strokeWidth={1.9} />
                {pilihTgl}
              </div>
            )}
            {isBackdate && (
              <button onClick={() => setTxDate(todayIso)} aria-label="Kembali ke hari ini"
                style={{ flex: "none", minHeight: 44, padding: 0, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
                <span style={PIL_KEMBALI}>Hari ini</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2" style={{ marginTop: 10, height: TINGGI_CARI, background: t.surface, borderRadius: 12, padding: "0 12px", boxSizing: "border-box" }}>
            <Search size={18} color={t.text2} style={{ flex: "none" }} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari menu…" aria-label="Cari menu"
              style={{ border: "none", outline: "none", background: "transparent", fontSize: 16, width: "100%", minWidth: 0, color: t.text, fontFamily: "inherit" }} />
            {q && <X size={18} color={t.text2} style={{ cursor: "pointer", flex: "none" }} onClick={() => setQ("")} />}
          </div>

          {/* Kategori: gaya sama di semua layar dapur (RailKategori) */}
          <div style={{ marginTop: 6 }}>
            <RailKategori pilihan={cats.map((c) => ({ id: c, label: c }))} nilai={cat} onPilih={setCat} />
          </div>
        </div>

        {/* Petak menu */}
        <div className="pos-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", scrollbarWidth: "none", borderTop: `1px solid ${t.divider}`, padding: `14px 20px ${panelH + NAV_HEIGHT + 16}px` }}>
          {filtered.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 0", color: t.text2 }}>Menu tidak ditemukan.</div>
          ) : cat === "Semua" ? (
            sectionCats.map((c) => (
              <div key={c} style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: t.text2, margin: "2px 2px 8px" }}>{c}</div>
                <div style={grid3}>{byCat[c].map(menuCard)}</div>
              </div>
            ))
          ) : (
            <div style={grid3}>{filtered.map(menuCard)}</div>
          )}
        </div>
      </div>

      {/* Panel struk — menempel di atas bottom nav, selalu terlihat */}
      {/* Bar ringkas: jumlah item + total, ketuk = rincian naik dari bawah */}
      {!kosong && !lihatPesanan && (
        <div style={{ position: "fixed", left: 0, right: 0, bottom: NAV_HEIGHT + 10, zIndex: 20, padding: "0 20px", pointerEvents: "none" }}>
          <style>{`@keyframes ganen-naik{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}@keyframes ganen-sheet-naik{from{transform:translateY(100%)}to{transform:none}}@keyframes ganen-sheet-gelap{from{opacity:0}to{opacity:1}}`}</style>
          <div className="flex items-center justify-between" style={{ maxWidth: 420, margin: "0 auto", ...BAR_BAWAH, padding: "8px 8px 8px 20px", pointerEvents: "auto", animation: "ganen-naik .2s ease-out" }}>
            <div>
              <div style={{ fontSize: 12.5, color: t.text2 }}>{count} item</div>
              <div style={{ fontSize: 17, fontWeight: 700, color: t.text }}>{rupiah(total)}</div>
            </div>
            <button onClick={() => setLihatPesanan(true)}
              style={{ height: 48, padding: "0 22px", borderRadius: 10, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
              Lihat Pesanan
            </button>
          </div>
        </div>
      )}

      {/* Lembar pesanan: daftar bergulir, total dan tombol selalu terlihat. Kuning HANYA di Tunai. */}
      {!kosong && lihatPesanan && (
        <Lembar judul="Pesanan" sub={<>
          {/* Tanggal susulan WAJIB terlihat di sini (oranye): uang bisa masuk hari yang salah */}
          <span style={{ color: isBackdate ? t.warnText : t.text2 }}>{tglPil.split(", ")[1]} <JamJalan /></span>
          <button onClick={clearCart} aria-label="Kosongkan semua" style={{ minHeight: 44, padding: 0, border: "none", background: "transparent", color: t.error, fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Kosongkan</button>
        </>} z={45} onClose={() => setLihatPesanan(false)} kaki={
          <>
            {cartUndo?.type === "line" && (
              <div className="flex items-center justify-between" style={{ gap: 12, minHeight: 44, fontSize: 14, color: t.text2 }}>
                <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{toTitleCase(cartUndo.line.name)} dihapus</span>
                <button onClick={undoCart} style={{ flex: "none", minHeight: 44, padding: 0, border: "none", background: "transparent", color: t.text, fontSize: 14, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer", fontFamily: "inherit" }}>Urungkan</button>
              </div>
            )}
            <div className="flex items-baseline justify-between" style={{ padding: "12px 0 14px" }}>
              <span style={{ fontSize: 15, color: t.text2 }}>Total {count} item</span>
              <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-.03em", lineHeight: 1.2 }}>{rupiah(total)}</span>
            </div>
            <div className="flex" style={{ gap: 10 }}>
              <button onClick={() => { setForm({ nama: "", tingkat: "", kelas: "", wa: "" }); setTried(false); setSaranTertutup(false); setBilling("baru"); }} className="flex items-center justify-center"
                style={{ flex: 1, height: 50, gap: 8, borderRadius: 16, border: "none", background: t.divider, color: t.text, fontWeight: 700, fontSize: 16, cursor: "pointer", fontFamily: "inherit" }}>
                <IkonStruk size={20} strokeWidth={2} /> Tagihan
              </button>
              <button onClick={() => commit(true)} className="flex items-center justify-center"
                style={{ flex: 1.35, height: 50, gap: 8, borderRadius: 16, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 800, fontSize: 17, cursor: "pointer", fontFamily: "inherit" }}>
                <Wallet size={20} /> Tunai
              </button>
            </div>
          </>
        }>
          <div style={{ padding: "0 20px" }}>
            <div style={{ background: t.surface, borderRadius: SUDUT.kartu, padding: "6px 10px 6px 16px" }}>
              {cart.map((l) => (
                <div key={l.key} className="flex items-center" style={{ minHeight: 64, gap: 12, padding: "9px 0", boxSizing: "border-box" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15.5, fontWeight: 600, lineHeight: 1.3, overflowWrap: "anywhere" }}>{toTitleCase(l.name)}{l.variant ? ` ${l.variant}` : ""}</div>
                    <div style={{ marginTop: 1, fontSize: 14, color: t.text2 }}>{rupiah(l.price * l.qty)}</div>
                  </div>
                  <Stepper onMinus={() => changeQty(l.key, -1)} onPlus={() => changeQty(l.key, 1)} val={l.qty} />
                </div>
              ))}
            </div>
          </div>
        </Lembar>
      )}

      {/* Pilih ukuran */}
      {variantFor && (
        <Sheet onClose={() => setVariantFor(null)} title={variantFor.name}>
          <div style={{ fontSize: 13, color: t.text2, marginBottom: 12 }}>Pilih ukuran / jenis:</div>
          {variantFor.variants.map((v) => (
            <button key={v.id} data-sorot="ukuran" onClick={() => { addLine(variantFor, v); setVariantFor(null); }} className="flex items-center justify-between" style={{ width: "100%", height: 56, marginBottom: 10, borderRadius: SUDUT.tombol, border: "none", background: t.divider, padding: "0 16px", cursor: "pointer", fontFamily: "inherit" }}>
              <span style={{ fontSize: 16, fontWeight: 600 }}>{v.name}</span>
              <span className="flex items-center gap-2" style={{ fontSize: 16, fontWeight: 600 }}>{rupiah(v.price)} <Plus size={18} color={t.text2} /></span>
            </button>
          ))}
        </Sheet>
      )}

      {/* Anak baru — form lama */}
      {billing === "baru" && (
        <Sheet onClose={() => setBilling(null)} title="Tagihan">
          <Field label="Nama Lengkap" req tried={tried} val={form.nama}>
            <input autoFocus value={form.nama} onChange={(e) => namaBerubah(e.target.value)} placeholder="Nama lengkap" style={inputStyle(tried && !form.nama.trim())} />
            {saranNama.length > 0 && (
              <div style={{ marginTop: 6, background: t.primaryLight, borderRadius: SUDUT.tombol, overflow: "hidden" }}>
                {saranNama.map((c) => (
                  <button key={`${c.nama.toLowerCase()}|${c.kelas.toLowerCase()}`} onClick={() => pilihSaran(c)} className="flex items-center gap-3"
                    style={{ width: "100%", minHeight: 56, padding: "6px 12px", background: "transparent", border: "none", borderBottom: `1px solid ${t.bg}`, cursor: "pointer", textAlign: "left", fontFamily: "inherit", color: t.text }}>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", ...NAMA_DAFTAR, overflowWrap: "anywhere" }}>{c.nama}</span>
                      <span style={{ display: "block", ...KET_DAFTAR, color: t.text2 }}>{c.kelas || c.tingkat || "—"}</span>
                    </span>
                    {c.utang > 0 && (
                      <span style={{ flex: "none", textAlign: "right", color: t.error, fontSize: 13, fontWeight: 600, lineHeight: 1.3 }}>
                        Utang<br /><span>{rupiah(c.utang)}</span>
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </Field>
          <Field label="Tingkat" req tried={tried} val={form.tingkat}>
            <div className="flex gap-2" style={{ flexWrap: "wrap" }}>
              {TINGKAT_LIST.map((tg) => {
                const on = tg === form.tingkat;
                return (
                  <button key={tg} onClick={() => setForm({ ...form, tingkat: tg, kelas: "" })}
                    style={{ height: 44, padding: "0 14px", borderRadius: SUDUT.tombol, fontSize: 14, fontWeight: on ? 700 : 500, cursor: "pointer", border: "none", background: on ? t.primary : t.divider, color: t.text, fontFamily: "inherit" }}>
                    {tg}
                  </button>
                );
              })}
            </div>
          </Field>
          {kelasNeeded && (
            <Field label="Kelas" req tried={tried} val={form.kelas}>
              {kelasOptions.length === 0 ? (
                <div style={{ fontSize: 13, color: t.text2 }}>Belum ada kelas untuk {form.tingkat} . Tambahkan di Kantin → Waktu → Daftar Kelas.</div>
              ) : (
                <div className="flex gap-2" style={{ flexWrap: "wrap" }}>
                  {kelasOptions.map((k) => {
                    const on = k.nama === form.kelas;
                    return (
                      <button key={k.id} onClick={() => setForm({ ...form, kelas: k.nama })}
                        style={{ height: 44, padding: "0 14px", borderRadius: SUDUT.tombol, fontSize: 14, fontWeight: on ? 700 : 500, cursor: "pointer", border: "none", background: on ? t.primary : t.divider, color: t.text, fontFamily: "inherit" }}>
                        {k.nama}
                      </button>
                    );
                  })}
                </div>
              )}
            </Field>
          )}
          <Field label="WhatsApp">
            <input value={form.wa} onChange={(e) => setForm({ ...form, wa: e.target.value.replace(/\D/g, "") })} placeholder="08…" inputMode="numeric" style={inputStyle(false)} />
          </Field>
          <button onClick={submitBaru} className="flex items-center justify-center gap-2" style={{ width: "100%", height: 56, borderRadius: SUDUT.tombol, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 800, fontSize: 16, cursor: "pointer", marginTop: 8, fontFamily: "inherit" }}>
            <Check size={20} /> Simpan ke Tagihan · {rupiah(total)}
          </button>
        </Sheet>
      )}

      {/* Toast gelap: Urungkan keranjang, atau hasil Tunai/Tagihan */}
      {(cartUndo || snack) && !(lihatPesanan && !kosong) && (
        <div style={{ position: "fixed", left: 20, right: 20, bottom: NAV_HEIGHT + panelH + 12, zIndex: 60, display: "flex", justifyContent: "center" }}>
          <div className="flex items-center gap-3" style={{ maxWidth: 420, width: "100%", ...BAR_BAWAH, padding: "8px 8px 8px 20px" }}>
            {!cartUndo && snack && (
              <span style={{ width: 24, height: 24, borderRadius: "50%", background: snack.ok ? t.success : t.text2, display: "grid", placeItems: "center", flex: "none", color: "#fff" }}>
                {snack.ok ? <Check size={15} /> : <IkonStruk size={14} />}
              </span>
            )}
            <span style={{ flex: 1, minWidth: 0, fontSize: 14.5, fontWeight: 600, overflowWrap: "anywhere" }}>
              {cartUndo ? (cartUndo.type === "line" ? `${cartUndo.line.name} dihapus` : "Keranjang dikosongkan") : snack?.msg}
            </span>
            <button onClick={cartUndo ? undoCart : snack?.undo} className="flex items-center gap-1"
              style={{ flex: "none", minHeight: 44, padding: "0 16px", borderRadius: 10, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 700, fontSize: 14.5, cursor: "pointer", fontFamily: "inherit" }}>
              <Undo2 size={16} /> Urungkan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---- shared bits ---- */
function Sheet({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return <Lembar judul={title} z={50} onClose={onClose}><div style={{ padding: "2px 20px 0" }}>{children}</div></Lembar>;
}
/** Jam WIB berjalan "11:30:00" (komponen sendiri supaya layar kasir tidak dirender ulang tiap detik). */
const jamWIB = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(11, 19);
function JamJalan() {
  const [jam, setJam] = useState(jamWIB);
  useEffect(() => { const id = setInterval(() => setJam(jamWIB()), 1000); return () => clearInterval(id); }, []);
  return <>{jam}</>;
}
/** Satu kapsul: − jumlah +. Jumlah 1 = tong sampah (hapus, bisa diurungkan). */
function Stepper({ onMinus, onPlus, val }: { onMinus: () => void; onPlus: () => void; val: number }) {
  const b: React.CSSProperties = { width: 44, height: 44, border: "none", background: "transparent", color: t.text, cursor: "pointer", display: "grid", placeItems: "center", padding: 0 };
  return (
    <div className="flex items-center" style={{ flex: "none", background: t.divider, borderRadius: 22 }}>
      <button onClick={onMinus} aria-label={val > 1 ? "Kurangi" : "Hapus"} style={b}>{val > 1 ? <Minus size={18} /> : <Trash2 size={17} strokeWidth={1.8} color={t.text2} />}</button>
      <span style={{ minWidth: 22, textAlign: "center", fontWeight: 700, fontSize: 17 }}>{val}</span>
      <button onClick={onPlus} aria-label="Tambah" style={b}><Plus size={18} /></button>
    </div>
  );
}
const inputStyle = (err: boolean): React.CSSProperties => ({
  width: "100%", height: 52, fontSize: 16, color: t.text, background: t.divider,
  border: err ? `1.5px solid ${t.error}` : "none", borderRadius: SUDUT.tombol, padding: "0 14px", outline: "none", fontFamily: "inherit",
});
function Field({ label, children, req, tried, val }: { label: string; children: React.ReactNode; req?: boolean; tried?: boolean; val?: string }) {
  const err = req && tried && !String(val || "").trim();
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{label}{req && <span style={{ color: t.error }}> *</span>}</div>
      {children}
      {err && <div style={{ fontSize: 12.5, color: t.error, marginTop: 6 }}>Wajib diisi.</div>}
    </div>
  );
}
