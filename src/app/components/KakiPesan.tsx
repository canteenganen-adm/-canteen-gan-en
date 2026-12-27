import { t } from "../../lib/theme";
import { BATAS_LINK_WA } from "../../lib/salin";

/** Kaki gelembung pesan tagihan: hitungan huruf + jam + cincin (gaya X/Twitter).
 *  Hijau = aman, langsung terisi di WhatsApp; kuning = hampir penuh; merah = lewat batas, harus disalin ke WA. */
export default function KakiPesan({ teks }: { teks: string }) {
  const n = teks.length;
  const sisa = BATAS_LINK_WA - n;
  const lebih = sisa < 0;
  const dekat = !lebih && sisa <= BATAS_LINK_WA * 0.1;
  const warna = lebih ? t.error : dekat ? t.chart[2] : t.success;
  const angka = (x: number) => x.toLocaleString("id-ID");
  const K = 2 * Math.PI * 7;
  return (
    <div className="flex items-center" style={{ gap: 6, fontSize: 12.5, fontWeight: 500, color: t.text2, marginTop: 4 }}>
      <span aria-label="Panjang pesan" style={{ marginRight: "auto" }}>{angka(n)}/{angka(BATAS_LINK_WA)} huruf{lebih ? ", salin ke WA" : dekat ? `, sisa ${angka(sisa)}` : ""}</span>
      {new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(".", ":")}
      <svg width={18} height={18} viewBox="0 0 18 18" fill="none" strokeWidth={2.4} aria-hidden="true" data-cincin={lebih ? "merah" : dekat ? "kuning" : "hijau"} style={{ flex: "none", transform: "rotate(-90deg)" }}>
        <circle cx={9} cy={9} r={7} stroke={t.borderStrong} />
        <circle cx={9} cy={9} r={7} stroke={warna} strokeLinecap="round" strokeDasharray={`${K * Math.min(1, n / BATAS_LINK_WA)} ${K}`} />
      </svg>
    </div>
  );
}
