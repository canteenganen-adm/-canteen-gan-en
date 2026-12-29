import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { rupiah } from "../../lib/format";
import { SUDUT, t } from "../../lib/theme";

const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
export type HariUang = { tgl: string; po: number; pj: number; total: number };
export const KARTU: React.CSSProperties = { background: t.surface, borderRadius: SUDUT.kartu, padding: "0 18px" };
/** SATU ukuran untuk semua baris Rincian: tinggi 50, label kiri, isi kanan, tepi kanannya lurus. */
export const BARIS: React.CSSProperties = { width: "100%", minHeight: 50, padding: "6px 0", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, border: "none", background: "transparent", fontFamily: "inherit", fontSize: 16, lineHeight: 1.35, color: t.text, textAlign: "left" };

/** Kalender sebulan (pemilik 29 Des: "kalenderin aja"; TANPA angka uang di tiap tanggal, "penuh banget, pusing"). Kartu atas = kalender, kartu bawah = uang hari yang dipilih + baris lain (`children`).
 *  Yang terpilih pertama kali = hari paling ramai. */
export default function KalenderUang({ y, m, hari, namaBulan, mundur, maju, children }: { y: number; m: number; hari: HariUang[]; namaBulan: string; mundur?: () => void; maju?: () => void; children?: React.ReactNode }) {
  const ramai = hari.reduce<HariUang | null>((a, h) => (!a || h.total > a.total ? h : a), null);
  const [pilih, setPilih] = useState<string | null>(null);
  const uang = new Map(hari.map((h) => [h.tgl, h])), h = (pilih && uang.get(pilih)) || ramai;
  const awal = (new Date(y, m, 1).getDay() + 6) % 7, jumlah = new Date(y, m + 1, 0).getDate();
  const kunci = (d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const panah = (Ic: typeof ChevronLeft, label: string, jalan?: () => void) => (
    <button aria-label={label} disabled={!jalan} onClick={jalan} style={{ width: 44, height: 44, padding: 0, border: "none", borderRadius: 14, background: "transparent", color: t.text, display: "grid", placeItems: "center", cursor: jalan ? "pointer" : "default", opacity: jalan ? 1 : 0.25 }}><Ic size={23} /></button>
  );
  return (
    <>
      <div style={{ ...KARTU, padding: "6px 10px 12px", marginBottom: 12 }}>
        <div className="flex items-center justify-between">{panah(ChevronLeft, "Bulan sebelumnya", mundur)}<span style={{ fontSize: 16, fontWeight: 700 }}>{namaBulan} {y}</span>{panah(ChevronRight, "Bulan berikutnya", maju)}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", justifyItems: "center", rowGap: 2 }}>
          {HARI.map((n) => <span key={n} aria-label={n} style={{ height: 26, display: "grid", placeItems: "center", fontSize: 13.5, color: t.text2 }}>{n[0]}</span>)}
          {Array.from({ length: awal }, (_, i) => <span key={`k${i}`} />)}
          {Array.from({ length: jumlah }, (_, i) => {
            const d = i + 1, u = uang.get(kunci(d)), on = !!u && u === h;
            return (
              <button key={d} disabled={!u} onClick={() => setPilih(kunci(d))} aria-pressed={on} aria-label={`${d} ${namaBulan}${u ? `, ${rupiah(u.total)}` : ""}`}
                style={{ width: 38, height: 38, padding: 0, border: "none", borderRadius: 19, background: on ? t.primary : "transparent", color: u ? t.text : t.textDis, fontFamily: "inherit", fontSize: 16, fontWeight: on ? 700 : 500, cursor: u ? "pointer" : "default" }}>{d}</button>
            );
          })}
        </div>
      </div>
      <div style={KARTU}>
        {h && <div aria-live="polite" style={BARIS}><span style={{ color: t.text2 }}>{h === ramai ? "Paling ramai, " : `${HARI[(new Date(`${h.tgl}T00:00:00`).getDay() + 6) % 7]}, `}{Number(h.tgl.slice(8))} {namaBulan.slice(0, 3)}</span><b style={{ flex: "none", fontWeight: 700 }}>{rupiah(h.total)}</b></div>}
        {children}
      </div>
    </>
  );
}
