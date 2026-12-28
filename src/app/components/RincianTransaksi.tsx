import { Check, ShoppingCart, Utensils } from "lucide-react";
import { t } from "../../lib/theme";
import { rupiah, tglBulan, toTitleCase } from "../../lib/format";
import type { Transaction } from "../../types";
import { Lembar } from "./LembarKantin";

const jam = (iso?: string | null) => { if (!iso) return ""; const d = new Date(iso); return `${tglBulan(iso)} · ${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`; };

/** Popup satu transaksi: nama, jumlah + status, isi pesanan, lalu PERJALANANNYA (Pesan, Ditagih, Lunas).
 * Tanpa bentuk karcis/struk (pemilik 28 Des). Tombol aksinya dikirim lewat children. */
export default function RincianTransaksi({ x, keterangan, onClose, children }: { x: Transaction; keterangan: string; onClose: () => void; children?: React.ReactNode }) {
  const batal = !!x.cancelledAt, pre = x.source === "preorder", Ikon = pre ? Utensils : ShoppingCart;
  const [status, warna] = batal ? ["Dibatalkan", t.text2] : x.paid ? ["Lunas", t.successText] : ["Belum dibayar", t.error];
  /* [nama, waktu, sudah terjadi]. Lunas tanpa pernah ditagih (tunai) = langkah Ditagih tidak ditampilkan. */
  const langkah: [string, string, boolean][] = [["Pesan", jam(x.createdAt), true]];
  if (batal) langkah.push(["Dibatalkan", jam(x.cancelledAt), true]);
  else {
    if (x.billedAt || !x.paid) langkah.push(["Ditagih", jam(x.billedAt), !!x.billedAt]);
    langkah.push(["Lunas", x.paid ? jam(x.paidAt || (pre ? null : x.createdAt)) : "", x.paid]);
  }
  return (
    <Lembar judul={x.customer.nama} onClose={onClose} z={85}>
      <div style={{ padding: "0 20px" }}>
        <div style={{ fontSize: 14, color: t.text2 }}>{keterangan}</div>
        <div style={{ marginTop: 12, fontSize: 32, fontWeight: 800, letterSpacing: "-.03em", lineHeight: 1.2, color: batal ? t.text2 : t.text, textDecoration: batal ? "line-through" : "none" }}>{rupiah(x.total)}</div>
        <div style={{ fontSize: 15, fontWeight: 700, color: warna }}>{status}</div>

        <div style={{ marginTop: 16, background: t.surface, borderRadius: 20, padding: "8px 16px 12px" }}>
          {x.items.map((it, i) => (
            <div key={i} style={{ padding: "8px 0", fontSize: 15.5, lineHeight: 1.4 }}>
              <div className="flex justify-between" style={{ gap: 12 }}>
                <span style={{ minWidth: 0 }}>{toTitleCase(it.name)}{it.variant ? ` ${it.variant}` : ""}{it.qty > 1 && <b style={{ fontWeight: 700 }}> ×{it.qty}</b>}</span>
                <span style={{ flex: "none" }}>{(it.price * it.qty).toLocaleString("id-ID")}</span>
              </div>
              {it.note && <div style={{ fontSize: 13.5, color: t.text2 }}>{it.note}</div>}
            </div>
          ))}
          <div className="flex items-center" style={{ gap: 6, marginTop: 4, fontSize: 13, color: t.text2 }}><Ikon size={14} style={{ flex: "none" }} />{pre ? "Pre-order" : "Penjualan"}{x.orderNo ? ` · ${x.orderNo}` : ""}</div>
        </div>

        <div className="flex" style={{ marginTop: 20 }}>
          {langkah.map(([nama, kapan, sudah], i) => {
            const w = !sudah ? t.border : nama === "Dibatalkan" ? t.text2 : t.success, lanjut = langkah[i + 1];
            return (
              <div key={nama} style={{ flex: 1, minWidth: 0, position: "relative" }}>
                {lanjut && <div aria-hidden style={{ position: "absolute", top: 9, left: 26, right: 6, height: 2, borderRadius: 1, background: lanjut[2] ? w : t.border }} />}
                <span aria-hidden style={{ display: "grid", placeItems: "center", width: 20, height: 20, boxSizing: "border-box", borderRadius: 10, border: `2px solid ${w}`, background: sudah ? w : "transparent", color: t.surface }}>{sudah && <Check size={12} strokeWidth={3.5} />}</span>
                <div style={{ marginTop: 6, fontSize: 14, fontWeight: sudah ? 700 : 500, color: sudah ? t.text : t.text2 }}>{nama}</div>
                <div style={{ fontSize: 13, color: t.text2, whiteSpace: "nowrap" }}>{kapan || (sudah ? "" : "Belum")}</div>
              </div>
            );
          })}
        </div>
        {children && <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 10 }}>{children}</div>}
      </div>
    </Lembar>
  );
}
