import { createLucideIcon } from "lucide-react";

/** Kertas struk polos, dipakai untuk Tagihan (Penjualan) dan tab Transaksi/Utang (pemilik 29 Des: ikon "$" dan kartu bank jelek). */
export const IkonStruk = createLucideIcon("Struk", [
  ["path", { d: "M5.5 4.5A1.5 1.5 0 0 1 7 3h10a1.5 1.5 0 0 1 1.5 1.5V21l-3.25-2.2L12 21l-3.25-2.2L5.5 21Z", key: "kertas" }],
  ["path", { d: "M9 8h6", key: "satu" }],
  ["path", { d: "M9 12.5h6", key: "dua" }],
]);
