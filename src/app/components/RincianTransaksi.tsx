import { Check, ShoppingCart, Utensils } from "lucide-react";
import { t } from "../../lib/theme";
import { rupiah, tglBulan, toTitleCase } from "../../lib/format";
import type { Transaction } from "../../types";
import { Lembar } from "./LembarKantin";

const jam = (iso?: string | null) => { if (!iso) return ""; const d = new Date(iso); return `${tglBulan(iso)} · ${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`; };

const rata = (i: number, n: number): "left" | "center" | "right" => (i === 0 ? "left" : i === n - 1 ? "right" : "center");
/** Popup satu transaksi: nama, tiga keterangan, PERJALANANNYA (Pesan, Ditagih, Lunas) selebar layar, lalu satu nota: kode, isi, total.
 * Tanpa bentuk karcis/struk (pemilik 28 Des). Tombol aksinya dikirim lewat children. */
export default function RincianTransaksi({ x, fakta, onClose, children }: { x: Transaction; /** [label, isi]: Kelas, Tanggal, Ambil */ fakta: [string, string][]; onClose: () => void; children?: React.ReactNode }) {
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
        <div className="flex" style={{ paddingTop: 8 }}>
          {fakta.map(([label, isi], i) => (
            <div key={label} style={{ flex: 1, minWidth: 0, textAlign: rata(i, fakta.length) }}>
              <div style={{ fontSize: 13, color: t.text2 }}>{label}</div>
              <div style={{ marginTop: 2, fontSize: 16, fontWeight: 700, whiteSpace: "nowrap" }}>{isi}</div>
            </div>
          ))}
        </div>

        <div className="flex" style={{ marginTop: 26 }}>
          {langkah.map(([nama, kapan, sudah], i) => {
            const n = langkah.length, w = !sudah ? t.borderStrong : nama === "Dibatalkan" ? t.text2 : t.success, sebelum = i > 0, r = rata(i, n);
            /* garis dari titik sebelumnya ke titik ini: kolom sama lebar, titik di kiri / tengah / kanan kolomnya */
            return (
              <div key={nama} style={{ flex: 1, minWidth: 0, position: "relative", textAlign: r }}>
                {sebelum && <div aria-hidden style={{ position: "absolute", top: 11, height: 3, borderRadius: 2, background: sudah ? w : t.border,
                  ...(r === "center" ? { left: "calc(-100% + 32px)", right: "calc(50% + 20px)" } : { right: 32, left: n === 2 ? "calc(-100% + 32px)" : "calc(-50% + 20px)" }) }} />}
                <span aria-hidden style={{ display: "inline-grid", verticalAlign: "top", placeItems: "center", width: 24, height: 24, boxSizing: "border-box", borderRadius: 12, border: `2px solid ${w}`, background: sudah ? w : "transparent", color: t.surface }}>{sudah && <Check size={14} strokeWidth={3.5} />}</span>
                <div style={{ marginTop: 6, fontSize: 14.5, fontWeight: sudah ? 700 : 500, color: sudah ? t.text : t.text2 }}>{nama}</div>
                <div style={{ marginTop: 1, fontSize: 13, color: t.text2, whiteSpace: "nowrap" }}>{kapan || (sudah ? "" : "Belum")}</div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 24, background: t.surface, borderRadius: 20, padding: "14px 18px 16px" }}>
          <div className="flex items-center" style={{ gap: 7, fontSize: 14, color: t.text2, paddingBottom: 8 }}><Ikon size={15} style={{ flex: "none" }} />{pre ? "Pre-order" : "Penjualan"}<span style={{ marginLeft: "auto" }}>{x.orderNo}</span></div>
          {x.items.map((it, i) => (
            <div key={i} style={{ padding: "8px 0", fontSize: 15.5, lineHeight: 1.4 }}>
              <div className="flex justify-between" style={{ gap: 12 }}>
                <span style={{ minWidth: 0 }}>{toTitleCase(it.name)}{it.variant ? ` ${it.variant}` : ""}{it.qty > 1 && <b style={{ fontWeight: 700 }}> ×{it.qty}</b>}</span>
                <span style={{ flex: "none" }}>{(it.price * it.qty).toLocaleString("id-ID")}</span>
              </div>
              {it.note && <div style={{ fontSize: 13.5, color: t.text2 }}>{it.note}</div>}
            </div>
          ))}
          <div className="flex items-baseline justify-between" style={{ marginTop: 8, paddingTop: 14, borderTop: `1px solid ${t.border}` }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: warna }}>{status}</span>
            <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-.03em", lineHeight: 1.2, color: batal ? t.text2 : t.text, textDecoration: batal ? "line-through" : "none" }}>{rupiah(x.total)}</span>
          </div>
        </div>
        {children && <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 10 }}>{children}</div>}
      </div>
    </Lembar>
  );
}
