import type { ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { t } from "../../lib/theme";
import { rupiah } from "../../lib/format";

/** Karcis tagihan (dipakai Tagih sekaligus DAN tagih satu anak): SATU kertas: kepala krem = nama + jumlah, jahitan bercoak,
 *  lalu Tambah/Gabung + pesan. Mengisi sisa tinggi wadah; hanya isi pesan yang bergulir.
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
      <div style={{ flex: "1 0 auto", display: "flex", flexDirection: "column", padding: "8px 14px 14px" }}>{children}</div>
    </div>
  );
}

/** Nama = tulisan terbesar, kelas kecil dan tebal di sampingnya (pemilik 27 Des); jumlah kecil hanya bila tagihannya lebih dari satu anak. */
export function BarisAnak({ nama, kelas, total, titik, redup }: { nama: string; kelas: string; total?: number; titik?: ReactNode; redup?: boolean }) {
  return (
    <div className="flex items-center" style={{ padding: "0 16px", marginBottom: 12, gap: 8 }}>
      {titik}
      <div style={{ flex: 1, minWidth: 0, opacity: redup ? 0.5 : 1 }}>
        <div style={{ fontSize: 21, lineHeight: 1.3, letterSpacing: "-.01em" }}>
          <span style={{ fontWeight: 700 }}>{nama}</span> <span style={{ fontSize: 15.5, fontWeight: 600, letterSpacing: 0, color: t.text2, whiteSpace: "nowrap" }}>· {kelas}</span>
        </div>
        {total !== undefined && <div style={{ fontSize: 16.5, fontWeight: 600, color: t.text, lineHeight: 1.35 }}>{rupiah(total)}</div>}
      </div>
    </div>
  );
}

/** Tambah / gabung / pisah: baris pertama di bawah jahitan, di atas pesan (susunan lembar lama yang disukai pemilik). */
export function AksiAnak({ tulisan, label, kurang, onClick }: { tulisan: string; label?: string; kurang?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label ?? tulisan} className="flex items-center"
      style={{ gap: 13, minWidth: 0, minHeight: 44, padding: 0, border: "none", background: "transparent", color: t.text2, fontFamily: "inherit", fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", cursor: "pointer" }}>
      <span aria-hidden="true" style={{ width: 26, height: 26, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", background: t.divider, color: t.text }}>{kurang ? <Minus size={15} strokeWidth={2.4} /> : <Plus size={15} strokeWidth={2.4} />}</span>
      {tulisan}
    </button>
  );
}
