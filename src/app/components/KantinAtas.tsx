import { useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { rupiah } from "../../lib/format";
import { t } from "../../lib/theme";
import "./kantin.css";

/* SATU kartu uang per bulan di tab Kantin (pemilik 28 Des: "satu kartu laporan aja, nggak mau banyak").
   Diam = satu kartu saja. Diusap = gerak widget iPhone: kartu mengikuti jari, kartu bulan lain membesar dari belakang.
   Tiap bulan punya warna sendiri (krem/beige/abu). Isi: Sudah dibayar dan Belum dibayar; Pre-order/Penjualan ada di Rincian. */


/** Mangkuk mi hangat di pojok kartu uang (pemilik 29 Des: gambar garis "kurang"). Hiasan saja, tidak boleh menutup angka. */
const Mangkuk = () => (
  <svg aria-hidden data-mangkuk viewBox="0 0 150 128" width="132" height="113" fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", right: -12, bottom: -20, pointerEvents: "none" }}>
    <path stroke="#fff" strokeOpacity=".9" strokeWidth="5" d="M50 30c-9-9 8-13 0-24M72 26c-9-9 8-13 0-24" />
    <path stroke="#B9782A" strokeWidth="5" d="M98 58l34-44M108 60l36-40" />
    <path d="M22 66c0-16 14-24 28-20 8-10 30-11 38 0 16-5 34 4 34 20z" fill="#F6C445" />
    <path stroke="#DD9F22" strokeWidth="3.2" d="M34 64c0-9 13-13 20-4M50 62c2-12 20-13 25-1M71 62c3-10 19-12 25 0M92 63c4-8 16-9 20 0" />
    <path d="M30 52c-2-12 8-19 20-17 1 12-8 20-20 17z" fill="#5BAF4E" /><path d="M34 49c4-5 8-8 13-11" stroke="#fff" strokeOpacity=".7" strokeWidth="2" />
    <path d="M52 45c4-10 14-12 23-6-3 10-14 13-23 6z" fill="#7CC46F" />
    <path d="M10 64h126c0 36-24 58-63 58S10 100 10 64z" fill="#FFFDF6" />
    <path d="M12 76h122c-1 5-2 9-4 13H16c-2-4-3-8-4-13z" fill="#FFE66D" />
    <path d="M104 116c17-8 28-25 30-46l2-6h-12c0 24-8 42-20 52z" fill="#E6DCC8" fillOpacity=".6" />
    <path d="M8 64h130" stroke="#E9DDBD" strokeWidth="5" />
  </svg>
);

export const OAT = "#F1EBE0", BEIGE = "#E6DCC8", KREM = "#FBEFC0", ABU = "#E3DFD6";
export const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const WARNA_BULAN = [KREM, BEIGE, ABU];

/** persen = uang masuk dibanding bulan sebelumnya sampai tanggal yang sama; null = tidak ada pembanding, undefined = masih dimuat */
export interface AngkaBulan { sudah: number; belum: number; po: number; persen?: number | null }
/** "Naik 5% dari November"; kosong kalau tidak ada pembanding. Dipakai kartu uang dan Rincian. */
export const arahDari = (p: number | null | undefined, a: Ym) => { const b = BULAN[(a.m + 11) % 12]; return p == null ? "" : p === 0 ? `Sama dengan ${b}` : `${p > 0 ? "Naik" : "Turun"} ${Math.abs(p)}% dari ${b}`; };
export interface Ym { y: number; m: number }
const geserYm = (a: Ym, d: number): Ym => { const v = a.y * 12 + a.m + d; return { y: Math.floor(v / 12), m: v % 12 }; };
const urut = (a: Ym) => a.y * 12 + a.m;
const DIAM = "scale(.86)";

/* Ikonnya sendiri yang berwarna, TANPA kotak/bingkai (pemilik 28 Des). Garpu = Pre-order, keranjang = Penjualan; keduanya emas. */

/** Warna kartu satu bulan (bergilir); dipakai juga oleh kartu hari di Rincian. */
const warnaBulan = (a: Ym, kini: Ym) => WARNA_BULAN[(((urut(kini) - urut(a)) % 3) + 3) % 3];

export default function KantinAtas({ koin, ym, kini, awal, angkaDari, onYm, onPilihBulan, onRincian }: {
  koin: number; ym: Ym; kini: Ym; awal: Ym; angkaDari: (a: Ym) => AngkaBulan | null; onYm: (a: Ym) => void; onPilihBulan: () => void; onRincian: () => void;
}) {
  const adaBaru = urut(ym) < urut(kini), adaLama = urut(ym) > urut(awal);
  const depan = useRef<HTMLDivElement>(null), belakang = useRef<HTMLDivElement>(null);
  const jari = useRef<{ x: number; y: number; dx: number; datar: boolean | null } | null>(null);
  const pindah = useRef(false);
  const [tetangga, setTetangga] = useState(-1); // bulan di belakang: sebelumnya, atau sesudahnya saat diusap ke kiri

  const setX = (x: number, halus: boolean) => {
    const el = depan.current, b = belakang.current; if (!el || !b) return;
    const w = el.offsetWidth || 400, p = Math.min(1, Math.abs(x) / (w * 0.6));
    el.style.transition = b.style.transition = halus ? "transform .26s cubic-bezier(.22,.9,.3,1), opacity .26s" : "none";
    el.style.transform = x ? `translateX(${x}px) rotate(${x / 60}deg)` : "";
    b.style.transform = x ? `scale(${0.86 + 0.14 * p})` : DIAM;
    b.style.opacity = String(x ? Math.min(1, p * 2) : 0);
  };
  type Titik = { clientX: number; clientY: number };
  const mulai = (e: Titik) => { if (!pindah.current) jari.current = { x: e.clientX, y: e.clientY, dx: 0, datar: null }; };
  const gerak = (e: Titik) => {
    const j = jari.current; if (!j) return;
    const dx = e.clientX - j.x, dy = e.clientY - j.y;
    if (j.datar === null && Math.hypot(dx, dy) > 8) j.datar = Math.abs(dx) > Math.abs(dy);
    if (!j.datar) return;
    j.dx = dx;
    const d = dx < 0 ? 1 : -1; if (d !== tetangga) setTetangga(d);
    if (dx > 0 ? adaLama : adaBaru) setX(dx, false);
    else if (depan.current) { depan.current.style.transition = "none"; depan.current.style.transform = `translateX(${dx / 6}px)`; if (belakang.current) belakang.current.style.opacity = "0"; } // ujung: hanya melawan sedikit
  };
  const baruGeser = useRef(false); // geser dengan tetikus (laptop) tidak boleh ikut mengetuk tombol
  const lepas = () => {
    const j = jari.current; jari.current = null; if (!j?.datar) return;
    baruGeser.current = true; setTimeout(() => { baruGeser.current = false; }, 60);
    const d = j.dx > 60 && adaLama ? -1 : j.dx < -60 && adaBaru ? 1 : 0;
    if (!d) { setX(0, true); return; }
    pindah.current = true;
    setX((d < 0 ? 1 : -1) * (depan.current?.offsetWidth ?? 400) * 1.15, true);
    setTimeout(() => { pindah.current = false; onYm(geserYm(ym, d)); }, 260);
  };
  useLayoutEffect(() => { setX(0, false); }, [ym.y, ym.m]);

  /* fungsi biasa, BUKAN komponen: komponen yang dibuat di dalam render akan dipasang ulang dan memutus sentuhan jari */
  const tekan: React.CSSProperties = { border: "none", background: "transparent", fontFamily: "inherit", color: t.text, cursor: "pointer", padding: 0 };
  const kartu = (a: Ym) => {
    const d = angkaDari(a);
    /* Urutan baca pilihan pemilik (29 Des): bulan, angka besar, naik/turun, baru tiga baris kecil. Gambarnya hanya `Mangkuk` (toples, koin, teratai ditolak), tanpa kolom ("kepenuhan"). */
    const bulan = <button onClick={onPilihBulan} aria-label={`Pilih bulan, sekarang ${BULAN[a.m]} ${a.y}`} className="flex items-center"
      style={{ ...tekan, gap: 4, height: 44, margin: "-12px 0", fontSize: 15, fontWeight: 600, whiteSpace: "nowrap" }}>{BULAN[a.m]} {a.y}<ChevronDown size={16} strokeWidth={2.2} color={t.text2} /></button>;
    const angka = (n: number) => rupiah(n).replace(/^Rp\s?/, "");
    const baris = ([["Pre-order", d?.po], ["Penjualan", d && d.sudah - d.po], ["Belum", d?.belum]] as const).map(([nama, n]) => (
      <div key={nama} aria-label={nama === "Belum" ? "Belum dibayar" : nama} style={{ whiteSpace: "nowrap" }}>
        {nama} <b style={{ fontWeight: 700, color: nama === "Belum" && n ? t.error : t.text }}>{n == null ? "…" : angka(n)}</b>
      </div>
    ));
    const kotak: React.CSSProperties = { position: "relative", margin: "0 20px", background: warnaBulan(a, kini), borderRadius: 26, padding: 20, overflow: "hidden" };
    return (
      <div style={kotak}>
        {/* seluruh kartu = tombol Rincian (tombol tersendiri terasa nyempil); nama bulan di atasnya tetap memilih bulan */}
        <button onClick={onRincian} aria-label={`Rincian ${BULAN[a.m]} ${a.y}`} style={{ ...tekan, position: "absolute", inset: 0, width: "100%", borderRadius: 26 }} />
        <div style={{ position: "relative", width: "max-content" }}>{bulan}</div>
        <div style={{ position: "relative", pointerEvents: "none" }}>
          <div key={koin} aria-label="Uang masuk" className={koin ? "kantin-uang kantin-uang-baru" : "kantin-uang"}>{d ? rupiah(d.sudah) : "…"}</div>
          {d?.persen !== null && <div style={{ minHeight: 24, fontSize: 18, fontWeight: 700, lineHeight: "24px", marginTop: 4, whiteSpace: "nowrap" }}>{arahDari(d?.persen, a)}</div>}
          <div style={{ fontSize: 15, fontWeight: 500, lineHeight: "25px", color: t.text2, marginTop: 18 }}>{baris}</div>
          <Mangkuk />
          <ChevronRight size={20} strokeWidth={2} color={t.text2} aria-hidden style={{ position: "absolute", right: 0, top: -28 }} />
        </div>
      </div>
    );
  };

  return (
    <div data-kartu-bulan onTouchStart={(e) => mulai(e.touches[0])} onTouchMove={(e) => gerak(e.touches[0])} onTouchEnd={lepas}
      onMouseDown={(e) => mulai(e)} onMouseMove={(e) => { if (jari.current) { if (e.buttons) gerak(e); else lepas(); } }} onMouseUp={lepas} onMouseLeave={lepas}
      onClickCapture={(e) => { if (baruGeser.current) { e.stopPropagation(); e.preventDefault(); } }} onTouchCancel={() => { jari.current = null; setX(0, true); }}
      style={{ position: "relative", overflow: "hidden", touchAction: "pan-y", userSelect: "none", padding: "4px 0" }}>
      <div ref={belakang} aria-hidden style={{ position: "absolute", left: 0, right: 0, top: 4, opacity: 0, transform: DIAM, pointerEvents: "none" }}>{kartu(geserYm(ym, tetangga))}</div>
      <div ref={depan} data-depan style={{ position: "relative", willChange: "transform" }}>{kartu(ym)}</div>
    </div>
  );
}
