import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { t } from "../../lib/theme";
import { rupiah, tglBulan } from "../../lib/format";

/** Tanggal pesanan yang ditagih: sampai 3 hari ditulis semua, lebih dari itu rentang + jumlah harinya ("Pesanan 1–23 Des · 18 hari"). */
function tulisHari(hari: string[]) {
  if (!hari.length) return "";
  const a = hari[0], z = hari[hari.length - 1];
  const satuBulan = a.slice(0, 7) === z.slice(0, 7);
  const tgl = (d: string) => String(Number(d.slice(8, 10)));
  if (hari.length <= 3) return `Pesanan ${satuBulan ? [...hari.slice(0, -1).map(tgl), tglBulan(z)].join(", ") : hari.map((d) => tglBulan(d)).join(", ")}`;
  return `Pesanan ${satuBulan ? `${tgl(a)}–${tglBulan(z)}` : `${tglBulan(a)} – ${tglBulan(z)}`} · ${hari.length} hari`;
}

/** Nama lengkap, lalu makin pendek per KATA utuh: "Acelynn Agatha Lie Wijayakusuma" → "Acelynn Agatha Lie…" → "Acelynn Agatha…" → "Acelynn…" */
const pilihanNama = (nama: string) => {
  const kata = nama.trim().split(/\s+/);
  return [nama, ...kata.slice(1).map((_, n) => `${kata.slice(0, kata.length - 1 - n).join(" ")}…`)];
};

/** Nama + kelas dalam SATU baris. Lengkap bila muat; bila tidak, kata terakhir diganti "…" sampai muat; tetap tidak muat = turun baris.
 *  Hanya tampilan kartu: pesan WhatsApp selalu memakai nama lengkap. */
function NamaMuat({ nama, kelas }: { nama: string; kelas: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [tampil, setTampil] = useState(nama);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let hidup = true;
    const ukur = () => {
      const c = document.createElement("canvas").getContext("2d");
      if (!hidup || !c) return;
      const huruf = getComputedStyle(el).fontFamily;
      const lebar = (x: string, px: number) => { c.font = `700 ${px}px ${huruf}`; return c.measureText(x).width; };
      const ruang = el.clientWidth - lebar(` ${kelas}`, 18) - 1;
      setTampil(pilihanNama(nama).find((x) => lebar(x, 18) <= ruang) ?? nama);
    };
    ukur();
    document.fonts?.ready.then(ukur);
    if (typeof ResizeObserver === "undefined") return () => { hidup = false; };
    const o = new ResizeObserver(ukur);
    o.observe(el);
    return () => { hidup = false; o.disconnect(); };
  }, [nama, kelas]);
  return (
    <span ref={ref} title={nama} data-nama style={{ display: "block", flex: 1, minWidth: 0, fontSize: 18, fontWeight: 700, letterSpacing: "-.01em", color: t.text }}>
      {tampil} <span style={{ fontSize: 15.5, letterSpacing: 0, color: t.text2, whiteSpace: "nowrap" }}>{kelas}</span>
    </span>
  );
}

/** Kartu tagihan gaya chat WA (dipakai Tagih sekaligus DAN tagih satu anak): satu baris per anak (nama, kelas, jumlahnya bila bersaudara), tanggal pesanan, kapsul − / + dan jumlah, lalu gelembung pesan.
 *  Mengisi sisa tinggi wadah. polos = tanpa kartu (lembar sudah putih). children = baris tambahan (tagihan sebelumnya, peringatan, sudah ditagih). */
export function KartuTagihan({ anak, hari, total, kapsul, pesan, polos, children }: { anak: { nama: string; kelas: string; total: number }[]; hari: string[]; total: number; kapsul?: ReactNode; pesan: ReactNode; polos?: boolean; children?: ReactNode }) {
  const sisi = polos ? 0 : 16;
  return (
    <div style={{ flex: "1 0 auto", display: "flex", flexDirection: "column", background: t.surface, borderRadius: polos ? 0 : 20, overflow: "hidden" }}>
      <div style={{ flex: "none", padding: `${polos ? 0 : 14}px ${sisi}px 12px` }}>
        {anak.map((a, n) => (
          <div key={n} className="flex items-baseline justify-between" style={{ gap: 10, marginTop: n ? 4 : 0, lineHeight: 1.35 }}>
            <NamaMuat nama={a.nama} kelas={a.kelas} />
            {anak.length > 1 && <span style={{ flex: "none", fontSize: 15.5, fontWeight: 600, color: t.text }}>{rupiah(a.total)}</span>}
          </div>
        ))}
        <div style={{ marginTop: 4, fontSize: 13, fontWeight: 500, lineHeight: 1.35, color: t.text2 }}>{tulisHari(hari)}</div>
        <div className="flex items-center justify-between" style={{ gap: 10, marginTop: 10, minHeight: 32 }}>
          <div className="flex items-center flex-wrap" style={{ flex: 1, minWidth: 0, columnGap: 8, rowGap: 8 }}>{kapsul}</div>
          <span style={{ flex: "none", fontSize: 24, fontWeight: 800, lineHeight: 1.35, letterSpacing: "-.02em", color: t.text }}>{rupiah(total)}</span>
        </div>
      </div>
      {children}
      <div style={{ flex: "1 0 auto", display: "flex", flexDirection: "column", padding: polos ? "0 10px 0 0" : "0 12px 12px" }}>{pesan}</div>
    </div>
  );
}

/** Kapsul "+ Alice" / "− Alice" (pemilik 27 Des: lebih suka plus minus daripada saklar atau titik). Sengaja lembut (28, latar bg, tulisan text2) supaya nama dan jumlah yang menonjol; daerah ketuk tetap 44. Tanpa nama = bulatan − / + saja. */
export function KapsulAnak({ nama, label, kurang, onClick }: { nama?: string; label: string; kurang?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} className="flex items-center"
      style={{ flex: "none", minWidth: 44, minHeight: 44, justifyContent: nama ? "flex-start" : "center", margin: nama ? "-8px 0" : "-8px", padding: 0, border: "none", background: "transparent", fontFamily: "inherit", cursor: "pointer" }}>
      <span className="flex items-center justify-center" style={{ gap: 4, height: 28, minWidth: 28, boxSizing: "border-box", padding: nama ? "0 10px 0 7px" : 0, borderRadius: 999, background: t.bg, color: t.text2, fontSize: 13.5, fontWeight: 500, lineHeight: 1.35, whiteSpace: "nowrap" }}>
        {kurang ? <Minus size={13} strokeWidth={2.2} /> : <Plus size={13} strokeWidth={2.2} />}{nama}
      </span>
    </button>
  );
}
