import { createLucideIcon } from "lucide-react";

/** Keranjang Penjualan (tab, saklar Menu, daftar Transaksi, struk). Gagangnya dipendekkan dan gambarnya digeser ke kiri:
 *  keranjang bawaan Lucide terlihat miring ke kanan di dalam kotaknya (pemilik 29 Des). */
export const IkonKeranjang = createLucideIcon("Keranjang", [
  ["circle", { cx: "6.8", cy: "21", r: "1", key: "kiri" }],
  ["circle", { cx: "17.8", cy: "21", r: "1", key: "kanan" }],
  ["path", { d: "M1.6 2.05h1.25l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H3.92", key: "badan" }],
]);
