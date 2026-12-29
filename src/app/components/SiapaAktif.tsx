import { useState } from "react";
import { t } from "../../lib/theme";
import type { Aktif } from "../../lib/aktif";

/* Bulatan huruf di kepala tab Kantin = orang lain yang sedang membuka kasir. Ketuk = namanya dan sedang di tab mana. Tidak ada yang lain = tidak tampil. */
const TAB: Record<string, string> = { preorder: "Pre-order", penjualan: "Penjualan", tagihan: "Transaksi", menu: "Menu", kantin: "Kantin" };
const WARNA = ["#E6DCC8", "#FFE66D", "#DCE8D3"];

const Bulat = ({ nama, i, tumpuk }: { nama: string; i: number; tumpuk?: boolean }) => (
  <span aria-hidden style={{ position: "relative", flex: "none", width: 34, height: 34, boxSizing: "border-box", borderRadius: 17, border: `2.5px solid ${t.bg}`, background: WARNA[i % WARNA.length], marginLeft: tumpuk ? -8 : 0, display: "grid", placeItems: "center", fontSize: 15, fontWeight: 700 }}>
    {nama.charAt(0).toUpperCase()}
    <i style={{ position: "absolute", right: -2, bottom: -2, width: 11, height: 11, boxSizing: "border-box", borderRadius: 6, border: `2px solid ${t.bg}`, background: t.success }} />
  </span>
);

export default function SiapaAktif({ orang }: { orang: Aktif[] }) {
  const [buka, setBuka] = useState(false);
  if (!orang.length) return null;
  return (
    <>
      <button onClick={() => setBuka(!buka)} aria-expanded={buka} aria-label={`Sedang aktif: ${orang.map((o) => o.nama).join(", ")}`} className="flex items-center" style={{ height: 44, padding: "0 6px 0 0", border: "none", background: "transparent", fontFamily: "inherit", color: t.text, cursor: "pointer" }}>
        {orang.slice(0, 3).map((o, i) => <Bulat key={o.nama} nama={o.nama} i={i} tumpuk={i > 0} />)}
      </button>
      {buka && (
        <>
          <div onClick={() => setBuka(false)} style={{ position: "fixed", inset: 0, zIndex: 20 }} />
          <div role="dialog" aria-label="Sedang aktif" style={{ position: "absolute", right: 20, top: 56, zIndex: 21, width: 250, boxSizing: "border-box", padding: "6px 16px", borderRadius: 18, background: t.surface, boxShadow: "0 8px 28px rgba(47,42,36,.2)" }}>
            {orang.map((o, i) => (
              <div key={o.nama} className="flex items-center" style={{ gap: 12, height: 52, fontSize: 16 }}>
                <Bulat nama={o.nama} i={i} /><b style={{ flex: 1, minWidth: 0, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{o.nama}</b><span style={{ color: t.text2 }}>{TAB[o.tab] ?? ""}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
