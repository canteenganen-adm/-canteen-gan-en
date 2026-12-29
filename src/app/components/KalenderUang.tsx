import { useState } from "react";
import { rupiah } from "../../lib/format";
import { SUDUT, t } from "../../lib/theme";

const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
export type HariUang = { tgl: string; po: number; pj: number; total: number };

/** Kalender sebulan (pemilik 29 Des: "kalenderin aja"): angka kecil di bawah tanggal = uang masuk hari itu dalam ribuan;
 *  tanggal yang diketuk ditulis lengkap di bawahnya. Yang terpilih pertama kali = hari paling ramai. */
export default function KalenderUang({ y, m, hari, namaBulan }: { y: number; m: number; hari: HariUang[]; namaBulan: string }) {
  const ramai = hari.reduce<HariUang | null>((a, h) => (!a || h.total > a.total ? h : a), null);
  const [pilih, setPilih] = useState<string | null>(null);
  const uang = new Map(hari.map((h) => [h.tgl, h])), h = (pilih && uang.get(pilih)) || ramai;
  const awal = (new Date(y, m, 1).getDay() + 6) % 7, jumlah = new Date(y, m + 1, 0).getDate();
  const kunci = (d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return (
    <div style={{ background: t.surface, borderRadius: SUDUT.kartu, padding: "12px 8px 0", marginBottom: 12 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", textAlign: "center" }}>
        {HARI.map((n) => <span key={n} aria-label={n} style={{ fontSize: 13, color: t.text2, paddingBottom: 4 }}>{n[0]}</span>)}
        {Array.from({ length: awal }, (_, i) => <span key={`k${i}`} />)}
        {Array.from({ length: jumlah }, (_, i) => {
          const d = i + 1, u = uang.get(kunci(d)), on = !!u && u === h;
          return (
            <button key={d} disabled={!u} onClick={() => setPilih(kunci(d))} aria-pressed={on} aria-label={`${d} ${namaBulan}${u ? `, ${rupiah(u.total)}` : ""}`}
              style={{ height: 46, padding: 0, border: "none", borderRadius: 12, background: on ? t.primary : "transparent", color: u ? t.text : t.textDis, fontFamily: "inherit", lineHeight: 1.2, cursor: u ? "pointer" : "default" }}>
              <span style={{ display: "block", fontSize: 16, fontWeight: on ? 800 : 600 }}>{d}</span>
              {u && <span style={{ display: "block", fontSize: 12, fontWeight: on ? 700 : 500, color: on ? t.text : t.text2 }}>{Math.round(u.total / 1000).toLocaleString("id-ID")}</span>}
            </button>
          );
        })}
      </div>
      {h && (
        <div aria-live="polite" className="flex items-center justify-between" style={{ margin: "8px 10px 0", padding: "11px 0 13px", borderTop: `1px solid ${t.divider}`, gap: 12, lineHeight: 1.35 }}>
          <span style={{ minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 15.5, fontWeight: 600 }}>{HARI[(new Date(`${h.tgl}T00:00:00`).getDay() + 6) % 7]}, {Number(h.tgl.slice(8))} {namaBulan}</span>
            {h === ramai && <span style={{ display: "block", fontSize: 14, fontWeight: 600, color: t.successText }}>Paling ramai</span>}
          </span>
          <b style={{ flex: "none", fontSize: 20, fontWeight: 800, letterSpacing: "-.02em" }}>{rupiah(h.total)}</b>
        </div>
      )}
    </div>
  );
}
