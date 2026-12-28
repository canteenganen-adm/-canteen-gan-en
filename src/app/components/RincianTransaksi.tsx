import { ShoppingCart, Utensils } from "lucide-react";
import { t } from "../../lib/theme";
import { rupiah, tglBulan, toTitleCase } from "../../lib/format";
import type { Transaction } from "../../types";
import { Lembar } from "./LembarKantin";

const jam = (iso?: string | null) => { if (!iso) return ""; const d = new Date(iso); return `${tglBulan(iso)} ${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`; };
const GERIGI = "conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/16px 100%";
const putus: React.CSSProperties = { borderTop: `1.5px dashed ${t.borderStrong}`, margin: "14px 0" };

/** Popup satu transaksi = STRUK (pilihan pemilik 28 Des, gabungan empat contoh): nama, keterangan, kode di atas; isi; total + cap; lalu Masuk, Ditagih, Lunas.
 * Tanpa garis kemajuan (ditolak). Tombol aksinya dikirim lewat children, di LUAR kertas. */
export default function RincianTransaksi({ x, tanggal, onClose, children }: { x: Transaction; tanggal: string; onClose: () => void; children?: React.ReactNode }) {
  const batal = !!x.cancelledAt, pre = x.source === "preorder", Ikon = pre ? Utensils : ShoppingCart, cap = batal ? "BATAL" : x.paid ? "LUNAS" : "", warnaCap = batal ? t.error : t.successText;
  const waktu = ([
    ["Masuk", jam(x.createdAt)],
    ["Ditagih", jam(x.billedAt)],
    batal ? ["Dibatalkan", jam(x.cancelledAt)] : ["Lunas", x.paid ? jam(x.paidAt || (pre ? null : x.createdAt)) : ""],
  ] as [string, string][]).filter(([, v]) => v);
  return (
    <Lembar judul={x.customer.nama || "Penjualan"} tanpaJudul onClose={onClose} z={85} kaki={batal || !x.paid ? <div style={{ paddingTop: 16, display: "flex", flexDirection: "column", gap: 8 }}>{children}</div> : undefined}>
      <div data-sorot={batal ? "struk-batal" : "struk"} style={{ padding: "0 20px 6px" }}>
        <div style={{ filter: "drop-shadow(0 1px 3px rgba(60,48,20,.14))" }}>
          <div style={{ background: t.surface, borderRadius: "12px 12px 0 0", padding: "22px 20px 30px", WebkitMask: GERIGI, mask: GERIGI }}>
            <div style={{ textAlign: "center", color: t.text2, fontSize: 15, lineHeight: 1.5 }}>
              <div style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.35, color: t.text, marginBottom: 3 }}>{x.customer.nama || "Tanpa nama"}</div>
              {[x.customer.kelas || x.customer.tingkat, x.waktuAmbil].filter(Boolean).join(" · ")}
            </div>
            <div className="flex items-center justify-between" style={{ marginTop: 18, fontSize: 15, color: t.text2 }}>
              <span className="flex items-center" style={{ gap: 7 }}><Ikon size={16} strokeWidth={1.8} aria-label={pre ? "Pre-order" : "Penjualan"} />{x.orderNo}</span>
              <span>{tanggal}</span>
            </div>
            <div style={{ ...putus, marginTop: 10 }} />
            <div style={{ position: "relative" }}>
            {x.items.map((it, i) => (
              <div key={i} style={{ padding: "6px 0", fontSize: 15.5, lineHeight: 1.4 }}>
                <div className="flex justify-between" style={{ gap: 12 }}>
                  <span style={{ minWidth: 0 }}>{toTitleCase(it.name)}{it.variant ? ` ${it.variant}` : ""}{it.qty > 1 && <b style={{ fontWeight: 700 }}> ×{it.qty}</b>}</span>
                  <span style={{ flex: "none" }}>{(it.price * it.qty).toLocaleString("id-ID")}</span>
                </div>
                {it.note && <div style={{ fontSize: 14, color: t.text2 }}>{it.note}</div>}
              </div>
            ))}
            <div style={putus} />
            <div className="flex items-center justify-between" style={{ gap: 12, minHeight: 44 }}>
              <span style={{ fontSize: 15.5, fontWeight: cap ? 400 : 700, color: cap ? t.text2 : t.error }}>{cap ? "Total" : "Belum dibayar"}</span>
              <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-.03em", lineHeight: 1.2, whiteSpace: "nowrap", color: batal ? t.text2 : t.text, textDecoration: batal ? "line-through" : "none" }}>{rupiah(x.total)}</span>
            </div>
              {/* Cap besar melintang; tembus pandang supaya isi struk tetap terbaca */}
              {cap && <span aria-hidden style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%) rotate(-12deg)", border: `5px solid ${warnaCap}`, borderRadius: 16, padding: "2px 22px", color: warnaCap, opacity: 0.38, fontSize: 52, fontWeight: 800, letterSpacing: ".06em", lineHeight: 1.25, whiteSpace: "nowrap", pointerEvents: "none" }}>{cap}</span>}
            </div>
            <div style={putus} />
            {waktu.map(([nama, kapan]) => (
              <div key={nama} className="flex justify-between" style={{ padding: "4px 0", fontSize: 15, color: nama === "Lunas" ? t.successText : t.text2, fontWeight: nama === "Lunas" ? 700 : 400 }}><span>{nama}</span><span>{kapan}</span></div>
            ))}
          </div>
        </div>
      </div>
    </Lembar>
  );
}
