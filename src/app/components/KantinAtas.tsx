import { useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ShoppingCart, Utensils } from "lucide-react";
import { rupiah } from "../../lib/format";
import { t } from "../../lib/theme";
import "./kantin.css";

/* SATU kartu uang per bulan di tab Kantin (pemilik 28 Des: "satu kartu laporan aja, nggak mau banyak").
   Diam = satu kartu saja. Diusap = gerak widget iPhone: kartu mengikuti jari, kartu bulan lain membesar dari belakang.
   Tiap bulan punya warna sendiri (krem/beige/abu). Isi: Sudah dibayar dan Belum dibayar; Pre-order/Penjualan ada di Rincian. */

export const OAT = "#F1EBE0", BEIGE = "#E6DCC8", KREM = "#FBEFC0", ABU = "#E3DFD6";
export const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const WARNA_BULAN = [KREM, BEIGE, ABU];

export interface AngkaBulan { sudah: number; belum: number; po: number }
export interface Ym { y: number; m: number }
const geserYm = (a: Ym, d: number): Ym => { const v = a.y * 12 + a.m + d; return { y: Math.floor(v / 12), m: v % 12 }; };
const urut = (a: Ym) => a.y * 12 + a.m;
const DIAM = "scale(.86)";

const BADAN = "M19 28h62c10 6 15 14 15 25v73c0 15-9 24-24 24H28c-15 0-24-9-24-24V53c0-11 5-19 15-25z"; // garis kaca toples
const singkat = (n: number) => { const rb = Math.round(n / 1000); return rb >= 1000 ? `${(rb / 1000).toFixed(1).replace(".", ",")} jt` : n ? `${rb} rb` : "0"; };
/* Ikonnya sendiri yang berwarna, TANPA kotak/bingkai (pemilik 28 Des). Garpu = Pre-order, keranjang = Penjualan; keduanya emas. */
export const IkonSumber = ({ po }: { po: boolean }) => { const Ic = po ? Utensils : ShoppingCart; return <Ic size={17} strokeWidth={2.3} color="#C28400" role="img" aria-label={po ? "Pre-order" : "Penjualan"} style={{ flex: "none" }} />; };

/** Warna kartu satu bulan (bergilir); dipakai juga oleh kartu hari di Rincian. */
export const warnaBulan = (a: Ym, kini: Ym) => WARNA_BULAN[(((urut(kini) - urut(a)) % 3) + 3) % 3];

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
    /* Toples uang: kaca bening dengan SATU koin (isi cair "jadi lautan air", koin penuh, dan koin jatuh ditolak). Koin bergoyang pelan saat ada yang bayar (`koin` naik). */
    const gambar = (
      <svg className="kantin-wadah" viewBox="1 3 98 150" aria-hidden>
        <path d={BADAN} fill="#FFFCF7" opacity=".6" />
        <g key={koin} className={koin ? "kantin-koin" : undefined}><circle cx="50" cy="118" r="25" fill="#FFD95A" stroke="#D9A02E" strokeWidth="3" /><circle cx="50" cy="118" r="16.5" fill="none" stroke="#E5B544" strokeWidth="2" /></g>
        <path d={BADAN} fill="none" stroke="#B9AE98" strokeWidth="3" /><path d="M17 62v42" stroke="#FFFCF7" strokeWidth="5" strokeLinecap="round" opacity=".75" />
        <rect x="14" y="5" width="72" height="23" rx="7" fill="#D2AE6A" /><path d="M39 14.5h22" stroke="#7D6231" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
    const bulan = <button onClick={onPilihBulan} aria-label={`Pilih bulan, sekarang ${BULAN[a.m]} ${a.y}`} className="flex items-center"
      style={{ ...tekan, gap: 4, height: 44, margin: "-12px 0", fontSize: 15, fontWeight: 600, whiteSpace: "nowrap" }}>{BULAN[a.m]} {a.y}<ChevronDown size={16} strokeWidth={2.2} color={t.text2} /></button>;
    const masuk = <div><div style={{ fontSize: 13, fontWeight: 500, lineHeight: "17px", color: t.text2 }}>Uang masuk</div>
      <div aria-label="Uang masuk" className="kantin-uang">{d ? rupiah(d.sudah) : "…"}</div></div>;
    const pecah = <div className="flex" style={{ gap: 18, fontSize: 14.5, lineHeight: "20px", whiteSpace: "nowrap" }}>{d && ([["PO", d.po], ["Jajan", d.sudah - d.po]] as const).map(([a, n]) => <span key={a} className="flex items-center" style={{ gap: 7 }}><IkonSumber po={a === "PO"} /><b style={{ fontWeight: 700 }}>{singkat(n)}</b></span>)}</div>;
    const bawah = <div className="flex items-center justify-between" style={{ gap: 8 }}>
      <div><div style={{ fontSize: 13, fontWeight: 500, lineHeight: "17px", color: t.text2 }}>Belum dibayar</div>
        <div aria-label="Belum dibayar" style={{ fontSize: 16.5, fontWeight: 700, letterSpacing: "-.02em", lineHeight: "22px", whiteSpace: "nowrap" }}>{d ? rupiah(d.belum) : "…"}</div></div>
      <button onClick={onRincian} style={{ ...tekan, height: 44, margin: "-3px 0", display: "flex", alignItems: "center" }}><span className="flex items-center" style={{ height: 36, padding: "0 16px", borderRadius: 18, background: "rgba(255,252,247,.5)", border: "1px solid rgba(120,95,30,.2)", fontSize: 13.5, fontWeight: 600 }}>Rincian</span></button>
    </div>;
    const kotak: React.CSSProperties = { position: "relative", margin: "0 20px", background: warnaBulan(a, kini), borderRadius: 26, padding: 20 };
    return <div style={kotak}><div className="flex items-center justify-between" style={{ gap: 12 }}><div style={{ display: "grid", gap: 13, minWidth: 0 }}>{bulan}{masuk}{pecah}</div>{gambar}</div><div style={{ borderTop: "1px solid rgba(120,95,30,.16)", marginTop: 16, paddingTop: 14 }}>{bawah}</div></div>;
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
