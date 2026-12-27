import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { t } from "../../lib/theme";
import { BATAS_LINK_WA } from "../../lib/salin";

/** Pesan tagihan: kepala (judul · hitungan huruf + cincin gaya X/Twitter) lalu gelembung yang bisa diedit.
 *  Hitungan di ATAS supaya selalu terlihat tanpa menggulir. Cincin: netral = aman, kuning = hampir penuh, merah = lewat batas: satu baris cara menempel di bawah judul (tanpa popup; pemilik 27 Des).
 *  Panah bulat di gelembung = masih ada tulisan di bawah; ketuk = ke paling bawah. isiSisa = gelembung mengisi sisa tinggi layar. */
export default function KotakPesan({ teks, onUbah, isiSisa = false, gagal = false }: { teks: string; onUbah: (v: string) => void; isiSisa?: boolean; gagal?: boolean }) {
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
    <div style={{ display: "flex", flexDirection: "column", ...(isiSisa ? { flex: "1 0 auto", minHeight: 195 } : {}) }}>
      <div className="flex items-center justify-between" style={{ gap: 10, padding: "0 2px", marginBottom: lebih || gagal ? 0 : 8 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: t.text, lineHeight: 1.35 }}>Pesan tagihan</div>
        <div className="flex items-center" style={{ flex: "none", gap: 6, fontSize: 12.5, fontWeight: 500, color: t.text2 }}>
          <span aria-label="Panjang pesan">{angka(n)}/{angka(BATAS_LINK_WA)}</span>
          <svg width={18} height={18} viewBox="0 0 18 18" fill="none" strokeWidth={2.4} aria-hidden="true" data-cincin={lebih ? "merah" : dekat ? "kuning" : "netral"} style={{ flex: "none", transform: "rotate(-90deg)" }}>
            <circle cx={9} cy={9} r={7} stroke={t.border} />
            <circle cx={9} cy={9} r={7} stroke={warna} strokeLinecap="round" strokeDasharray={`${K * Math.min(1, n / BATAS_LINK_WA)} ${K}`} />
          </svg>
        </div>
      </div>
      {(lebih || gagal) && <div style={{ padding: "0 2px", marginBottom: 8, fontSize: 13.5, fontWeight: 500, lineHeight: 1.35, color: gagal ? t.error : t.text2 }}>{gagal ? "Gagal menyalin. Tekan Salin lagi." : "Di WA: tekan lama, pilih Tempel/Paste"}</div>}
      <div style={{ position: "relative", background: t.successBg, borderRadius: "14px 4px 14px 14px", padding: "10px 12px", ...(isiSisa ? { flex: 1, display: "flex" } : {}) }}>
        <textarea ref={ref} value={teks} onChange={(e) => onUbah(e.target.value)} onScroll={cek} rows={isiSisa ? 1 : 10} aria-label="Isi pesan"
          style={{ display: "block", width: "100%", fontSize: 16, color: t.text, background: "transparent", border: "none", padding: 0, outline: "none", fontFamily: "inherit", resize: "none", lineHeight: 1.5, boxSizing: "border-box" }} />
        {adaBawah && (
          <button onClick={() => ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: "smooth" })} aria-label="Lihat bawah pesan"
            style={{ position: "absolute", right: 4, bottom: 4, width: 44, height: 44, border: "none", padding: 0, background: "transparent", cursor: "pointer", display: "grid", placeItems: "center" }}>
            <span style={{ width: 34, height: 34, borderRadius: "50%", background: t.surface, color: t.text, display: "grid", placeItems: "center", boxShadow: "0 2px 8px rgba(60,48,20,.16)" }}><ArrowDown size={18} /></span>
          </button>
        )}
      </div>
    </div>
  );
}
