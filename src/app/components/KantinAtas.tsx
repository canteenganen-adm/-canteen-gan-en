import { useLayoutEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { rupiah } from "../../lib/format";
import { t } from "../../lib/theme";

/* SATU kartu uang per bulan di tab Kantin (pemilik 28 Des: "satu kartu laporan aja, nggak mau banyak").
   Diam = satu kartu saja. Diusap = gerak widget iPhone: kartu mengikuti jari, kartu bulan lain membesar dari belakang.
   Tiap bulan punya warna sendiri (krem/beige/abu). Isi: Sudah dibayar dan Belum dibayar; Pre-order/Penjualan ada di Rincian. */

export const OAT = "#F1EBE0", BEIGE = "#E6DCC8", KREM = "#FBEFC0", ABU = "#E3DFD6";
export const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const WARNA_BULAN = [KREM, BEIGE, ABU];

export interface AngkaBulan { sudah: number; belum: number }
export interface Ym { y: number; m: number }
const geserYm = (a: Ym, d: number): Ym => { const v = a.y * 12 + a.m + d; return { y: Math.floor(v / 12), m: v % 12 }; };
const urut = (a: Ym) => a.y * 12 + a.m;
const DIAM = "scale(.86)";

export default function KantinAtas({ ym, kini, awal, angkaDari, onYm, onPilihBulan, onRincian }: {
  ym: Ym; kini: Ym; awal: Ym; angkaDari: (a: Ym) => AngkaBulan | null; onYm: (a: Ym) => void; onPilihBulan: () => void; onRincian: () => void;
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
    return (
      <div style={{ margin: "0 16px", background: WARNA_BULAN[(((urut(kini) - urut(a)) % 3) + 3) % 3], borderRadius: 24, padding: "18px 18px 19px" }}>
        <div className="flex items-center justify-between">
          <button onClick={onPilihBulan} aria-label={`Pilih bulan, sekarang ${BULAN[a.m]} ${a.y}`} className="flex items-center"
            style={{ ...tekan, gap: 4, minHeight: 44, margin: "-11px 0", fontSize: 15, fontWeight: 600, whiteSpace: "nowrap" }}>
            {BULAN[a.m]} {a.y}<ChevronDown size={16} strokeWidth={2.2} color={t.text2} />
          </button>
          <button onClick={onRincian} style={{ ...tekan, height: 44, margin: "-6px 0", display: "flex", alignItems: "center" }}>
            <span style={{ height: 33, padding: "0 14px", borderRadius: 17, background: t.primary, fontSize: 13.5, fontWeight: 700, display: "grid", placeItems: "center" }}>Rincian</span>
          </button>
        </div>
        <div className="flex justify-between" style={{ alignItems: "flex-end", gap: 10, marginTop: 16 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 500, color: t.text2 }}>Sudah dibayar</div>
            <div aria-label="Sudah dibayar" style={{ fontSize: "min(27px, 6.5vw)", fontWeight: 800, letterSpacing: "-.035em", lineHeight: 1.35, whiteSpace: "nowrap" }}>{d ? rupiah(d.sudah) : "…"}</div>
          </div>
          <div style={{ paddingBottom: 3 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: t.text2 }}>Belum dibayar</div>
            <div aria-label="Belum dibayar" style={{ fontSize: "min(17px, 4.2vw)", fontWeight: 700, letterSpacing: "-.02em", lineHeight: 1.35, whiteSpace: "nowrap", color: d && d.belum > 0 ? t.error : t.text }}>{d ? rupiah(d.belum) : "…"}</div>
          </div>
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
