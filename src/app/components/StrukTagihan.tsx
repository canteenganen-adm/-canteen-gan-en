import type { ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { t } from "../../lib/theme";
import { rupiah } from "../../lib/format";

/** Karcis tagihan (dipakai Tagih sekaligus DAN tagih satu anak): SATU kertas: kepala krem = nama + jumlah, jahitan bercoak,
 *  lalu judul pesan, lalu pesan hijau sampai tepi karcis. Mengisi sisa tinggi wadah; hanya isi pesan yang bergulir.
 *  latar = warna layar di belakang karcis (mengisi coakan). */
export function KarcisTagihan({ warna, latar, kepala, children }: { warna: string; latar: string; kepala: ReactNode; children: ReactNode }) {
  const coak = { position: "absolute", top: -8, width: 18, height: 18, borderRadius: "50%", background: latar } as const;
  return (
    <div style={{ flex: "1 0 auto", display: "flex", flexDirection: "column", background: warna, borderRadius: 20, overflow: "hidden" }}>
      <div style={{ background: t.divider, flex: "none", padding: "16px 0 4px" }}>{kepala}</div>
      <div aria-hidden="true" style={{ flex: "none", position: "relative", height: 2 }}>
        <div style={{ position: "absolute", left: 14, right: 14, top: 0, height: 2, backgroundImage: `repeating-linear-gradient(to right, ${t.border} 0, ${t.border} 7px, transparent 7px, transparent 12px)` }} />
        <span style={{ ...coak, left: -9 }} />
        <span style={{ ...coak, right: -9 }} />
      </div>
      <div style={{ flex: "1 0 auto", display: "flex", flexDirection: "column" }}>{children}</div>
    </div>
  );
}

/** Nama = tulisan terbesar, kelas kecil dan tebal di sampingnya (pemilik 27 Des); jumlah kecil hanya bila tagihannya lebih dari satu anak. */
export function BarisAnak({ nama, kelas, total, kanan, redup }: { nama: string; kelas: string; total?: number; kanan?: ReactNode; redup?: boolean }) {
  return (
    <div className="flex items-center" style={{ padding: "0 16px", marginBottom: 12, gap: 8 }}>
      <div style={{ flex: 1, minWidth: 0, opacity: redup ? 0.5 : 1 }}>
        <div style={{ fontSize: 21, lineHeight: 1.3, letterSpacing: "-.01em" }}>
          <span style={{ fontWeight: 700 }}>{nama}</span> <span style={{ fontSize: 15.5, fontWeight: 600, letterSpacing: 0, color: t.text2, whiteSpace: "nowrap" }}>· {kelas}</span>
        </div>
        {total !== undefined && <div style={{ fontSize: 16.5, fontWeight: 600, color: t.text, lineHeight: 1.35 }}>{rupiah(total)}</div>}
      </div>
      {kanan}
    </div>
  );
}

/** Kapsul "+ Alice" / "− Alice" (pemilik 27 Des: lebih suka plus minus daripada saklar atau titik). Tampak 32, daerah ketuk 44. Tanpa nama = bulatan − / + saja (di samping nama anak pada Tagih sekaligus, supaya kelas tidak turun baris). */
export function KapsulAnak({ nama, label, kurang, onClick }: { nama?: string; label: string; kurang?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} className="flex items-center"
      style={{ flex: "none", minWidth: 44, minHeight: 44, justifyContent: nama ? "flex-start" : "center", margin: nama ? "-6px 0" : "-6px -6px -6px 0", padding: 0, border: "none", background: "transparent", fontFamily: "inherit", cursor: "pointer" }}>
      <span className="flex items-center justify-center" style={{ gap: 5, height: 32, minWidth: 32, boxSizing: "border-box", padding: nama ? "0 12px 0 9px" : 0, borderRadius: 999, background: t.surface, color: t.text, fontSize: 14.5, fontWeight: 600, lineHeight: 1.35, whiteSpace: "nowrap" }}>
        {kurang ? <Minus size={15} strokeWidth={2.4} /> : <Plus size={15} strokeWidth={2.4} />}{nama}
      </span>
    </button>
  );
}
