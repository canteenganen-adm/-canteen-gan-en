import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { rupiah } from "../../lib/format";
import { SUDUT, t } from "../../lib/theme";

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const angka = (n: number) => rupiah(n).replace(/^Rp\s?/, "");
export type HariUang = { tgl: string; po: number; pj: number; total: number };

/** Kalender sobek (pemilik 29 Des): satu lembar = satu hari yang ada uangnya. Usap kiri/kanan atau panah = pindah hari; lembarnya terlempar seperti disobek, hari tujuan sudah menunggu di bawahnya. */
export default function KalenderSobek({ hari, ramai }: { hari: HariUang[]; /** tanggal paling ramai: lembar yang dibuka pertama */ ramai: string }) {
  const [i, setI] = useState(() => Math.max(0, hari.findIndex((h) => h.tgl === ramai)));
  const [arah, setArah] = useState(1); // hari yang menunggu di bawah: 1 = sesudahnya, -1 = sebelumnya
  const depan = useRef<HTMLDivElement>(null), jari = useRef<{ x: number; y: number; dx: number; datar: boolean | null } | null>(null), sibuk = useRef(false);
  const ada = (d: number) => i + d >= 0 && i + d < hari.length;
  const taruh = (x: number, halus: boolean) => {
    const el = depan.current; if (!el) return;
    el.style.transition = halus ? "transform .3s cubic-bezier(.4,.1,.6,1), opacity .3s" : "none";
    el.style.transform = x ? `translateX(${x}px) rotate(${x / 22}deg)` : ""; el.style.opacity = "1";
  };
  const pindah = (d: number) => {
    if (sibuk.current || !ada(d)) return;
    sibuk.current = true; setArah(d);
    requestAnimationFrame(() => { taruh(-d * 460, true); if (depan.current) depan.current.style.opacity = "0"; });
    setTimeout(() => { sibuk.current = false; setI((n) => n + d); taruh(0, false); }, 300);
  };
  const lepas = () => {
    const j = jari.current; jari.current = null; if (!j?.datar) return;
    const d = j.dx < 0 ? 1 : -1;
    if (Math.abs(j.dx) > 50 && ada(d)) pindah(d); else taruh(0, true);
  };
  const lembar = (h: HariUang) => {
    const [y, m, d] = h.tgl.split("-").map(Number);
    return (
      <div style={{ background: t.surface, borderRadius: SUDUT.kartu, overflow: "hidden", textAlign: "center" }}>
        <div aria-hidden className="flex items-center justify-between" style={{ height: 32, padding: "0 30px", background: t.primary }}>{[0, 1, 2, 3, 4].map((n) => <i key={n} style={{ width: 16, height: 6, borderRadius: 3, background: t.bg }} />)}</div>
        <div style={{ padding: "8px 0 10px", minHeight: 214, boxSizing: "border-box" }}>
          <div style={{ fontSize: 15.5, fontWeight: 600, color: t.text2, lineHeight: 1.4 }}>{HARI[new Date(y, m - 1, d).getDay()]}</div>
          <div style={{ fontSize: 88, fontWeight: 800, letterSpacing: "-.05em", lineHeight: 1.05 }}>{d}</div>
          <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-.02em", lineHeight: 1.4 }}>{rupiah(h.total)}</div>
          <div style={{ fontSize: 14, lineHeight: 1.5, color: t.text2, whiteSpace: "nowrap" }}>{[h.po && `Pre-order ${angka(h.po)}`, h.pj && `Penjualan ${angka(h.pj)}`].filter(Boolean).map((x) => <div key={x as string}>{x}</div>)}</div>
          <div style={{ height: 21, fontSize: 14.5, fontWeight: 600, color: t.successText }}>{h.tgl === ramai && hari.length > 1 ? "Paling ramai" : ""}</div>
        </div>
      </div>
    );
  };
  const panah = (d: number): React.CSSProperties => ({ flex: "none", width: 44, height: 64, padding: 0, border: "none", background: "transparent", color: t.text, display: "grid", placeItems: "center", cursor: "pointer", opacity: ada(d) ? 1 : 0.22 });
  return (
    <div className="flex items-center" style={{ overflow: "hidden", padding: "4px 0 16px" }}>
      <button aria-label="Hari sebelumnya" disabled={!ada(-1)} onClick={() => pindah(-1)} style={panah(-1)}><ChevronLeft size={24} /></button>
      <div data-sobek style={{ flex: 1, minWidth: 0, position: "relative", touchAction: "pan-y", userSelect: "none" }}
        onTouchStart={(e) => { if (!sibuk.current) jari.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, datar: null }; }}
        onTouchMove={(e) => {
          const j = jari.current; if (!j) return;
          const dx = e.touches[0].clientX - j.x, dy = e.touches[0].clientY - j.y;
          if (j.datar === null && Math.hypot(dx, dy) > 8) j.datar = Math.abs(dx) > Math.abs(dy);
          if (!j.datar) return;
          j.dx = dx; const d = dx < 0 ? 1 : -1; if (d !== arah) setArah(d);
          taruh(ada(d) ? dx : dx / 6, false);
        }} onTouchEnd={lepas} onTouchCancel={() => { jari.current = null; taruh(0, true); }}>
        {/* tumpukan kertas di bawahnya */}
        <div aria-hidden style={{ position: "absolute", left: 14, right: 14, bottom: -10, height: 30, borderRadius: 16, background: "#EADFC6" }} />
        <div aria-hidden style={{ position: "absolute", left: 7, right: 7, bottom: -5, height: 30, borderRadius: 17, background: "#F4EBD6" }} />
        {ada(arah) && <div aria-hidden style={{ position: "absolute", inset: 0 }}>{lembar(hari[i + arah])}</div>}
        <div ref={depan} aria-live="polite" style={{ position: "relative" }}>{lembar(hari[i])}</div>
      </div>
      <button aria-label="Hari berikutnya" disabled={!ada(1)} onClick={() => pindah(1)} style={panah(1)}><ChevronRight size={24} /></button>
    </div>
  );
}
