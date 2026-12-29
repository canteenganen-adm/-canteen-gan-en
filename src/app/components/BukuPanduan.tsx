import { Lightbulb } from "lucide-react";
import { BUKU_PANDUAN } from "../../lib/bukuPanduan";
import KepalaSub from "./KepalaSub";
import { SUDUT, t } from "../../lib/theme";

/** Buku Panduan (pemilik 29 Des, paling akhir): SATU halaman digulir. Tiap topik satu kartu: judul, kalimat pendek, SATU potongan gambar; paling banyak satu lingkaran penunjuk.
 *  Ditolak: daftar isi lalu pindah halaman ("terlalu rumit"), nomor 1-2-3 di gambar ("confusing"), daftar buka-tutup, rel, slide bergerak, foto satu layar penuh. */
export default function BukuPanduan({ onTunjukkan, onTutup }: { onTunjukkan: () => void; onTutup: () => void }) {
  return (
    <>
      <KepalaSub judul="Buku Panduan" onBack={onTutup} />
      <div style={{ padding: "0 20px" }}>
        {BUKU_PANDUAN.map((bab) => (
          <section key={bab.judul} style={{ marginBottom: 14, padding: 18, borderRadius: SUDUT.kartu, background: t.surface }}>
            <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 700, lineHeight: 1.35 }}>{bab.judul}</h2>
            <p style={{ margin: "0 0 14px", fontSize: 16, lineHeight: 1.5, color: t.text2 }}>{bab.isi}</p>
            <div style={{ position: "relative", overflow: "hidden", aspectRatio: `${bab.lebar} / ${bab.tinggi}`, borderRadius: SUDUT.tombol, background: t.bg }}>
              <img src={`/panduan/kasir/${bab.foto}`} alt="" loading="lazy" style={{ display: "block", width: "100%", height: "100%" }} />
              {bab.tunjuk && <span aria-hidden style={{ position: "absolute", left: `${bab.tunjuk[0]}%`, top: `${bab.tunjuk[1]}%`, width: `${bab.tunjuk[2]}%`, height: `${bab.tunjuk[3]}%`, boxSizing: "border-box", border: `2.5px solid ${t.text}`, borderRadius: 14 }} />}
            </div>
          </section>
        ))}
        <button onClick={onTunjukkan} className="flex items-center justify-center" style={{ width: "100%", height: 50, gap: 9, border: "none", borderRadius: SUDUT.tombol, background: t.divider, color: t.text, fontFamily: "inherit", fontSize: 16, fontWeight: 600, cursor: "pointer" }}><Lightbulb size={19} />Tunjukkan di layar</button>
      </div>
    </>
  );
}
