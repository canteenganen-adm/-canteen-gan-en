import { useEffect, useRef } from "react";
import { SUDUT, t } from "../../lib/theme";
import { BULAN } from "./KantinAtas";

/* Roda putar seperti timer iPhone (pemilik 29 Des: "geret kayak timer"). Tiga roda: tanggal, bulan, tahun.
   Tanggal di "Sebulan" = satu bulan penuh; bulan di "Setahun" = satu tahun penuh. Jadi hari, bulan, dan tahun cukup satu alat. */
const T = 36;
export interface Pilihan { d: number | null; m: number | null; y: number }

function Roda({ nama, isi, ke, onKe, mati }: { nama: string; isi: string[]; ke: number; onKe: (i: number) => void; mati?: boolean }) {
  const kotak = useRef<HTMLDivElement>(null), tunggu = useRef(0), sampai = useRef(onKe);
  sampai.current = onKe;
  /* Samakan letak roda dengan nilainya (saat dibuka, atau jumlah tanggalnya berubah) tanpa mengganggu jari yang sedang memutar */
  useEffect(() => { const e = kotak.current; if (e && Math.round(e.scrollTop / T) !== ke) e.scrollTop = ke * T; }, [ke, isi.length]);
  useEffect(() => () => clearTimeout(tunggu.current), []);
  const gulir = () => {
    clearTimeout(tunggu.current);
    tunggu.current = window.setTimeout(() => { const e = kotak.current; if (!e) return; const i = Math.max(0, Math.min(isi.length - 1, Math.round(e.scrollTop / T))); if (i !== ke) sampai.current(i); }, 110);
  };
  return (
    <div ref={kotak} onScroll={gulir} role="listbox" aria-label={nama} tabIndex={0} className="hscroll"
      style={{ flex: 1, minWidth: 0, height: T * 3, overflowY: "auto", scrollSnapType: "y mandatory", overscrollBehavior: "contain", scrollbarWidth: "none", outline: "none", opacity: mati ? 0.3 : 1, WebkitMaskImage: "linear-gradient(transparent,#000 36%,#000 64%,transparent)", maskImage: "linear-gradient(transparent,#000 36%,#000 64%,transparent)" }}>
      <div style={{ height: T }} />
      {isi.map((x, i) => (
        <div key={x} role="option" aria-selected={i === ke} onClick={() => kotak.current?.scrollTo({ top: i * T, behavior: "smooth" })}
          style={{ height: T, lineHeight: `${T}px`, scrollSnapAlign: "center", textAlign: "center", whiteSpace: "nowrap", fontSize: 16.5, fontWeight: i === ke ? 600 : 500, color: i === ke ? t.text : t.text2, cursor: "pointer" }}>{x}</div>
      ))}
      <div style={{ height: T }} />
    </div>
  );
}

export default function RodaTanggal({ nilai, awal, akhir, onGanti }: { nilai: Pilihan; awal: number; akhir: number; onGanti: (p: Pilihan) => void }) {
  const { d, m, y } = nilai, hari = new Date(Date.UTC(y, (m ?? 0) + 1, 0)).getUTCDate();
  const pas = (p: Pilihan): Pilihan => ({ ...p, d: p.d && Math.min(p.d, new Date(Date.UTC(p.y, (p.m ?? 0) + 1, 0)).getUTCDate()) });
  return (
    <div className="flex" style={{ position: "relative" }}>
      <div aria-hidden style={{ position: "absolute", left: 0, right: 0, top: T, height: T, borderRadius: SUDUT.tombol, background: t.divider }} />
      <div className="flex" style={{ position: "relative", flex: 1, minWidth: 0 }}>
        <Roda nama="Tanggal" mati={m == null} isi={["Sebulan", ...Array.from({ length: hari }, (_, i) => String(i + 1))]} ke={d ?? 0} onKe={(i) => onGanti({ ...nilai, d: i || null })} />
        <Roda nama="Bulan" isi={["Setahun", ...BULAN]} ke={m == null ? 0 : m + 1} onKe={(i) => onGanti(pas({ ...nilai, m: i ? i - 1 : null }))} />
        <Roda nama="Tahun" isi={Array.from({ length: akhir - awal + 1 }, (_, i) => String(awal + i))} ke={y - awal} onKe={(i) => onGanti(pas({ ...nilai, y: awal + i }))} />
      </div>
    </div>
  );
}
