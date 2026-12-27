import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { t } from "../../lib/theme";
import { BATAS_LINK_WA } from "../../lib/salin";

/** Gelembung pesan gaya chat WA (bisa diedit), mengisi sisa tinggi wadah; hanya isinya yang bergulir.
 *  Baris di bawah gelembung DIAM: hitungan huruf + cincin (netral = aman, kuning = hampir penuh, merah = lewat batas + saran salin).
 *  Panah bulat = masih ada tulisan di bawah; ketuk = ke paling bawah. */
export default function KotakPesan({ teks, onUbah, gagal = false }: { teks: string; onUbah: (v: string) => void; gagal?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [adaBawah, setAdaBawah] = useState(false);
  const cek = () => { const e = ref.current; if (e) setAdaBawah(e.scrollHeight - e.clientHeight - e.scrollTop > 12); };
  useEffect(() => {
    cek();
    const e = ref.current;
    if (!e || typeof ResizeObserver === "undefined") return;
    const o = new ResizeObserver(cek);
    o.observe(e);
    return () => o.disconnect();
  }, [teks]);
  const n = teks.length;
  const sisa = BATAS_LINK_WA - n;
  const lebih = sisa < 0;
  const dekat = !lebih && sisa <= BATAS_LINK_WA * 0.1;
  const warna = lebih ? t.error : dekat ? t.chart[2] : "#A59B80";
  const angka = (x: number) => x.toLocaleString("id-ID");
  const K = 2 * Math.PI * 7;
  return (
    <div style={{ flex: "1 0 auto", minHeight: 150, display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, position: "relative", display: "flex", padding: "12px 14px", background: t.successBg, borderRadius: "16px 4px 16px 16px" }}>
        <textarea ref={ref} value={teks} onChange={(e) => onUbah(e.target.value)} onScroll={cek} rows={1} aria-label="Isi pesan"
          style={{ display: "block", width: "100%", fontSize: 16, color: t.text, background: "transparent", border: "none", padding: 0, outline: "none", fontFamily: "inherit", resize: "none", lineHeight: 1.5, boxSizing: "border-box" }} />
        {adaBawah && (
          <button onClick={() => ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: "smooth" })} aria-label="Lihat bawah pesan"
            style={{ position: "absolute", right: 4, bottom: 4, width: 44, height: 44, border: "none", padding: 0, background: "transparent", cursor: "pointer", display: "grid", placeItems: "center" }}>
            <span style={{ width: 34, height: 34, borderRadius: "50%", background: t.surface, color: t.text, display: "grid", placeItems: "center", boxShadow: "0 2px 8px rgba(60,48,20,.16)" }}><ArrowDown size={18} /></span>
          </button>
        )}
      </div>
      {/* Di LUAR hijau, satu baris, diam: saran (kiri) dan hitungan (kanan). */}
      <div className="flex items-center justify-between" style={{ flex: "none", gap: 5, padding: "8px 2px 0", fontSize: 12.5, fontWeight: 500, lineHeight: 1.35, color: t.text2 }}>
        <span style={{ minWidth: 0, letterSpacing: "-.015em", color: gagal ? t.error : t.text }}>{gagal ? "Gagal menyalin. Tekan Salin lagi." : lebih ? "Teks terlalu panjang, salin ke WA" : ""}</span>
        <span className="flex items-center" style={{ flex: "none", gap: 5 }}>
          <span aria-label="Panjang pesan">{angka(n)}/{angka(BATAS_LINK_WA)}</span>
          <svg width={18} height={18} viewBox="0 0 18 18" fill="none" strokeWidth={2.4} aria-hidden="true" data-cincin={lebih ? "merah" : dekat ? "kuning" : "netral"} style={{ flex: "none", transform: "rotate(-90deg)" }}>
            <circle cx={9} cy={9} r={7} stroke={t.borderStrong} />
            <circle cx={9} cy={9} r={7} stroke={warna} strokeLinecap="round" strokeDasharray={`${K * Math.min(1, n / BATAS_LINK_WA)} ${K}`} />
          </svg>
        </span>
      </div>
    </div>
  );
}
