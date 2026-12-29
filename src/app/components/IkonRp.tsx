import { createLucideIcon } from "lucide-react";

/** Tab Transaksi: "Rp" dalam lingkaran (pilihan pemilik 29 Des). Huruf digambar garis supaya setebal ikon tab lain. */
export const IkonRp = createLucideIcon("Rp", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "koin" }],
  ["path", { d: "M7.3 15.4V8.2h2.2a2.15 2.15 0 0 1 0 4.3H7.3m2.2 0 2.3 2.9", strokeWidth: "1.7", key: "r" }],
  ["path", { d: "M14.3 18v-7.2m0 2.4a2.3 2.3 0 1 1 0 .1", strokeWidth: "1.7", key: "p" }],
]);
