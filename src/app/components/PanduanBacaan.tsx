import { useState } from "react";
import { Banknote, ChefHat, ChevronDown, ClipboardList } from "lucide-react";
import { IkonKeranjang } from "./IkonKeranjang";
import { IkonPanci } from "./IkonPanci";
import { TEMPAT } from "../../lib/isiPetunjuk";
import { NAMA_DAFTAR, SUDUT, t } from "../../lib/theme";

const IKON: Record<string, typeof ChefHat> = { "Pre-order": ClipboardList, Penjualan: IkonKeranjang, Transaksi: Banknote, Menu: IkonPanci, Kantin: ChefHat };
const besar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Buku Panduan: lima tab, diketuk = isinya terbuka (satu saja yang terbuka). Isinya SAMA dengan petunjuk di layar (lib/isiPetunjuk.ts). */
export default function PanduanBacaan() {
  const [buka, setBuka] = useState("");
  return (
    <div style={{ margin: "0 20px", background: t.surface, borderRadius: SUDUT.kartu, padding: "2px 18px" }}>
      {Object.entries(IKON).map(([tab, Ikon], n) => {
        const on = buka === tab;
        return (
          <section key={tab} aria-label={tab} style={{ borderTop: n ? `1px solid ${t.divider}` : "none" }}>
            <button onClick={() => setBuka(on ? "" : tab)} aria-expanded={on} className="flex items-center"
              style={{ width: "100%", minHeight: 60, gap: 14, padding: 0, border: "none", background: "transparent", color: t.text, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
              <Ikon size={22} strokeWidth={1.8} style={{ flex: "none" }} />
              <span style={{ flex: 1, ...NAMA_DAFTAR }}>{tab}</span>
              <ChevronDown size={19} color={t.text2} style={{ flex: "none", transform: on ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
            </button>
            {on && TEMPAT.filter((x) => x.judul.split(",")[0] === tab).map((x) => {
              const bagian = x.judul.split(", ").slice(1).join(", ");
              return (
                <div key={x.id} style={{ paddingBottom: 12 }}>
                  {bagian && <div style={{ padding: "4px 0 8px", fontSize: 14, fontWeight: 600, color: t.text2 }}>{besar(bagian)}</div>}
                  {x.langkah.map((l, i) => <p key={i} style={{ margin: "0 0 12px", fontSize: 16, lineHeight: 1.45, color: t.text2 }}><b style={{ display: "block", fontWeight: 600, color: t.text }}>{l.nama}</b>{l.teks}</p>)}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
