import FotoProfil from "./FotoProfil";
import { namaUntukHeader } from "../../lib/siapa";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Check, CheckCheck, ChevronDown, Send } from "lucide-react";
import { t } from "../../lib/theme";
import { toTitleCase } from "../../lib/format";
import type { Transaction } from "../../types";

/* ============================================================
   LEMBAR CETAK PRE-ORDER — cadangan kertas bila sinyal/layar bermasalah, dan supaya Papa tidak harus menatap HP.
   Memakai fitur cetak browser (window.print): printer apa pun yang muncul di menu Cetak HP
   (AirPrint di iPhone; di Android printer thermal lewat aplikasi "print service"), atau Simpan PDF.
   DUA UKURAN kertas (pemilik 11 Nov): "Struk 58 mm" (printer thermal murah) dan "A4".
   DUA URUTAN: "Nama A–Z" (bawaan: kotak bekal datang acak dan kadang hanya bertulis nama) atau "Per kelas".
   Tiap anak: kotak centang, NAMA, kelas, jam ambil, kode PO, isi pesanan. Tanggal cukup sekali di kop.
   Hanya membaca data yang sudah ada di layar. Tidak mengubah apa pun.
   ============================================================ */

export type GrupCetak = {
  nama: string;
  tingkat: string;
  kelas: string;
  ambil: string;
  allPacked: boolean;
  /** Semua item dari semua pesanan anak ini (untuk waktu ambil ini). */
  items: Transaction["items"];
  jumlahPesanan: number;
  /** Kode PO tiap pesanan (PO-XXXXXX). */
  kode?: string[];
  /** Tiap pesanan anak ini dengan jam masuknya: dipakai untuk cetak SUSULAN (hanya yang masuk setelah cetak terakhir). */
  pesanan?: { masuk: string; items: Transaction["items"]; kode?: string }[];
};

/** Pesanan satu hari layanan, digabung per orang dan waktu ambil (aturan sama dengan daftar Pre-order). Dipakai Pre-order dan Kantin. */
export function grupDariTransaksi(transactions: Transaction[], tanggal: string, ambilBawaan: string): GrupCetak[] {
  const m = new Map<string, GrupCetak>();
  for (const tx of transactions) {
    if (tx.source !== "preorder" || tx.serviceDate !== tanggal || tx.cancelledAt || tx.deletedAt) continue;
    const c = tx.customer, kelas = c.kelas || "", ambil = tx.waktuAmbil || ambilBawaan;
    const kunci = [c.nama.trim().replace(/\s+/g, " "), kelas.trim(), ambil.trim()].join("|").toLowerCase();
    const g = m.get(kunci) ?? m.set(kunci, { nama: c.nama, tingkat: c.tingkat || "", kelas, ambil, allPacked: true, items: [], jumlahPesanan: 0, kode: [], pesanan: [] }).get(kunci)!;
    g.allPacked = g.allPacked && !!tx.packed;
    g.items = [...g.items, ...tx.items];
    g.jumlahPesanan += 1;
    g.kode!.push(tx.orderNo || "");
    g.pesanan!.push({ masuk: tx.createdAt || "", items: tx.items, kode: tx.orderNo || "" });
  }
  return [...m.values()];
}
/** "2 Januari 2027, 10:51:23" (WIB) */
const waktuLengkap = (iso: string) => { const d = new Date(iso), z = { timeZone: "Asia/Jakarta" } as const; return `${d.toLocaleDateString("id-ID", { ...z, day: "numeric", month: "long", year: "numeric" })}, ${d.toLocaleTimeString("id-ID", { ...z, hour: "2-digit", minute: "2-digit", second: "2-digit" }).replace(/\./g, ":")}`; };
const jamWib = (iso: string) => new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).replace(".", ":");

const URUT_GRUP = ["KB", "TK", "SD 1–2", "SD 3–6", "SMP", "SMA", "Guru/Karyawan", "Lainnya"];
function grupKelas(g: GrupCetak): string {
  const tg = (g.tingkat || "").trim();
  const k = (g.kelas || "").trim().toUpperCase();
  if (tg === "Guru/Karyawan") return "Guru/Karyawan";
  if (tg.startsWith("KB") || k.startsWith("KB")) return "KB";
  if (tg.startsWith("TK") || k.startsWith("TK")) return "TK";
  const n = parseInt(k, 10);
  if (tg === "SMP") return "SMP";
  if (tg === "SMA") return "SMA";
  if (tg === "SD") return n >= 1 && n <= 2 ? "SD 1–2" : "SD 3–6";
  if (n >= 1 && n <= 2) return "SD 1–2";
  if (n >= 3 && n <= 6) return "SD 3–6";
  if (n >= 7 && n <= 9) return "SMP";
  if (n >= 10 && n <= 12) return "SMA";
  return "Lainnya";
}
const waktuSingkat = (a: string) => (a || "").replace(/^istirahat\s*/i, "Ist. ").replace(/^pulang.*/i, "Pulang");
const labelItem = (it: Transaction["items"][number]) => `${toTitleCase(it.name)}${it.variant ? ` (${it.variant})` : ""}`;
const K_UKURAN = "ganen_cetak_ukuran", K_URUT = "ganen_cetak_urut";
const baca = (k: string, d: string) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
const simpan = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* abaikan */ } };

export default function LembarCetakPO({ kirim, dataSejak, tanggal, kunci, grup: grupSemua, onClose }: { /** true = layar "Daftar Pesanan" (hanya kirim WhatsApp). Kosong = layar "Cetak" (hanya cetak). Satu layar satu tugas, pemilik 2 Jan. */ kirim?: boolean; /** Sedang offline: jam terakhir data diperbarui. Kosong = data sekarang. */ dataSejak?: string | null; tanggal: string; /** Tanggal ISO: kunci penanda "cetak terakhir" per hari. */ kunci: string; grup: GrupCetak[]; onClose: () => void }) {
  /* SUSULAN (pemilik 11 Nov: pesanan masih masuk setelah jam 7, pagi sudah repot): setelah cetak pertama, HP mengingat jamnya;
     cetak berikutnya bisa "Baru saja" = hanya pesanan yang masuk SETELAH cetak terakhir, jadi kertas kedua pendek. */
  const K_TERAKHIR = "ganen_cetak_terakhir_" + kunci;
  const [terakhir, setTerakhir] = useState<string>(() => baca(K_TERAKHIR, ""));
  const grupBaru: GrupCetak[] = terakhir
    ? grupSemua.map((g) => { const p = (g.pesanan ?? []).filter((x) => x.masuk > terakhir); return { ...g, items: p.flatMap((x) => x.items), jumlahPesanan: p.length, kode: p.map((x) => x.kode || ""), allPacked: false }; }).filter((g) => g.items.length > 0)
    : [];
  /* Saklar "Isi" (Baru | Semua) DICABUT 11 Nov (pemilik: "isi gausah"): selalu mencetak SEMUA. Logika susulan dibiarkan, nonaktif. */
  const [hanyaBaru, setHanyaBaru] = useState(false);
  const susulan = hanyaBaru && !!terakhir;
  const grup = susulan ? grupBaru : grupSemua;
  const jamTerakhir = terakhir ? new Date(terakhir).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).replace(".", ":") : "";
  const cetak = () => {
    window.print();
    const kini = new Date().toISOString();
    simpan(K_TERAKHIR, kini); setTerakhir(kini); setHanyaBaru(false);
  };
  const [ukuran, setUkuran] = useState<"struk" | "a4">(() => (baca(K_UKURAN, "struk") === "a4" ? "a4" : "struk"));
  const [urut, setUrut] = useState<"nama" | "kelas">(() => (baca(K_URUT, "nama") === "kelas" ? "kelas" : "nama"));
  const struk = ukuran === "struk";

  /* Rekap: total tiap menu (+ukuran) */
  const rekap = new Map<string, number>();
  for (const g of grup) for (const it of g.items) { const k = labelItem(it); rekap.set(k, (rekap.get(k) ?? 0) + it.qty); }
  const rekapList = [...rekap.entries()].sort((a, b) => a[0].localeCompare(b[0], "id"));
  const totalPorsi = rekapList.reduce((n, [, q]) => n + q, 0);

  const menurutNama = (a: GrupCetak, b: GrupCetak) => a.nama.trim().localeCompare(b.nama.trim(), "id", { sensitivity: "base" }) || a.kelas.localeCompare(b.kelas, "id", { numeric: true });
  let bagian: (readonly [string, GrupCetak[]])[];
  if (urut === "nama") {
    /* Satu urutan A–Z; huruf awal jadi pembatas supaya cepat dicari */
    const m = new Map<string, GrupCetak[]>();
    for (const g of [...grup].sort(menurutNama)) { const h = (g.nama.trim()[0] || "#").toUpperCase(); const k = /[A-Z]/.test(h) ? h : "#"; (m.get(k) ?? m.set(k, []).get(k)!).push(g); }
    bagian = [...m.entries()];
  } else {
    const m = new Map<string, GrupCetak[]>();
    for (const g of grup) { const k = grupKelas(g); (m.get(k) ?? m.set(k, []).get(k)!).push(g); }
    bagian = URUT_GRUP.filter((k) => m.has(k)).map((k) => [k, m.get(k)!.sort((a, b) => a.kelas.localeCompare(b.kelas, "id", { numeric: true }) || menurutNama(a, b))] as const);
  }

  /* CADANGAN TANPA PRINTER (pemilik 22 Des: Mama takut data hilang / koneksi putus): daftar yang sama dikirim sebagai TEKS ke WhatsApp
     (pilih chat sendiri). Teks tetap ada di HP, terbaca tanpa aplikasi ini dan tanpa sinyal. Memakai menu Bagikan HP; bila tidak ada, disalin. */
  const [info, setInfo] = useState("");
  const K_WA = "ganen_wa_terakhir_" + kunci;
  const [waTerakhir, setWaTerakhir] = useState<string>(() => baca(K_WA, ""));
  const jamWA = waTerakhir ? new Date(waTerakhir).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).replace(".", ":") : "";
  /** Jam data di layar ini terakhir berubah (atau dibuka); saat offline = jam salinan yang tersimpan di HP. */
  const sidik = `${kunci}|${grupSemua.map((g) => g.jumlahPesanan + (g.allPacked ? "k" : "") + g.nama).join()}`;
  const dibaca = useMemo(() => new Date().toISOString(), [sidik]);
  /** Teks: nama tebal, tiap makanan satu baris, jam data di atas supaya tahu seberapa baru. `baruSaja` = hanya pesanan yang masuk sesudah kiriman terakhir. */
  const rakitTeksWA = (baruSaja = false) => {
    const gs = baruSaja ? grupSemua.map((g) => ({ ...g, items: (g.pesanan ?? []).filter((x) => x.masuk > waTerakhir).flatMap((x) => x.items) })).filter((g) => g.items.length > 0) : grupSemua;
    const rk = new Map<string, number>();
    for (const g of gs) for (const it of g.items) { const k = labelItem(it); rk.set(k, (rk.get(k) ?? 0) + it.qty); }
    const porsi = [...rk.values()].reduce((n, q) => n + q, 0);
    const baris: string[] = [baruSaja ? `*Tambahan PO ${tanggal.replace(/ \d{4}$/, "")}*` : `*PO ${tanggal}*`, `${gs.length} orang · ${porsi} porsi`, "", "*Rekap masak*", ...[...rk.entries()].sort((x, y) => x[0].localeCompare(y[0], "id")).map(([n, q]) => `${q}× ${n}`)];
    for (const g of [...gs].sort(menurutNama)) {
      const m = new Map<string, { q: number; cat: string[] }>();
      for (const it of g.items) { const k = labelItem(it), x = m.get(k) ?? m.set(k, { q: 0, cat: [] }).get(k)!; x.q += it.qty; if (it.note) x.cat.push(it.note); }
      baris.push("", `*${g.nama.trim()}* · ${g.kelas || g.tingkat || "-"} · ${waktuSingkat(g.ambil)}`, ...[...m.entries()].map(([k, x]) => `${x.q}× ${k}${x.cat.length ? ` (${x.cat.join("; ")})` : ""}`));
    }
    /* garis putus (pemilik 2 Jan); tanda pisah panjang, karena "- " di awal baris dijadikan daftar oleh WhatsApp */
    baris.push("", "– – – – – – – – – – – –", "_Terakhir diperbarui_", `_${waktuLengkap(dataSejak || dibaca)}_`);
    return baris.join("\n");
  };
  const baru = waTerakhir ? grupSemua.flatMap((x) => x.pesanan ?? []).filter((p) => p.masuk > waTerakhir).length : 0;
  const [hanyaYangBaru, setHanyaYangBaru] = useState(false);
  const baruSaja = hanyaYangBaru && baru > 0;
  const kirimWA = async () => {
    const teks = rakitTeksWA(baruSaja);
    const tandai = () => { const kini = new Date().toISOString(); simpan(K_WA, kini); setWaTerakhir(kini); setHanyaYangBaru(false); };
    try { if (typeof navigator.share === "function") { await navigator.share({ text: teks }); tandai(); return; } } catch (e) { if ((e as Error)?.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(teks); tandai(); setInfo("Daftar disalin. Tempel di WhatsApp."); } catch { setInfo("Tidak bisa menyalin. Coba lagi."); }
    setTimeout(() => setInfo(""), 3500);
  };

  /* ukuran huruf: struk 58 mm sempit (±48 mm area cetak), A4 lega */
  const f = struk ? { tanggal: 16, judul: 13, nama: 15, isi: 13, kecil: 11.5, kotak: 16 } : { tanggal: 21, judul: 14.5, nama: 15.5, isi: 13.5, kecil: 12, kotak: 17 };
  const garis = "1px solid #000";
  /* A4 di layar HP = kertas utuh yang DIKECILKAN (bukan dijepit), jadi yang terlihat sama dengan yang tercetak */
  const [lebar, setLebar] = useState(() => window.innerWidth);
  useEffect(() => { const u = () => setLebar(window.innerWidth); window.addEventListener("resize", u); return () => window.removeEventListener("resize", u); }, []);
  const skala = struk ? 1 : Math.min(1, (lebar - 40) / 794);

  /* Pesanan yang masuk sesudah kiriman terakhir: BALON PUTIH dari lawan bicara bertanya, dua jawaban untuk diketuk (pemilik 2 Jan). Balon hijau ikut berganti isi; tetap SATU balon hijau, satu tombol kirim. */
  /* DAFTAR PESANAN = layar ALA WHATSAPP (pemilik 2 Jan: "daftar buat ala WA"): latar obrolan, balon hijau berisi persis pesannya, tombol kirim.
     Centang dua = semua pesanan di balon sudah pernah dikirim. */
  if (kirim) {
    const jamKini = jamWib(new Date().toISOString());
    return createPortal(
      <div data-sorot="daftar" style={{ position: "fixed", inset: 0, zIndex: 90 /* di bawah petunjuk sorot (120) */, background: WA.latar, display: "flex", flexDirection: "column", color: t.text }}>
        <div style={{ flex: "none", background: t.surface }}>
          <div style={{ maxWidth: 560, margin: "0 auto", padding: "8px 16px 8px 8px", display: "flex", alignItems: "center" }}>
            <button onClick={onClose} aria-label="Tutup" style={{ width: 44, height: 48, border: "none", background: "transparent", color: t.text, cursor: "pointer", display: "grid", placeItems: "center", flex: "none" }}><ArrowLeft size={22} /></button>
            <FotoProfil nama={namaUntukHeader()} ukuran={42} />
            <div style={{ marginLeft: 12, minWidth: 0, lineHeight: 1.3 }}>
              <div style={{ fontSize: 17, fontWeight: 700 }}>Daftar Pesanan</div>
              <div data-sorot="terakhir-kirim" style={{ fontSize: 13.5, color: t.text2 }}>{waTerakhir ? `terakhir dikirim ${jamWA}` : "belum dikirim"}</div>
            </div>
          </div>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
          <div style={{ maxWidth: 560, margin: "0 auto", padding: "14px 18px 10px", display: "flex", flexDirection: "column", gap: 10 }}>
            {baru > 0 && (
              <div data-sorot="tanya-baru" style={{ alignSelf: "flex-start", position: "relative", width: "82%", borderRadius: "0 14px 14px 14px", background: t.surface, boxShadow: "0 1px 1px rgba(60,48,20,.12)" }}>
                <Ekor kiri warna={t.surface} />
                <div style={{ padding: "11px 14px 12px", fontSize: 15.5, lineHeight: 1.45 }}>Ada <b style={{ fontWeight: 700 }}>{baru} pesanan baru</b> sejak {jamWA}. Mau kirim yang mana?</div>
                {([[true, "Yang baru saja"], [false, "Semua pesanan"]] as const).map(([v, teks]) => (
                  <button key={teks} onClick={() => setHanyaYangBaru(v)} aria-pressed={baruSaja === v} className="flex items-center justify-center"
                    style={{ width: "100%", height: 48, gap: 7, border: "none", borderTop: `1px solid ${t.divider}`, background: "transparent", color: WA.jawab, fontSize: 15.5, fontWeight: baruSaja === v ? 700 : 500, cursor: "pointer", fontFamily: "inherit" }}>
                    {baruSaja === v && <Check size={18} />}{teks}
                  </button>
                ))}
              </div>
            )}
            <Balon teks={rakitTeksWA(baruSaja)} jam={waTerakhir && !baru ? jamWA : jamKini} terkirim={!!waTerakhir && !baru} />
          </div>
        </div>
        <div style={{ flex: "none", padding: "8px 14px calc(16px + env(safe-area-inset-bottom))" }}>
          <div style={{ maxWidth: 560, margin: "0 auto" }}>
            {info && <div role="status" style={{ marginBottom: 8, textAlign: "center", fontSize: 14.5, fontWeight: 600, color: t.successText }}>{info}</div>}
            <button data-sorot="kirim-wa" onClick={kirimWA} disabled={grupSemua.length === 0} className="flex items-center" style={{ width: "100%", minHeight: 54, gap: 10, padding: 0, border: "none", background: "transparent", color: t.text, fontFamily: "inherit", cursor: "pointer" }}>
              <span style={{ flex: 1, height: 54, borderRadius: 27, background: t.surface, display: "flex", alignItems: "center", padding: "0 20px", fontSize: 16, fontWeight: 600 }}>Kirim ke WhatsApp</span>
              <span aria-hidden style={{ flex: "none", width: 54, height: 54, borderRadius: 27, background: WA.hijau, color: "#fff", display: "grid", placeItems: "center" }}><Send size={22} style={{ transform: "translate(-1px,1px)" }} /></span>
            </button>
          </div>
        </div>
      </div>, document.body);
  }

  /* Struk: JANGAN menulis "size: 58mm auto" di @page (CSS tidak sah, diabaikan browser). Ukuran kertas diserahkan ke printer;
     isi dikunci 48 mm di tengah = lebar cetak kepala printer 58 mm, jadi tepi tidak terpotong dan PDF/A4 tidak melebar. */
  const isi = (
    <div id="lembar-cetak-akar" style={{ position: "fixed", inset: 0, zIndex: 90 /* di bawah petunjuk sorot (120) */, background: t.bg, overflowY: "auto", fontFamily: "inherit", color: "#000" }}>
      <style>{`
        @page { ${struk ? "margin: 0;" : "size: A4; margin: 10mm;"} }
        @media print {
          html, body { background: #fff !important; }
          body > *:not(#lembar-cetak-akar) { display: none !important; }
          #lembar-cetak-akar { position: static !important; inset: auto !important; overflow: visible !important; background: #fff !important; }
          .tanpa-cetak { display: none !important; }
          .kertas { zoom: 1 !important; -webkit-mask: none !important; mask: none !important; min-height: 0 !important; box-shadow: none !important; margin: ${struk ? "0 auto" : "0"} !important; padding: ${struk ? "2mm 0 8mm" : "0"} !important; max-width: ${struk ? "48mm" : "none"} !important; box-sizing: border-box !important; width: 100% !important; }
          .jangan-pecah { break-inside: avoid; }
          .judul-grup { break-after: avoid; }
          .kotak-centang { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        }
      `}</style>

      {/* Tampilan 2 Jan 2027 (pemilik: "cetak design blm bagus"): kepala polos, dua saklar sebaris, kertas, lalu dua tombol sama lebar di bawah. Tanpa garis kotak, tanpa ikon di tombol */}
      <div className="tanpa-cetak" style={{ position: "sticky", top: 0, zIndex: 2, background: t.bg, padding: "10px 20px 12px" }}>
        <div style={{ maxWidth: 560, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", minHeight: 48 }}>
            <button onClick={onClose} aria-label="Tutup" style={{ width: 44, height: 44, marginLeft: -12, border: "none", background: "transparent", color: t.text, cursor: "pointer", display: "grid", placeItems: "center", flex: "none" }}><ArrowLeft size={22} /></button>
            <div style={{ fontSize: 21, fontWeight: 800, letterSpacing: "-.025em", color: t.text }}>Cetak</div>
          </div>
          {/* Tulisan kecil berpanah (pemilik 2 Jan, final). Ditolak: saklar dua sisi ("weird"), roda naik turun ("agak aneh, kaya tadi aja") */}
          <div style={{ display: "flex", gap: 22, margin: "-2px 0 2px" }}>
            <Pilih label="Kertas" nilai={ukuran} pilihan={[["struk", "Struk kecil"], ["a4", "Kertas A4"]]} onPilih={(v) => { setUkuran(v as "struk" | "a4"); simpan(K_UKURAN, v); }} />
            <Pilih label="Urutan" nilai={urut} pilihan={[["nama", "Urut nama"], ["kelas", "Urut kelas"]]} onPilih={(v) => { setUrut(v as "nama" | "kelas"); simpan(K_URUT, v); }} />
          </div>
        </div>
      </div>

      {/* Mulut printer: kertas struk keluar dari sini (sama dengan rel kertas Catatan di Kantin) */}
      {struk && <div className="tanpa-cetak" aria-hidden style={{ width: 296, height: 8, margin: "6px auto 0", borderRadius: 4, background: "#D8CDB6" }} />}
      <div className="kertas" style={{ boxSizing: "border-box", background: "#fff", width: struk ? 264 : 794, minHeight: struk ? undefined : 1123, zoom: skala, margin: struk ? "-3px auto 120px" : `${8 / skala}px auto ${120 / skala}px`, padding: struk ? "24px 18px 34px" : "34px 34px 40px", color: "#000", ...(struk ? GERIGI : { boxShadow: "0 6px 24px rgba(80,60,20,.10)" }) }}>
        {/* Kop: tanggal besar sekali saja. Semua tulisan HITAM dan tanpa abu-abu: printer struk mencetak abu-abu jadi titik-titik pudar */}
        <div style={{ lineHeight: 1.2 }}>
          {/* Tanggal SATU baris (pemilik 2 Jan: "sebaris aja, gausah besar kecil"); di struk tanpa tahun supaya tanggal terpanjang tetap muat */}
          <div style={{ fontSize: f.tanggal, fontWeight: 800, letterSpacing: "-.02em", whiteSpace: "nowrap" }}>{susulan ? `Susulan sejak ${jamTerakhir}` : struk ? tanggal.replace(/ \d{4}$/, "") : tanggal}</div>
          <div style={{ marginTop: 4, fontSize: f.isi }}>{grup.length} orang · {totalPorsi} porsi</div>
        </div>

        <div className="judul-grup" style={{ margin: "18px 0 8px" }}><Label f={f.judul}>{susulan ? "Tambahan masak" : "Rekap masak"}</Label></div>
        {rekapList.length === 0 && <div style={{ fontSize: f.isi }}>{susulan ? `Tidak ada pesanan baru sejak ${jamTerakhir}.` : "Belum ada pesanan."}</div>}
        <div style={{ columnCount: struk ? 1 : 2, columnGap: 32 }}>
          {rekapList.map(([nama, qty]) => (
            <div key={nama} className="jangan-pecah" style={{ display: "flex", gap: 6, padding: "2.5px 0", fontSize: f.nama, lineHeight: 1.35 }}>
              <b style={{ flex: "none", width: 24, fontWeight: 800 }}>{qty}</b><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{nama}</span>
            </div>
          ))}
        </div>

        {/* Pesanan: A4 dua kolom supaya hemat kertas */}
        <div style={{ columnCount: struk ? 1 : 2, columnGap: 32, marginTop: 20 }}>
          {bagian.map(([judul, arr]) => (
            <div key={judul} style={{ paddingBottom: 8 }}>
              <div className="judul-grup" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 2 }}><Label f={f.judul}>{judul}</Label>{urut === "kelas" && <span style={{ fontSize: f.kecil }}>{arr.length} orang</span>}</div>
              {arr.map((g, i) => {
                const m = new Map<string, number>();
                for (const it of g.items) { const k = labelItem(it); m.set(k, (m.get(k) ?? 0) + it.qty); }
                const catatan = new Map<string, string[]>();
                for (const it of g.items) if (it.note) { const k = labelItem(it); catatan.set(k, [...(catatan.get(k) ?? []), it.note]); }
                const kode = (g.kode ?? []).filter(Boolean).join(" ");
                return (
                  <div key={i} className="jangan-pecah" style={{ display: "flex", gap: 10, padding: "9px 0", borderTop: i ? "1px dashed #000" : undefined }}>
                    <span aria-hidden="true" className="kotak-centang" style={{ flex: "none", boxSizing: "border-box", width: f.kotak, height: f.kotak, borderRadius: 3, border: "1.5px solid #000", marginTop: 2, display: "grid", placeItems: "center", fontSize: f.kecil, fontWeight: 800, lineHeight: 1 }}>{g.allPacked ? "✓" : ""}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, fontSize: f.nama, fontWeight: 800, lineHeight: 1.25 }}>
                        <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{g.nama}</span><span style={{ flex: "none" }}>{g.kelas || (g.tingkat === "Guru/Karyawan" ? "Guru" : g.tingkat) || "-"}</span>
                      </div>
                      <div style={{ fontSize: f.kecil, lineHeight: 1.5, overflowWrap: "anywhere" }}>{waktuSingkat(g.ambil)}{kode && ` · ${kode}`}</div>
                      <div style={{ marginTop: 2, fontSize: f.isi, lineHeight: 1.45 }}>{[...m.entries()].map(([k, q]) => <div key={k} style={{ overflowWrap: "anywhere" }}><b style={{ fontWeight: 800 }}>{q}×</b> {k}{catatan.has(k) && <b style={{ display: "block", fontWeight: 800 }}>({catatan.get(k)!.join("; ")})</b>}</div>)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 10, paddingTop: 10, borderTop: garis, fontSize: f.kecil }}>Terakhir diperbarui<br />{waktuLengkap(dataSejak || dibaca)}</div>
      </div>

      <div className="tanpa-cetak" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 2, background: t.bg, padding: "12px 20px calc(18px + env(safe-area-inset-bottom))" }}>
        <div style={{ maxWidth: 560, margin: "0 auto" }}>
          <button onClick={cetak} disabled={grup.length === 0} style={{ ...tombol, width: "100%", background: t.primary, color: t.onPrimary }}>Cetak</button>
        </div>
      </div>
    </div>
  );
  return createPortal(isi, document.body);
}

const tombol: React.CSSProperties = { height: 54, borderRadius: 16, border: "none", fontWeight: 700, fontSize: 16.5, cursor: "pointer", fontFamily: "inherit" };

/** Warna obrolan WhatsApp (hanya untuk layar Daftar Pesanan). */
/* Warna persis WhatsApp (pemilik 2 Jan: "ijo ikut WA") */
const WA = { latar: "#EFEAE2", balon: "#D9FDD3", hijau: "#1DAA61", centang: "#53BDEB", jawab: "#1B8755" };
/** Tepi bawah bergerigi seperti struk yang disobek. */
const gigi = "conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/12px 100%";
const GERIGI: React.CSSProperties = { WebkitMask: gigi, mask: gigi };

/** Label hitam tulisan putih: paling mudah ditemukan mata di kertas struk. */
function Label({ f, children }: { f: number; children: React.ReactNode }) {
  return <span className="kotak-centang" style={{ display: "inline-block", padding: "2px 9px 3px", borderRadius: 5, background: "#000", color: "#fff", fontSize: f, fontWeight: 800, lineHeight: 1.35 }}>{children}</span>;
}

/** Balon pesan WhatsApp: *tebal* dan _miring_ dibaca seperti di WhatsApp. */
/** Ekor balon seperti WhatsApp (pemilik 2 Jan): pesan keluar di kanan atas, pesan masuk di kiri atas. */
const Ekor = ({ kiri, warna }: { kiri?: boolean; warna: string }) => (
  <svg data-ekor aria-hidden width="10" height="14" viewBox="0 0 10 14" style={{ position: "absolute", top: 0, [kiri ? "left" : "right"]: -9, transform: kiri ? "scaleX(-1)" : undefined }}><path d="M0 0H8C9.6 0 10.2 1.5 9.2 2.7L1 12.6V14H0Z" fill={warna} /></svg>
);

function Balon({ teks, jam, terkirim }: { teks: string; jam: string; terkirim?: boolean }) {
  return (
    <div style={{ alignSelf: "flex-end", position: "relative", width: "88%", boxSizing: "border-box", padding: "11px 14px 8px", borderRadius: "14px 0 14px 14px", background: WA.balon, boxShadow: "0 1px 1px rgba(60,48,20,.12)", fontSize: 15.5, lineHeight: 1.45, overflowWrap: "anywhere" }}>
      <Ekor warna={WA.balon} />
      {teks.split("\n").map((b, n) => b ? <div key={n} style={b.startsWith("_") ? { fontStyle: "italic", fontSize: 14 } : undefined}>{b.replace(/^_|_$/g, "").split("*").map((x, k) => (k % 2 ? <b key={k} style={{ fontWeight: 700 }}>{x}</b> : x))}</div> : <div key={n} style={{ height: 11 }} />)}
      <div className="flex items-center justify-end" style={{ gap: 4, marginTop: 3, fontSize: 12, color: t.text2 }}>{jam}{terkirim && <CheckCheck size={16} color={WA.centang} aria-label="Sudah dikirim" />}</div>
    </div>
  );
}

/** Pilihan kecil berupa tulisan dan panah; ketuk = daftar pilihan bawaan HP. */
function Pilih({ label, nilai, pilihan, onPilih }: { label: string; nilai: string; pilihan: [string, string][]; onPilih: (v: string) => void }) {
  return (
    <label data-pilih={label} style={{ position: "relative", display: "flex", alignItems: "center", gap: 5, minHeight: 44, fontSize: 15.5, fontWeight: 600, color: t.text, cursor: "pointer" }}>
      {pilihan.find(([v]) => v === nilai)?.[1]}<ChevronDown size={17} aria-hidden />
      <select aria-label={label} value={nilai} onChange={(e) => onPilih(e.target.value)} style={{ position: "absolute", inset: 0, width: "100%", opacity: 0, fontSize: 16, cursor: "pointer" }}>
        {pilihan.map(([v, teks]) => <option key={v} value={v}>{teks}</option>)}
      </select>
    </label>
  );
}
