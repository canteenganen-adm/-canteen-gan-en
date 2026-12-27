import type { ReactNode } from "react";
import { Minus, Plus, X } from "lucide-react";
import { t } from "../../lib/theme";
import { rupiah } from "../../lib/format";

/** Kertas struk tagihan (dipakai Tagih sekaligus DAN tagih satu anak): satu warna, tepi bawah bergerigi seperti sobekan struk. */
export function KertasTagihan({ warna, children }: { warna: string; children: ReactNode }) {
  return (
    <div style={{ flex: "none" }}>
      <div style={{ background: warna, borderRadius: "16px 16px 0 0", paddingTop: 16 }}>{children}</div>
      <div aria-hidden="true" style={{ height: 9, backgroundImage: `linear-gradient(to bottom right, ${warna} 50%, transparent 50.5%), linear-gradient(to bottom left, ${warna} 50%, transparent 50.5%)`, backgroundSize: "18px 9px", backgroundRepeat: "repeat-x" }} />
    </div>
  );
}

export function GarisStruk() {
  return <div aria-hidden="true" style={{ borderTop: `2px dashed ${t.border}`, margin: "0 16px" }} />;
}

/** Nama · kelas = tulisan TERBESAR di struk (pemilik 27 Des); jumlah kecil hanya bila tagihannya lebih dari satu anak. */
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

/** Tambah / gabung / pisah: baris terakhir di daftar nama (bukan kapsul terpisah), karena mengubah isi struk. */
export function AksiAnak({ tulisan, label, kurang, onClick }: { tulisan: string; label?: string; kurang?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label ?? tulisan} className="flex items-center"
      style={{ gap: 13, minWidth: 0, minHeight: 44, padding: 0, border: "none", background: "transparent", color: t.text2, fontFamily: "inherit", fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", cursor: "pointer" }}>
      <span aria-hidden="true" style={{ width: 26, height: 26, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", background: t.divider, color: t.text }}>{kurang ? <Minus size={15} strokeWidth={2.4} /> : <Plus size={15} strokeWidth={2.4} />}</span>
      {tulisan}
    </button>
  );
}

/** Pesan terlalu panjang untuk tautan WhatsApp: sudah disalin, tinggal ditempel. Langkahnya ditulis satu per satu
 *  tepat sebelum WhatsApp dibuka (pemilik 27 Des: "orang tua saya tidak paham 'Tempel di WA'"). */
export function PanduTempel({ tersalin, onBuka, onTutup }: { tersalin: boolean; onBuka: () => void; onTutup: () => void }) {
  const langkah = ["Tekan lama di tempat ketik", "Pilih Tempel (Paste)", "Kirim"];
  return (
    <div role="dialog" aria-label="Cara menempel pesan" style={{ position: "fixed", inset: 0, zIndex: 95, display: "grid", placeItems: "center", padding: 24, color: t.text }}>
      <div onClick={onTutup} style={{ position: "absolute", inset: 0, background: "rgba(42,40,32,.45)" }} />
      <div style={{ position: "relative", width: "100%", maxWidth: 340, background: t.surface, borderRadius: 24, padding: "22px 20px 20px" }}>
        <button onClick={onTutup} aria-label="Tutup panduan" style={{ position: "absolute", top: 10, right: 8, width: 44, height: 44, border: "none", background: "transparent", color: t.text2, cursor: "pointer", display: "grid", placeItems: "center" }}><X size={22} /></button>
        <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.35, paddingRight: 40 }}>{tersalin ? "Pesan sudah disalin" : "Belum tersalin"}</div>
        {tersalin ? (
          <>
            <div style={{ fontSize: 15, color: t.text2, margin: "4px 0 14px" }}>Nanti di WhatsApp:</div>
            {langkah.map((x, n) => (
              <div key={x} className="flex items-center" style={{ gap: 12, marginBottom: 10, fontSize: 16.5, fontWeight: 600 }}>
                <span style={{ width: 30, height: 30, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", background: t.primaryLight, fontSize: 15, fontWeight: 700 }}>{n + 1}</span>{x}
              </div>
            ))}
            <button onClick={onBuka} style={{ marginTop: 8, width: "100%", height: 50, borderRadius: 14, border: "none", background: t.primary, color: t.onPrimary, fontFamily: "inherit", fontSize: 16, fontWeight: 700, cursor: "pointer" }}>Buka WhatsApp</button>
          </>
        ) : <div style={{ fontSize: 15.5, color: t.text2, marginTop: 6, lineHeight: 1.45 }}>Tutup ini, lalu tekan Salin sekali lagi.</div>}
      </div>
    </div>
  );
}
