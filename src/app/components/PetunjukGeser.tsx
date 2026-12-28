import { useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { t } from "../../lib/theme";

/* Petunjuk geser di Transaksi (pemilik 28 Des: "kalau tiap kali muncul bosen"): ditutup dengan x = diam 30 hari; paling banyak TIGA kali seumur HP;
   begitu pernah berhasil menggeser (`sudahBisa`) = tidak pernah muncul lagi. */
type Ingat = { n: number; sampai: number };
const kunci = (id: string) => `ganen_petunjuk_${id}`, BULAN = 30 * 86_400_000, MAKS = 3;
const baca = (id: string): Ingat => { try { return JSON.parse(localStorage.getItem(kunci(id)) || "") as Ingat; } catch { return { n: 0, sampai: 0 }; } };
const simpan = (id: string, v: Ingat) => { try { localStorage.setItem(kunci(id), JSON.stringify(v)); } catch { /* tanpa penyimpanan: muncul lagi, tidak masalah */ } };
export const sudahBisa = (id: string) => simpan(id, { n: MAKS, sampai: 0 });

export default function PetunjukGeser({ id, children }: { id: string; children: ReactNode }) {
  const [tampil, setTampil] = useState(() => { const v = baca(id); return v.n < MAKS && Date.now() >= v.sampai; });
  if (!tampil) return null;
  return (
    <div className="flex items-center justify-between" style={{ background: t.primaryLight, borderRadius: 14, padding: "6px 6px 6px 16px", margin: "4px 0 10px", gap: 8 }}>
      <span style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.55, color: t.text }}>{children}</span>
      <button onClick={() => { simpan(id, { n: baca(id).n + 1, sampai: Date.now() + BULAN }); setTampil(false); }} aria-label="Tutup petunjuk"
        style={{ flex: "none", width: 44, height: 44, border: "none", background: "transparent", color: t.text2, cursor: "pointer", display: "grid", placeItems: "center" }}><X size={18} /></button>
    </div>
  );
}
