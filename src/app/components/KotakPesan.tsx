import { useEffect, useRef, useState } from "react";
import { t } from "../../lib/theme";
import { BATAS_LINK_WA } from "../../lib/salin";

/** Gelembung pesan gaya chat WA (bisa diedit), mengisi sisa tinggi wadah; hanya isinya yang bergulir.
 *  Baris di bawah gelembung DIAM: hitungan huruf + cincin (netral = aman, kuning = hampir penuh, merah = lewat batas + saran salin).
 *  Batang gulir digambar SENDIRI dan selalu tampil: bisa DIGERET; bawaan iPhone putih dan menghilang (pemilik: "not visible"). Panah bulat ditolak. */
export default function KotakPesan({ teks, onUbah, gagal = false }: { teks: string; onUbah: (v: string) => void; gagal?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  /** Batang gulir: letak dan tinggi dalam persen; null = semua tulisan muat. */
  const [batang, setBatang] = useState<{ atas: number; tinggi: number } | null>(null);
  const geret = useRef<{ y: number; awal: number; kali: number } | null>(null);
  const [digeret, setDigeret] = useState(false);
  const lepas = () => { geret.current = null; setDigeret(false); };
  const cek = () => {
    const e = ref.current;
    if (!e) return;
    const sisa = e.scrollHeight - e.clientHeight;
    if (sisa <= 4) { setBatang(null); return; }
    const tinggi = Math.max(12, (e.clientHeight / e.scrollHeight) * 100);
    setBatang({ tinggi, atas: Math.min(1, Math.max(0, e.scrollTop / sisa)) * (100 - tinggi) });
  };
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
      <div style={{ flex: 1, position: "relative", display: "flex", padding: "12px 14px", background: t.successBg, borderRadius: 16 }}>
        {/* Buntut gelembung di kanan bawah, seperti pesan terkirim di WhatsApp iPhone. */}
        <svg aria-hidden="true" data-buntut width={28} height={22} viewBox="0 0 28 22" style={{ position: "absolute", right: -10, bottom: -2, pointerEvents: "none" }}><path d="M18 0V7C18 12.5 20.8 17 27 19.7C21.5 21.2 16.6 20.2 13.6 17.6C10.5 19.4 6.5 20 2 20V0Z" fill={t.successBg} /></svg>
        <style>{".pesan-gulir{scrollbar-width:none}.pesan-gulir::-webkit-scrollbar{display:none}"}</style>
        <textarea ref={ref} className="pesan-gulir" value={teks} onChange={(e) => onUbah(e.target.value)} onScroll={cek} rows={1} aria-label="Isi pesan"
          style={{ display: "block", width: "100%", fontSize: 16, color: t.text, background: "transparent", border: "none", padding: 0, outline: "none", fontFamily: "inherit", resize: "none", lineHeight: 1.5, boxSizing: "border-box" }} />
        {batang && (
          <div aria-hidden="true" data-batang style={{ position: "absolute", right: 0, top: 14, bottom: 14, width: 26, pointerEvents: "none" }}>
            {/* Daerah geret 26 px (lebih lebar dari batangnya); di luar batang, sentuhan tetap ke tulisan. */}
            <div style={{ position: "absolute", right: 0, width: 26, top: `${batang.atas}%`, height: `${batang.tinggi}%`, pointerEvents: "auto", touchAction: "none", cursor: "grab" }}
              onPointerDown={(ev) => {
                const e = ref.current, jalur = ev.currentTarget.parentElement;
                if (!e || !jalur) return;
                ev.preventDefault();
                ev.currentTarget.setPointerCapture(ev.pointerId);
                const ruang = jalur.clientHeight - ev.currentTarget.clientHeight;
                geret.current = { y: ev.clientY, awal: e.scrollTop, kali: ruang > 0 ? (e.scrollHeight - e.clientHeight) / ruang : 0 };
                setDigeret(true);
              }}
              onPointerMove={(ev) => { const g = geret.current; if (g && ref.current) ref.current.scrollTop = g.awal + (ev.clientY - g.y) * g.kali; }}
              onPointerUp={lepas} onPointerCancel={lepas}>
              <div style={{ position: "absolute", right: digeret ? 4 : 5, top: 0, bottom: 0, width: digeret ? 6 : 4, borderRadius: 3, background: "#8A8579" }} />
            </div>
          </div>
        )}
      </div>
      {/* Di LUAR hijau, satu baris, diam: saran (kiri) dan hitungan (kanan). */}
      <div className="flex items-center justify-between" style={{ flex: "none", gap: 5, padding: "8px 2px 0", fontSize: 12.5, fontWeight: 500, lineHeight: 1.35, color: t.text2 }}>
        <span data-panjang={lebih ? "" : undefined} style={{ minWidth: 0, fontSize: 14, color: gagal ? t.error : t.text }}>{gagal ? "Gagal menyalin. Tekan Salin lagi." : lebih ? <><b style={{ fontWeight: 700 }}>Teks terlalu panjang.</b><br />Salin dulu, lalu tempel di WA.</> : ""}</span>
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
