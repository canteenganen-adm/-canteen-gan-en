import { useState } from "react";
import { Check } from "lucide-react";
import { t } from "../../lib/theme";
import { rupiah } from "../../lib/format";
import type { Transaction } from "../../types";
import { Lembar } from "./LembarKantin";

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"], BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const tgl = (x: Transaction) => (x.serviceDate || x.createdAt).slice(0, 10);
const label = (iso: string) => { const d = new Date(iso + "T00:00:00"); return `${HARI[d.getDay()]}, ${d.getDate()} ${BLN[d.getMonth()]}`; };

/** SATU-SATUNYA tempat mencentang tanggal (pemilik 28 Des): geser Lunas pada anak dengan 2 tanggal atau lebih = lembar ini.
 * Semua tercentang; yang belum dibayar dilepas. Tidak ada yang tercatat sebelum tombol kuning ditekan. */
export default function LunaskanTanggal({ nama, txs, onLunas, onClose }: { nama: string; txs: Transaction[]; onLunas: (txs: Transaction[]) => void; onClose: () => void }) {
  const [lepas, setLepas] = useState<Set<string>>(new Set());
  const urut = [...txs].sort((a, b) => tgl(a).localeCompare(tgl(b)) || a.createdAt.localeCompare(b.createdAt));
  const pilih = urut.filter((x) => !lepas.has(x.id)), total = pilih.reduce((n, x) => n + x.total, 0);
  const ganti = (id: string) => setLepas((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  return (
    <Lembar judul={nama} z={85} onClose={onClose} kaki={
      <button onClick={() => { if (pilih.length) { onLunas(pilih); onClose(); } }} aria-disabled={!pilih.length}
        style={{ width: "100%", height: 54, marginTop: 14, borderRadius: 18, border: "none", background: pilih.length ? t.primary : t.divider, color: pilih.length ? t.onPrimary : t.text2, fontSize: 17, fontWeight: 800, fontFamily: "inherit", cursor: "pointer" }}>
        {pilih.length ? `Lunas ${rupiah(total)}` : "Pilih tanggal"}
      </button>
    }>
      <div style={{ padding: "0 20px" }}>
        <div className="flex items-center justify-between" style={{ minHeight: 44, fontSize: 14.5, color: t.text2 }}>
          <span>{pilih.length} dari {urut.length} tanggal</span>
          <button onClick={() => setLepas(pilih.length ? new Set(urut.map((x) => x.id)) : new Set())}
            style={{ minHeight: 44, padding: 0, border: "none", background: "transparent", color: t.text, fontSize: 14.5, fontWeight: 700, fontFamily: "inherit", cursor: "pointer" }}>{pilih.length ? "Lepas semua" : "Centang semua"}</button>
        </div>
        <div style={{ background: t.surface, borderRadius: 20, padding: "4px 16px" }}>
          {urut.map((x, i) => {
            const on = !lepas.has(x.id);
            return (
              <button key={x.id} data-sorot={i ? undefined : "lunaskan"} role="checkbox" aria-checked={on} onClick={() => ganti(x.id)} className="flex items-center"
                style={{ width: "100%", minHeight: 54, gap: 14, padding: 0, border: "none", background: "transparent", color: on ? t.text : t.text2, fontFamily: "inherit", fontSize: 16, textAlign: "left", cursor: "pointer" }}>
                <span aria-hidden style={{ flex: "none", width: 26, height: 26, boxSizing: "border-box", borderRadius: 13, display: "grid", placeItems: "center", border: `2px solid ${on ? t.success : t.borderStrong}`, background: on ? t.success : "transparent", color: t.surface }}>{on && <Check size={15} strokeWidth={3.5} />}</span>
                <span style={{ flex: 1, fontWeight: 600 }}>{label(tgl(x))}</span>
                <span style={{ fontWeight: on ? 700 : 500 }}>{rupiah(x.total)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </Lembar>
  );
}
