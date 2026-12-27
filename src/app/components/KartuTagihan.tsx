import type { ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { t } from "../../lib/theme";
import { rupiah } from "../../lib/format";

/** Kartu tagihan gaya chat WA (dipakai Tagih sekaligus DAN tagih satu anak): nama, kelas · tanggal, kapsul − / + dan jumlah, lalu gelembung pesan.
 *  Mengisi sisa tinggi wadah. polos = tanpa kartu (lembar sudah putih). children = baris tambahan (tagihan sebelumnya, peringatan, sudah ditagih). */
export function KartuTagihan({ anak, tgl, total, kapsul, pesan, polos, children }: { anak: { nama: string; kelas: string }[]; tgl: string; total: number; kapsul?: ReactNode; pesan: ReactNode; polos?: boolean; children?: ReactNode }) {
  const depan = anak.map((a) => a.nama.trim().split(" ")[0]);
  const kembar = new Set(depan).size < depan.length; // nama depan sama → tulis lengkap supaya tidak tertukar
  const judul = anak.length === 1 ? anak[0].nama : (kembar ? anak.map((a) => a.nama) : depan).join(" + ");
  const sisi = polos ? 0 : 16;
  return (
    <div style={{ flex: "1 0 auto", display: "flex", flexDirection: "column", background: t.surface, borderRadius: polos ? 0 : 20, overflow: "hidden" }}>
      <div style={{ flex: "none", padding: `${polos ? 0 : 14}px ${sisi}px 12px` }}>
        <div style={{ fontSize: 19, fontWeight: 700, lineHeight: 1.35, letterSpacing: "-.01em", color: t.text }}>{judul}</div>
        <div style={{ fontSize: 14.5, fontWeight: 500, lineHeight: 1.35, color: t.text2 }}>{anak.map((a) => a.kelas).join(" + ")}{tgl && ` · ${tgl}`}</div>
        <div className="flex items-center justify-between" style={{ gap: 10, marginTop: 10, minHeight: 32 }}>
          <div className="flex items-center flex-wrap" style={{ flex: 1, minWidth: 0, columnGap: 8, rowGap: 8 }}>{kapsul}</div>
          <span style={{ flex: "none", fontSize: 24, fontWeight: 800, lineHeight: 1.35, letterSpacing: "-.02em", color: t.text }}>{rupiah(total)}</span>
        </div>
      </div>
      {children}
      <div style={{ flex: "1 0 auto", display: "flex", flexDirection: "column", padding: polos ? 0 : "0 12px 12px" }}>{pesan}</div>
    </div>
  );
}

/** Kapsul "+ Alice" / "− Alice" (pemilik 27 Des: lebih suka plus minus daripada saklar atau titik). Tampak 32, daerah ketuk 44. Tanpa nama = bulatan − / + saja. */
export function KapsulAnak({ nama, label, kurang, onClick }: { nama?: string; label: string; kurang?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} className="flex items-center"
      style={{ flex: "none", minWidth: 44, minHeight: 44, justifyContent: nama ? "flex-start" : "center", margin: nama ? "-6px 0" : "-6px", padding: 0, border: "none", background: "transparent", fontFamily: "inherit", cursor: "pointer" }}>
      <span className="flex items-center justify-center" style={{ gap: 5, height: 32, minWidth: 32, boxSizing: "border-box", padding: nama ? "0 12px 0 9px" : 0, borderRadius: 999, background: t.divider, color: t.text, fontSize: 14.5, fontWeight: 600, lineHeight: 1.35, whiteSpace: "nowrap" }}>
        {kurang ? <Minus size={15} strokeWidth={2.4} /> : <Plus size={15} strokeWidth={2.4} />}{nama}
      </span>
    </button>
  );
}
