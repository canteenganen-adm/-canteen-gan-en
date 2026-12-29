import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { t } from "../../lib/theme";
import { toTitleCase } from "../../lib/format";
import { Lembar } from "./LembarKantin";

type Pesanan = { nama: string; kelas: string; tingkat: string; items: { name: string; variant?: string | null; qty: number }[] };
type Menu = { total: number; siapa: Map<string, { nama: string; kelas: string; qty: number }> };

/** Rekap Masak: jumlah per menu; ketuk menu = pemesannya terbuka DI TEMPAT (tanpa popup kedua).
 * Pesanan dobel satu anak digabung (nama + kelas). */
export default function RekapMasak({ tanggal, orders, onClose }: { tanggal: string; orders: Pesanan[]; onClose: () => void }) {
  const [buka, setBuka] = useState<string | null>(null);
  const menu = new Map<string, Menu>();
  for (const o of orders) for (const it of o.items) {
    const k = it.name + (it.variant ? " " + it.variant : "");
    const m = menu.get(k) ?? { total: 0, siapa: new Map() };
    const id = `${o.nama.trim().toLowerCase()}|${o.kelas.trim().toLowerCase()}`;
    const s = m.siapa.get(id) ?? { nama: o.nama, kelas: o.kelas || o.tingkat, qty: 0 };
    s.qty += it.qty; m.total += it.qty; m.siapa.set(id, s); menu.set(k, m);
  }
  const daftar = [...menu].sort((a, b) => a[0].localeCompare(b[0], "id"));
  const porsi = daftar.reduce((n, [, m]) => n + m.total, 0);
  return (
    <Lembar judul="Rekap Masak" onClose={onClose}>
      <div style={{ padding: "0 20px" }}>
        <div style={{ fontSize: 14, color: t.text2, lineHeight: 1.5, paddingBottom: 10 }}>
          {tanggal}{porsi > 0 && <> · <b style={{ fontWeight: 700, color: t.text }}>{porsi} porsi</b><br />Ketuk menu untuk lihat siapa yang pesan.</>}
        </div>
        {!daftar.length && <div style={{ textAlign: "center", padding: "28px 0", color: t.text2, fontSize: 15 }}>Belum ada pesanan.</div>}
        {daftar.map(([nama, m]) => {
          const on = buka === nama;
          return (
            <div key={nama} style={{ borderTop: `1px solid ${t.divider}` }}>
              <button onClick={() => setBuka(on ? null : nama)} aria-expanded={on} className="flex items-center"
                style={{ width: "100%", minHeight: 56, gap: 12, padding: "8px 0", border: "none", background: "transparent", color: t.text, cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
                <span style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: on ? 700 : 600, lineHeight: 1.3 }}>{toTitleCase(nama)}</span>
                <span style={{ flex: "none", fontSize: 20, fontWeight: 800 }}>{m.total}</span>
                <ChevronDown size={20} strokeWidth={2} style={{ flex: "none", color: t.text2, transform: on ? "rotate(180deg)" : "none", transition: "transform .2s" }} />
              </button>
              {on && (
                <div style={{ background: t.surface, borderRadius: 14, padding: "8px 16px", margin: "0 0 14px" }}>
                  {[...m.siapa.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id")).map((s, i) => (
                    <div key={i} className="flex items-baseline" style={{ gap: 10, padding: "7px 0", fontSize: 15, lineHeight: 1.35 }}>
                      <span style={{ flex: 1, minWidth: 0 }}>{s.nama} <span style={{ color: t.text2, whiteSpace: "nowrap" }}>{s.kelas}</span></span>
                      <span style={{ flex: "none", fontWeight: 700 }}>{s.qty}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Lembar>
  );
}
