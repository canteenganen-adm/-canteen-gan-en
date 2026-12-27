import type { ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { t } from "../../lib/theme";
import { rupiah } from "../../lib/format";

/** Karcis tagihan (dipakai Tagih sekaligus DAN tagih satu anak): kepala krem = nama anak, jahitan bercoak, lalu jumlah.
 *  latar = warna layar di belakang karcis (mengisi coakan). */
export function KarcisTagihan({ warna, latar, kepala, children }: { warna: string; latar: string; kepala: ReactNode; children: ReactNode }) {
  const coak = { position: "absolute", top: -8, width: 18, height: 18, borderRadius: "50%", background: latar } as const;
  return (
    <div style={{ flex: "none", background: warna, borderRadius: 20, overflow: "hidden" }}>
      <div style={{ background: t.divider, padding: "16px 0 8px" }}>{kepala}</div>
      <div aria-hidden="true" style={{ position: "relative", height: 2 }}>
        <div style={{ position: "absolute", left: 14, right: 14, top: 0, height: 2, backgroundImage: `repeating-linear-gradient(to right, ${t.border} 0, ${t.border} 7px, transparent 7px, transparent 12px)` }} />
        <span style={{ ...coak, left: -9 }} />
        <span style={{ ...coak, right: -9 }} />
      </div>
      {children}
    </div>
  );
}

/** Nama · kelas = tulisan TERBESAR di karcis (pemilik 27 Des); jumlah kecil hanya bila tagihannya lebih dari satu anak. */
export function BarisAnak({ nama, kelas, total, titik, redup }: { nama: string; kelas: string; total?: number; titik?: ReactNode; redup?: boolean }) {
  return (
    <div className="flex items-center" style={{ padding: "0 16px", marginBottom: 12, gap: 8 }}>
      {titik}
      <div style={{ flex: 1, minWidth: 0, opacity: redup ? 0.5 : 1 }}>
        <div style={{ fontSize: 21, lineHeight: 1.3, letterSpacing: "-.01em" }}>
          <span style={{ fontWeight: 700 }}>{nama}</span> <span style={{ fontWeight: 500, color: t.text2, whiteSpace: "nowrap" }}>· {kelas}</span>
        </div>
        {total !== undefined && <div style={{ fontSize: 15.5, fontWeight: 500, color: t.text2, lineHeight: 1.35 }}>{rupiah(total)}</div>}
      </div>
    </div>
  );
}

/** Tambah / gabung / pisah: baris terakhir di daftar nama (bukan kapsul terpisah), karena mengubah isi karcis. */
export function AksiAnak({ tulisan, label, kurang, onClick }: { tulisan: string; label?: string; kurang?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label ?? tulisan} className="flex items-center"
      style={{ gap: 13, minWidth: 0, minHeight: 44, padding: 0, border: "none", background: "transparent", color: t.text2, fontFamily: "inherit", fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", cursor: "pointer" }}>
      <span aria-hidden="true" style={{ width: 26, height: 26, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", background: t.surface, color: t.text }}>{kurang ? <Minus size={15} strokeWidth={2.4} /> : <Plus size={15} strokeWidth={2.4} />}</span>
      {tulisan}
    </button>
  );
}
