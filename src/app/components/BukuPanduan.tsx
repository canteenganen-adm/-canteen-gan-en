import { Lightbulb } from "lucide-react";
import { BUKU_PANDUAN } from "../../lib/bukuPanduan";
import { SUDUT, t } from "../../lib/theme";

const Nomor = ({ n }: { n: number }) => <span style={{ display: "inline-grid", placeItems: "center", width: 21, height: 21, borderRadius: 11, background: t.primary, color: t.onPrimary, fontSize: 13, fontWeight: 800, lineHeight: 1 }}>{n}</span>;

/** Buku Panduan seperti BUKU SEKOLAH (pemilik 29 Des): judul bab, penjelasan, POTONGAN gambar layar bernomor, lalu catatan kaki. Satu halaman digulir ke bawah.
 *  Ditolak: daftar buka-tutup, rel, slide bergerak, foto satu layar penuh. */
export default function BukuPanduan({ onTunjukkan }: { onTunjukkan: () => void }) {
  let no = 0;
  return (
    <div style={{ padding: "0 20px" }}>
      <button onClick={onTunjukkan} className="flex items-center justify-center" style={{ width: "100%", height: 50, gap: 9, margin: "0 0 24px", border: "none", borderRadius: SUDUT.tombol, background: t.primary, color: t.onPrimary, fontFamily: "inherit", fontSize: 16, fontWeight: 700, cursor: "pointer" }}><Lightbulb size={19} />Tunjukkan di layar</button>
      {BUKU_PANDUAN.map((bab, i) => (
        <section key={bab.judul} style={{ marginBottom: 34 }}>
          <h2 style={{ margin: "0 0 6px", fontSize: 19, fontWeight: 700, letterSpacing: "-.01em", lineHeight: 1.35 }}>{i + 1}. {bab.judul}</h2>
          <p style={{ margin: "0 0 14px", fontSize: 16, lineHeight: 1.6 }}>{bab.isi}</p>
          {bab.gambar.map((g) => {
            no++;
            return (
              <figure key={g.foto} style={{ margin: "0 0 18px" }}>
                <div style={{ position: "relative", aspectRatio: `390 / ${g.tinggi}`, borderRadius: SUDUT.tombol, boxShadow: `0 0 0 1px ${t.border}` }}>
                  <img src={`/panduan/kasir/${g.foto}`} alt="" loading="lazy" style={{ display: "block", width: "100%", height: "100%", borderRadius: SUDUT.tombol }} />
                  {g.tanda.map((x, n) => <span key={n} aria-hidden style={{ position: "absolute", left: `${x.x}%`, top: `${x.y}%`, transform: "translate(-50%,-50%)", borderRadius: 13, boxShadow: "0 0 0 2px #fff, 0 1px 5px rgba(42,40,32,.4)", display: "grid" }}><Nomor n={n + 1} /></span>)}
                </div>
                <figcaption style={{ marginTop: 10, fontSize: 14, lineHeight: 1.45, color: t.text2 }}>
                  <div style={{ fontWeight: 600 }}>Gambar {no}. {g.nama}</div>
                  {g.tanda.map((x, n) => <div key={n} className="flex" style={{ gap: 8, marginTop: 5 }}><Nomor n={n + 1} /><span style={{ flex: 1 }}>{x.teks}</span></div>)}
                </figcaption>
              </figure>
            );
          })}
        </section>
      ))}
    </div>
  );
}
