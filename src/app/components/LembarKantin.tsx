import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { TombolTutup } from "./KepalaSub";
import { rupiah } from "../../lib/format";
import { KET_DAFTAR, SUDUT, t } from "../../lib/theme";
import { BULAN, type Ym } from "./KantinAtas";
import { fetchIsiMasa, type IsiMasa } from "../../lib/canteenApi";
import RodaTanggal, { type Pilihan } from "./RodaTanggal";
import { hitungTepat } from "../../lib/tepatWaktu";
import type { PickupSchedule } from "../../types";

/* Lembar bawah milik tab Kantin: Pilih bulan, Rincian. Latar OAT, kotak beige, terpilih kuning (pemilik 28 Des: "jangan putih"). */
const HALUS = "rgba(110,88,40,.10)";

/* Garis di atas = pegangan seperti iOS: tarik ke atas untuk melebarkan, ke bawah untuk menutup. Tombol x dan ketuk di luar tetap ada. */
export function Lembar({ judul, kepala, sub, onClose, children, kaki, tanpaJudul, z = 80 }: { /** mengganti tulisan judul di kepala (judul tetap dibaca pembaca layar) */ kepala?: React.ReactNode; /** Satu baris tepat di bawah judul, menempel (pemilik 29 Des: "gap untuk apa?"). */ sub?: React.ReactNode; /** judul hanya untuk pembaca layar (isinya sudah menulis judul sendiri) */ tanpaJudul?: boolean; judul: string; onClose: () => void; children: React.ReactNode; /** Selalu terlihat di bawah; hanya children yang bergulir. */ kaki?: React.ReactNode; z?: number }) {
  const kotakRef = useRef<HTMLDivElement>(null), tarik = useRef<{ y: number; h: number; d: number } | null>(null), asli = useRef(0);
  const [geser, setGeser] = useState(0), [tinggi, setTinggi] = useState<number | null>(null), [pegang, setPegang] = useState(false);
  const penuh = () => Math.round((kotakRef.current!.parentElement!.clientHeight) * 0.88);
  const mulai = (e: React.PointerEvent) => {
    if ((e.target as Element).closest("button")) return;
    const h = kotakRef.current!.offsetHeight; if (!asli.current) asli.current = h;
    tarik.current = { y: e.clientY, h, d: 0 }; setTinggi(h); setPegang(true); e.currentTarget.setPointerCapture(e.pointerId);
  };
  const jalan = (e: React.PointerEvent) => {
    const s = tarik.current; if (!s) return; s.d = e.clientY - s.y;
    const h = Math.min(penuh(), s.h - s.d); setTinggi(Math.max(asli.current, h)); setGeser(Math.max(0, asli.current - h));
  };
  const lepas = () => {
    const s = tarik.current; if (!s) return; tarik.current = null; setPegang(false);
    const lebar = s.h > asli.current + 4, turun = asli.current - (s.h - s.d);
    if (turun > 80) { setGeser(asli.current + 40); setTimeout(onClose, 220); return; }
    setGeser(0); setTinggi(s.d < -40 || (lebar && s.d < 40) ? penuh() : asli.current);
  };
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: z, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(47,42,36,.30)" }} />
      <div ref={kotakRef} role="dialog" aria-label={judul} style={{ position: "relative", display: "flex", flexDirection: "column", background: "#FAF6EE", borderRadius: `${SUDUT.lembar}px ${SUDUT.lembar}px 0 0`, maxWidth: 460, width: "100%", boxSizing: "border-box", margin: "0 auto", boxShadow: "0 -8px 30px rgba(47,42,36,.16)", maxHeight: "88dvh", overflow: "hidden", height: tinggi ?? "auto", transform: `translateY(${geser}px)`, transition: pegang ? "none" : "transform .25s ease-out, height .25s ease-out" }}>
        <div data-pegangan onPointerDown={mulai} onPointerMove={jalan} onPointerUp={lepas} onPointerCancel={lepas} style={{ flex: "none", touchAction: "none", cursor: "grab", userSelect: "none", padding: "9px 15px 10px 20px" }}>
          <div aria-hidden style={{ width: 40, height: 5, borderRadius: 3, background: "rgba(70,58,30,.28)", margin: "0 auto 5px", position: "relative", left: -2.5 }} />
          <div className="flex items-center justify-between"><div style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-.01em" }}>{kepala ?? (tanpaJudul ? null : judul)}</div><TombolTutup onClick={onClose} /></div>
          {sub && <div className="flex items-center justify-between" style={{ gap: 12, height: 24, marginTop: -4, paddingRight: 5, fontSize: 14, color: t.text2 }}>{sub}</div>}
        </div>
        <div className="hscroll" style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", paddingBottom: kaki ? 0 : "calc(24px + env(safe-area-inset-bottom))" }}>{children}</div>
        {kaki && <div style={{ flex: "none", padding: "0 20px calc(18px + env(safe-area-inset-bottom))" }}>{kaki}</div>}
      </div>
    </div>
  );
}

const kotak = (on: boolean, mati = false): React.CSSProperties => ({
  minHeight: 54, border: "none", borderRadius: SUDUT.tombol, fontFamily: "inherit", fontSize: 15.5, fontWeight: on ? 800 : 600, color: t.text,
  background: on ? t.primary : HALUS, opacity: mati ? 0.38 : 1, cursor: mati ? "default" : "pointer", padding: "0 6px",
});

export function PilihBulan({ ym, kini, awal, onPilih, onClose }: { ym: Ym; kini: Ym; awal: Ym; onPilih: (a: Ym) => void; onClose: () => void }) {
  const [th, setTh] = useState(ym.y);
  const tahun = Array.from({ length: kini.y - awal.y + 1 }, (_, i) => awal.y + i);
  return (
    <Lembar judul={tahun.length > 1 ? "Pilih bulan" : String(th)} onClose={onClose}>
      <div style={{ padding: "0 20px" }}>
        {tahun.length > 1 && (
          <div style={{ display: "flex", gap: 8, overflowX: "auto", marginBottom: 12 }}>
            {tahun.map((x) => <button key={x} onClick={() => setTh(x)} aria-pressed={x === th} style={{ ...kotak(false), flex: "none", minHeight: 46, padding: "0 22px", background: x === th ? "#DCD1BC" : "transparent", fontWeight: x === th ? 800 : 600 }}>{x}</button>)}
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
          {BULAN.map((b, m) => {
            const v = th * 12 + m, mati = v > kini.y * 12 + kini.m || v < awal.y * 12 + awal.m, on = th === ym.y && m === ym.m;
            return <button key={b} disabled={mati} aria-pressed={on} aria-label={`${b} ${th}`} onClick={() => { onPilih({ y: th, m }); onClose(); }} style={kotak(on, mati)}>{b.slice(0, 3)}</button>;
          })}
        </div>
      </div>
    </Lembar>
  );
}

/** Kertas struk: gerigi bawah dan garis putus, dipakai struk transaksi. */
export const GERIGI = "conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/16px 100%";
/** Sama, tetapi menempel di atas dan tidak berulang ke bawah, supaya panjang kertasnya bisa digerakkan (kelas kantin-keluar). */
const GERIGI_ATAS = GERIGI.replace("50%/16px 100%", "50% 0/16px 100% repeat-x");
export const PUTUS: React.CSSProperties = { borderTop: `1.5px dashed ${t.borderStrong}`, margin: "14px 0" };

/** Satu baris struk: nama, keterangan abu di sebelahnya, angka rata kanan. */
const Baris = ({ nama, ket, nilai }: { nama: string; ket?: string; nilai: string }) => (
  <div aria-label={nama} className="flex justify-between" style={{ gap: 10, fontSize: 15.5, lineHeight: "27px", whiteSpace: "nowrap" }}><span>{nama}{ket && <span style={{ color: t.text2 }}> · {ket}</span>}</span><span style={{ fontWeight: 600 }}>{nilai}</span></div>
);
/** "3/4"; "-" = belum ada datanya, "…" = masih dimuat */
const per = (n: number | null | undefined, semua: number | undefined) => (semua === undefined ? "…" : n == null || !semua ? "-" : `${n}/${semua}`);
const dua = (n: number) => String(n).padStart(2, "0");

/** Rincian = STRUK KANTIN (pemilik 29 Des, versi akhir; "kurang kreatif", "per hari/bulan?"): RODA tanggal seperti timer di atas, lalu kertas struk berisi uang masuk, yang belum bayar (jumlah ORANG, tanpa nama), dan performa sebagai "8/9" (Pelanggan kembali = 回购率).
 *  SEMUA angka ikut tanggal yang dipilih, tidak ada yang diam-diam per bulan. Roda diputar = struk baru tercetak. Pemilik 1 Jan: sudah/belum dibayar dan Pre-order/Penjualan ditulis berapa ORANG. Ditolak: lingkaran, batang, garis, persen, kisi dua kolom, kalender, "paling ramai", nama orang, "kalau semua lunas", karakter (mangkuk, teratai, panda), panah pindah bulan. */
export function RincianBulan({ ym, kini, awal, jadwal, ambilBawaan, onClose }: { ym: Ym; kini: Ym; awal: Ym; jadwal: PickupSchedule[]; ambilBawaan: string; onClose: () => void }) {
  const berjalan = ym.y === kini.y && ym.m === kini.m;
  const [pilih, setPilih] = useState<Pilihan>({ d: berjalan ? new Date(Date.now() + 7 * 3_600_000).getUTCDate() : null, m: ym.m, y: ym.y });
  const [gagal, setGagal] = useState(false), [coba, setCoba] = useState(0);
  const [uang, setUang] = useState<Record<string, IsiMasa>>({});
  const [sibuk, setSibuk] = useState<"pdf" | "xlsx" | null>(null), [galat, setGalat] = useState(false);

  const { d, m, y } = pilih, akhirBulan = dua(new Date(Date.UTC(y, (m ?? 0) + 1, 0)).getUTCDate());
  const [a, b] = m == null ? [`${y}-01-01`, `${y}-12-31`] : d ? [`${y}-${dua(m + 1)}-${dua(d)}`, `${y}-${dua(m + 1)}-${dua(d)}`] : [`${y}-${dua(m + 1)}-01`, `${y}-${dua(m + 1)}-${akhirBulan}`];
  const kunci = `${a}|${b}`, u = uang[kunci];
  /* Ditunda sebentar supaya roda yang diputar jauh tidak mengambil semua tanggal di antaranya */
  useEffect(() => {
    if (u) return;
    let batal = false;
    const id = setTimeout(() => fetchIsiMasa(a, b).then((x) => { if (!batal) setUang((p) => ({ ...p, [kunci]: x })); }).catch(() => { if (!batal) setGagal(true); }), 200);
    return () => { batal = true; clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci, coba]);
  /* Selama masa baru dimuat, struk lama tetap di tempat (redup) supaya tidak berkedip */
  const terakhir = useRef<IsiMasa | null>(null); if (u) terakhir.current = u;
  const x = u ?? terakhir.current, org = (n: number | undefined) => (n == null ? "…" : `${n} orang`);
  const tepat = x && hitungTepat(x.kemas, jadwal, ambilBawaan);
  const unduhYm: Ym = { y, m: m ?? ym.m };
  const unduh = async (jenis: "pdf" | "xlsx") => {
    if (sibuk) return;
    setSibuk(jenis); setGalat(false);
    try { const m = await import("../../lib/unduhLaporan"); await (jenis === "pdf" ? m.unduhPdfBulan : m.unduhExcelBulan)(unduhYm.y, unduhYm.m, jadwal, ambilBawaan); } catch { setGalat(true); }
    setSibuk(null);
  };
  return (
    <Lembar judul="Rincian" onClose={onClose} kaki={
      <>
        <div className="flex items-center justify-between" style={{ gap: 8, paddingTop: 14 }}>
          <span className="flex items-center" style={{ flex: 1, gap: 7, fontSize: 15, fontWeight: 600, whiteSpace: "nowrap" }}><Download size={17} />Laporan {BULAN[unduhYm.m].slice(0, 3)} {unduhYm.y}</span>
          {(["pdf", "xlsx"] as const).map((j) => (
            <button key={j} onClick={() => unduh(j)} disabled={!!sibuk} aria-label={j === "pdf" ? "Unduh PDF" : "Unduh Excel"}
              style={{ flex: "none", width: 72, height: 44, padding: 0, border: "none", borderRadius: SUDUT.tombol, background: t.primary, fontFamily: "inherit", fontSize: 15.5, fontWeight: 700, color: t.onPrimary, cursor: "pointer", opacity: sibuk && sibuk !== j ? 0.4 : 1 }}>
              {sibuk === j ? "…" : j === "pdf" ? "PDF" : "Excel"}
            </button>
          ))}
        </div>
        {galat && <div role="alert" style={{ paddingTop: 10, fontSize: 15, color: t.error }}>Gagal. Periksa koneksi lalu coba lagi.</div>}
      </>
    }>
      <div style={{ padding: "0 20px" }}>
        {gagal && (
          <div className="flex items-center justify-between" style={{ fontSize: 16, color: t.error }}>Gagal memuat.
            <button onClick={() => { setGagal(false); setCoba((x) => x + 1); }} style={{ minHeight: 44, padding: 0, border: "none", background: "transparent", fontFamily: "inherit", fontSize: 16, fontWeight: 700, color: t.text, cursor: "pointer" }}>Coba lagi</button>
          </div>
        )}
        <div style={{ marginBottom: 12 }}><RodaTanggal nilai={pilih} awal={awal.y} akhir={kini.y} onGanti={(p) => { setGagal(false); setPilih(p); }} /></div>
        <div style={{ filter: "drop-shadow(0 2px 7px rgba(80,60,20,.10))", overflow: "hidden", padding: "0 8px 8px" }}>
          <div aria-hidden style={{ position: "relative", zIndex: 1, height: 7, margin: "0 -8px", borderRadius: 4, background: "#D3C8B2" }} />
          <div data-struk key={u ? kunci : "muat"} className={u ? "kantin-keluar" : undefined} style={{ background: t.surface, marginTop: -4, padding: "14px 18px 20px", WebkitMask: GERIGI_ATAS, mask: GERIGI_ATAS, opacity: u ? 1 : 0.55 }}>
            <div aria-label="Uang masuk" style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-.025em", lineHeight: "40px" }}>{x ? rupiah(x.po + x.pj) : "…"}</div>
            <Baris nama="Sudah dibayar" nilai={org(x?.orangLunas)} /><Baris nama="Belum dibayar" ket={x?.orangUtang ? rupiah(x.belumDitagih + x.ditagih) : ""} nilai={org(x?.orangUtang)} />
            <div style={{ ...PUTUS, margin: "9px 0" }} />
            <Baris nama="Pre-order" ket={x?.semuaPo ? rupiah(x.semuaPo) : ""} nilai={org(x?.orangPo)} /><Baris nama="Penjualan" ket={x?.semuaPj ? rupiah(x.semuaPj) : ""} nilai={org(x?.orangPj)} />
            <div style={{ ...PUTUS, margin: "9px 0" }} />
            <Baris nama="Dikemas tepat waktu" nilai={per(tepat?.[0], tepat?.[1])} /><Baris nama="Pelanggan kembali" nilai={per(x?.pernah, x?.orang)} />
          </div>
        </div>
      </div>
    </Lembar>
  );
}
