import RailGeser from "./RailGeser";
import { t } from "../../lib/theme";

/** Baris kategori/kelas/saringan SATU GAYA untuk semua layar dapur (Pre-order, Penjualan, Menu, Catatan):
 * teks polos 14.5px, yang terpilih = garis kuning 3px di bawahnya; tulisan pertama sejajar isi layar (tepi 20px). Ukuran SAMA di mana-mana (pemilik 29 Des). Tanpa pil, tanpa kotak. */
export default function RailKategori<T extends string>({ pilihan, nilai, onPilih }: { pilihan: { id: T; label: string }[]; nilai: T; onPilih: (id: T) => void }) {
  return (
    <div style={{ margin: "0 -10px" }}><RailGeser style={{ gap: 2 }}>
      {pilihan.map((p) => {
        const on = p.id === nilai;
        return (
          <button key={p.id} onClick={() => onPilih(p.id)} aria-pressed={on}
            style={{ flex: "none", height: 44, padding: "0 10px", border: "none", background: "transparent", fontSize: 14.5, fontWeight: on ? 700 : 500, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap", color: on ? t.text : t.text2 }}>
            <span style={{ display: "inline-block", padding: "9px 0 3px", borderBottom: `3px solid ${on ? t.primaryLine : "transparent"}`, lineHeight: 1.3 }}>{p.label}</span>
          </button>
        );
      })}
    </RailGeser></div>
  );
}
