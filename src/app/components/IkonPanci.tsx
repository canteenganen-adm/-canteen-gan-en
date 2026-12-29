import { createLucideIcon } from "lucide-react";

/** Tab Menu: panci tertutup, bentuknya SAMA dengan panci di Preview PO (pilihan pemilik 29 Des; tudung saji diganti). */
export const IkonPanci = createLucideIcon("Panci", [
  ["path", { d: "M4 12v5.5a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V12", key: "badan" }],
  ["path", { d: "M2 12h20", key: "bibir" }],
  ["path", { d: "M5 11.5C5 8.1 8 6 12 6s7 2.1 7 5.5M12 6V4.5", key: "tutup" }],
]);
