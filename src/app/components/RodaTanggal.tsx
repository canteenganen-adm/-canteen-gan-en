import { useEffect, useLayoutEffect, useRef } from "react";
import { SUDUT, t } from "../../lib/theme";
import { BULAN } from "./KantinAtas";

/* Roda putar seperti timer iPhone (pemilik 29 Des: "geret kayak timer"). Tiga roda: tanggal, bulan, tahun.
   Tanggal di "Sebulan" = satu bulan penuh; bulan di "Setahun" = satu tahun penuh. Jadi hari, bulan, dan tahun cukup satu alat.
   Tanggal dan bulan berputar TERUS (pemilik 30 Des: sesudah 31 kembali ke awal); tahun berhenti di ujung. */
const T = 36;
export interface Pilihan { d: number | null; m: number | null; y: number }

/** `putar` = tanpa ujung: isinya ditulis berulang, dan tiap kali berhenti roda digeser diam-diam ke salinan tengah (tampilannya persis sama). */
function Roda({ nama, isi, ke, onKe, mati, putar }: { nama: string; isi: string[]; ke: number; onKe: (i: number) => void; mati?: boolean; putar?: boolean }) {
  const n = isi.length, salinan = putar ? 2 * Math.ceil(110 / n) + 1 : 1, tengah = ((salinan - 1) / 2) * n;
  const kotak = useRef<HTMLDivElement>(null), tunggu = useRef(0), jari = useRef(false), sampai = useRef(onKe);
  sampai.current = onKe;
  const letak = (e: HTMLElement) => Math.max(0, Math.min(n * salinan - 1, Math.round(e.scrollTop / T)));
  /* Samakan letak roda dengan nilainya (saat dibuka, atau jumlah tanggalnya berubah) tanpa mengganggu jari yang sedang memutar */
  useLayoutEffect(() => { const e = kotak.current; if (e && !jari.current && letak(e) !== tengah + ke) e.scrollTop = (tengah + ke) * T; }, [ke, n]);
  useEffect(() => () => clearTimeout(tunggu.current), []);
  const gulir = () => {
    clearTimeout(tunggu.current);
    tunggu.current = window.setTimeout(() => {
      const e = kotak.current; if (!e || jari.current) return;
      const i = letak(e) % n;
      if (letak(e) !== tengah + i) e.scrollTop = (tengah + i) * T;
      if (i !== ke) sampai.current(i);
    }, 110);
  };
  const lepas = () => { jari.current = false; gulir(); };
  return (
    <div ref={kotak} onScroll={gulir} onTouchStart={() => { jari.current = true; }} onTouchEnd={lepas} onTouchCancel={lepas} role="listbox" aria-label={nama} tabIndex={0} className="hscroll"
      style={{ flex: 1, minWidth: 0, height: T * 3, overflowY: "auto", scrollSnapType: "y mandatory", overscrollBehavior: "contain", scrollbarWidth: "none", outline: "none", opacity: mati ? 0.3 : 1, WebkitMaskImage: "linear-gradient(transparent,#000 36%,#000 64%,transparent)", maskImage: "linear-gradient(transparent,#000 36%,#000 64%,transparent)" }}>
      <div style={{ height: T }} />
      {Array.from({ length: n * salinan }, (_, k) => {
        const i = k % n, asli = k >= tengah && k < tengah + n;
        return (
          <div key={k} {...(asli ? { role: "option", "aria-selected": i === ke } : { "aria-hidden": true })} onClick={() => kotak.current?.scrollTo({ top: k * T, behavior: "smooth" })}
            style={{ height: T, lineHeight: `${T}px`, scrollSnapAlign: "center", textAlign: "center", whiteSpace: "nowrap", fontSize: 16.5, fontWeight: i === ke ? 600 : 500, color: i === ke ? t.text : t.text2, cursor: "pointer" }}>{isi[i]}</div>
        );
      })}
      <div style={{ height: T }} />
    </div>
  );
}

export default function RodaTanggal({ nilai, awal, akhir, onGanti }: { nilai: Pilihan; awal: number; akhir: number; onGanti: (p: Pilihan) => void }) {
  const { d, m, y } = nilai, hari = new Date(Date.UTC(y, (m ?? 0) + 1, 0)).getUTCDate();
  const pas = (p: Pilihan): Pilihan => ({ ...p, d: p.d && Math.min(p.d, new Date(Date.UTC(p.y, (p.m ?? 0) + 1, 0)).getUTCDate()) });
  return (
    <div data-roda className="flex" style={{ position: "relative" }}>
      <div aria-hidden style={{ position: "absolute", left: 0, right: 0, top: T, height: T, borderRadius: SUDUT.tombol, background: t.divider }} />
      <div className="flex" style={{ position: "relative", flex: 1, minWidth: 0 }}>
        <Roda nama="Tanggal" putar mati={m == null} isi={["Sebulan", ...Array.from({ length: hari }, (_, i) => String(i + 1))]} ke={d ?? 0} onKe={(i) => onGanti({ ...nilai, d: i || null })} />
        <Roda nama="Bulan" putar isi={["Setahun", ...BULAN]} ke={m == null ? 0 : m + 1} onKe={(i) => onGanti(pas({ ...nilai, m: i ? i - 1 : null }))} />
        <Roda nama="Tahun" isi={Array.from({ length: akhir - awal + 1 }, (_, i) => String(awal + i))} ke={y - awal} onKe={(i) => onGanti(pas({ ...nilai, y: awal + i }))} />
      </div>
    </div>
  );
}
