import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { t } from "../../lib/theme";
import { sudahBisa } from "./PetunjukGeser";

/* Petunjuk tahun baru (pemilik 28 Des: "bubble kecil is nice", tanpa kata "Oke", tanpa judul, tanpa tur): mulai 1 Jan 2027, saat sebuah tab PERTAMA kali dibuka,
   satu barang disorot dengan satu kalimat pendek. Sekali per tab per HP. Diulang dari ikon orang → Petunjuk (`ulangSorot`, berlaku juga sebelum 1 Jan). */
const MULAI = Date.parse("2027-01-01T00:00:00+07:00"), KUNCI = "ganen_sorot", ULANG = "ganen-sorot";
const ISI: Record<string, { cari: string; teks: string }> = {
  preorder: { cari: '[aria-label^="Tandai "][aria-label$=" sudah dikemas"]', teks: "Sudah dikemas? Centang di sini." },
  penjualan: { cari: "[data-sorot=jajan]", teks: "Anak jajan? Ketuk makanannya." },
  tagihan: { cari: "[data-sorot=utang]", teks: "Geser nama ke kiri untuk menagih." },
  menu: { cari: '[aria-label="Tersedia di Pre-order"]', teks: "Ketuk garpu supaya bisa dipesan." },
  kantin: { cari: "[data-depan] > *", teks: "Usap untuk lihat bulan lain." },
};
type Ingat = { paksa?: boolean; sudah: string[] };
let ingatan: Ingat | null = null;
const baca = (): Ingat => {
  if (!ingatan) { try { ingatan = JSON.parse(localStorage.getItem(KUNCI) || "") as Ingat; } catch { ingatan = { sudah: [] }; } }
  return ingatan;
};
const simpan = (v: Ingat) => { ingatan = v; try { localStorage.setItem(KUNCI, JSON.stringify(v)); } catch { /* tetap diingat selama aplikasi terbuka */ } };
export const sorotMenunggu = (tab: string) => { const v = baca(); return (!!v.paksa || Date.now() >= MULAI) && !v.sudah.includes(tab); };
export const ulangSorot = () => { simpan({ paksa: true, sudah: [] }); window.dispatchEvent(new Event(ULANG)); };

type Kotak = { x: number; y: number; w: number; h: number };
/** Barang yang benar-benar terlihat (tidak tertutup popup, tidak terpotong tepi layar). */
const ukur = (cari: string): Kotak | null => {
  if (document.querySelector("[role=dialog]:not([data-petunjuk])")) return null;
  for (const el of document.querySelectorAll<HTMLElement>(cari)) {
    const r = el.getBoundingClientRect();
    if (!r.width || r.top < 0 || r.bottom > window.innerHeight - 90) continue;
    const atas = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find((e) => !e.closest("[data-petunjuk]"));
    if (atas && el.contains(atas)) return { x: r.left, y: r.top, w: r.width, h: r.height };
  }
  return null;
};
const sama = (a: Kotak | null, b: Kotak | null) => !!a && !!b && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.w - b.w) + Math.abs(a.h - b.h) < 1;

export default function PetunjukSorot({ tab }: { tab: string }) {
  const [k, setK] = useState<Kotak | null>(null);
  const [putar, setPutar] = useState(0);
  useEffect(() => { const f = () => setPutar((n) => n + 1); window.addEventListener(ULANG, f); return () => window.removeEventListener(ULANG, f); }, []);
  /* Baru tampil sesudah barangnya diam di dua pengukuran berturut-turut; ikut bergerak bila isi layar berubah. */
  useEffect(() => {
    setK(null);
    if (!ISI[tab] || !sorotMenunggu(tab)) return;
    let lalu: Kotak | null = null;
    const id = setInterval(() => {
      if (!sorotMenunggu(tab)) { clearInterval(id); return; }
      const kini = ukur(ISI[tab].cari);
      if (!kini) setK(null); else if (sama(kini, lalu)) setK((v) => (sama(v, kini) ? v : kini));
      lalu = kini;
    }, 400);
    return () => clearInterval(id);
  }, [tab, putar]);

  if (!k || !ISI[tab]) return null;
  const tutup = () => { const v = baca(); simpan({ ...v, sudah: [...v.sudah, tab] }); if (tab === "tagihan") sudahBisa("utang"); setK(null); };
  const kiri = Math.max(14, Math.min(k.x - 4, window.innerWidth - 334)), bawah = k.y + k.h + 100 < window.innerHeight;
  const ujung = Math.max(kiri + 16, Math.min(k.x + Math.min(k.w / 2, 40) - 7, window.innerWidth - 44));
  return (
    <div data-petunjuk role="dialog" aria-label="Petunjuk" onClick={tutup} style={{ position: "fixed", inset: 0, zIndex: 70, overflow: "hidden", cursor: "pointer" }}>
      <div style={{ position: "absolute", left: k.x - 4, top: k.y - 4, width: k.w + 8, height: k.h + 8, borderRadius: 16, boxShadow: "0 0 0 2000px rgba(42,40,32,.45)" }} />
      <span aria-hidden style={{ position: "absolute", left: ujung, ...(bawah ? { top: k.y + k.h + 11 } : { top: k.y - 25 }), width: 14, height: 14, borderRadius: 3, background: t.surface, transform: "rotate(45deg)" }} />
      <div className="flex items-center" style={{ position: "absolute", left: kiri, maxWidth: 320, ...(bawah ? { top: k.y + k.h + 17 } : { bottom: window.innerHeight - k.y + 17 }), background: t.surface, borderRadius: 14, padding: "2px 2px 2px 16px" }}>
        <span style={{ fontSize: 15.5, fontWeight: 500, lineHeight: 1.4, color: t.text, padding: "8px 0" }}>{ISI[tab].teks}</span>
        <button aria-label="Tutup petunjuk" style={{ flex: "none", width: 44, height: 44, border: "none", background: "transparent", color: t.text2, cursor: "pointer", display: "grid", placeItems: "center" }}><X size={18} /></button>
      </div>
    </div>
  );
}
