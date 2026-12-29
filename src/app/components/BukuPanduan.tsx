import { useState } from "react";
import { ChevronRight, Lightbulb } from "lucide-react";
import { BUKU_PANDUAN } from "../../lib/bukuPanduan";
import KepalaSub from "./KepalaSub";
import { NAMA_DAFTAR, SUDUT, t } from "../../lib/theme";

const Nomor = ({ n }: { n: number }) => <span style={{ flex: "none", display: "grid", placeItems: "center", width: 22, height: 22, borderRadius: 11, background: t.primary, color: t.onPrimary, fontSize: 13, fontWeight: 800, lineHeight: 1 }}>{n}</span>;

/** Buku Panduan seperti BUKU SEKOLAH (pemilik 29 Des): daftar isi, lalu SATU halaman = SATU topik: judul, satu kalimat, potongan gambar bernomor, catatan kaki.
 *  Ditolak: daftar buka-tutup, rel, slide bergerak, foto satu layar penuh, dan semua topik dalam satu gulungan ("terlalu sama, rame, bingung bacanya"). */
export default function BukuPanduan({ onTunjukkan, onTutup }: { onTunjukkan: () => void; onTutup: () => void }) {
  const [n, setN] = useState<number | null>(null);
  const buka = (x: number | null) => { setN(x); document.querySelectorAll("*").forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }); window.scrollTo(0, 0); };
  if (n === null) return (
    <>
      <KepalaSub judul="Buku Panduan" onBack={onTutup} />
      <div style={{ padding: "0 20px" }}>
        <div style={{ background: t.surface, borderRadius: SUDUT.kartu, padding: "4px 18px" }}>
          {BUKU_PANDUAN.map((bab, i) => (
            <button key={bab.judul} onClick={() => buka(i)} className="flex items-center" style={{ width: "100%", minHeight: 54, gap: 14, padding: 0, border: "none", borderTop: i ? `1px solid ${t.divider}` : "none", background: "transparent", color: t.text, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
              <span style={{ width: 18, fontSize: 16, color: t.text2 }}>{i + 1}</span><span style={{ flex: 1, ...NAMA_DAFTAR }}>{bab.judul}</span><ChevronRight size={18} color={t.text2} />
            </button>
          ))}
        </div>
        <button onClick={onTunjukkan} className="flex items-center justify-center" style={{ width: "100%", height: 50, gap: 9, marginTop: 14, border: "none", borderRadius: SUDUT.tombol, background: t.divider, color: t.text, fontFamily: "inherit", fontSize: 16, fontWeight: 600, cursor: "pointer" }}><Lightbulb size={19} />Tunjukkan di layar</button>
      </div>
    </>
  );
  const bab = BUKU_PANDUAN[n], lanjut = BUKU_PANDUAN[n + 1];
  return (
    <>
      <KepalaSub judul={bab.judul} onBack={() => buka(null)} />
      <div style={{ padding: "0 20px" }}>
        <p style={{ margin: "0 0 18px", fontSize: 16.5, lineHeight: 1.55 }}>{bab.isi}</p>
        {bab.gambar.map((g) => (
          <figure key={g.foto} style={{ margin: "0 0 28px" }}>
            <div style={{ position: "relative", aspectRatio: `390 / ${g.tinggi}`, borderRadius: SUDUT.tombol, boxShadow: `0 0 0 1px ${t.border}` }}>
              <img src={`/panduan/kasir/${g.foto}`} alt="" style={{ display: "block", width: "100%", height: "100%", borderRadius: SUDUT.tombol }} />
              {g.tanda.map((x, i) => <span key={i} aria-hidden style={{ position: "absolute", left: `${x.x}%`, top: `${x.y}%`, transform: "translate(-50%,-50%)", borderRadius: 13, boxShadow: "0 0 0 2px #fff, 0 1px 5px rgba(42,40,32,.4)", display: "grid" }}><Nomor n={i + 1} /></span>)}
            </div>
            <figcaption style={{ marginTop: 14 }}>
              {g.tanda.map((x, i) => <div key={i} className="flex" style={{ gap: 12, marginTop: i ? 10 : 0, fontSize: 16, lineHeight: 1.4 }}><Nomor n={i + 1} /><span style={{ flex: 1 }}>{x.teks}</span></div>)}
            </figcaption>
          </figure>
        ))}
        {lanjut && (
          <button onClick={() => buka(n + 1)} className="flex items-center justify-between" style={{ width: "100%", minHeight: 54, padding: "0 18px", border: "none", borderRadius: SUDUT.tombol, background: t.divider, color: t.text, fontFamily: "inherit", fontSize: 16, fontWeight: 600, textAlign: "left", cursor: "pointer" }}>{lanjut.judul}<ChevronRight size={20} /></button>
        )}
      </div>
    </>
  );
}
