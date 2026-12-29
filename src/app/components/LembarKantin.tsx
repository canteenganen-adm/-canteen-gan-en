import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { TombolTutup } from "./KepalaSub";
import KalenderUang from "./KalenderUang";
import { rupiah } from "../../lib/format";
import { KET_DAFTAR, SUDUT, t } from "../../lib/theme";
import { BULAN, type Ym } from "./KantinAtas";
import type { RingkasBulan } from "../../lib/canteenApi";
import type { IsiBulan } from "../../lib/unduhLaporan";

/* Lembar bawah milik tab Kantin: Pilih bulan, Rincian per hari. Latar OAT, kotak beige, terpilih kuning (pemilik 28 Des: "jangan putih"). */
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
        <div style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", paddingBottom: kaki ? 0 : "calc(24px + env(safe-area-inset-bottom))" }}>{children}</div>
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
export const PUTUS: React.CSSProperties = { borderTop: `1.5px dashed ${t.borderStrong}`, margin: "14px 0" };

const BULAT: React.CSSProperties = { width: 36, height: 36, borderRadius: 12, background: HALUS, display: "grid", placeItems: "center" };

type Baris = { k: string; nama: string; ket?: string; kanan: string; warna?: string };
/** Satu baris ringkas; diketuk = daftar lengkapnya terbuka di tempat. */
function Bagian({ judul, nilai, ket, warna, isi, garis }: { judul: string; nilai: string; ket?: string; warna?: string; isi: Baris[]; garis?: boolean }) {
  const [buka, setBuka] = useState(false), ada = isi.length > 0;
  return (
    <section aria-label={judul} style={{ borderTop: garis ? `1px solid ${t.divider}` : "none" }}>
      <button onClick={() => setBuka(!buka)} disabled={!ada} aria-expanded={buka} className="flex items-center" style={{ width: "100%", minHeight: 54, gap: 10, padding: "4px 0", border: "none", background: "transparent", fontFamily: "inherit", fontSize: 16, lineHeight: 1.35, color: t.text, textAlign: "left", cursor: ada ? "pointer" : "default" }}>
        <span style={{ flex: "none", color: t.text2 }}>{judul}</span>
        <span style={{ flex: 1, minWidth: 0, textAlign: "right", fontWeight: 700, color: warna }}>{nilai}{ket && <span style={{ display: "block", ...KET_DAFTAR, color: t.text2 }}>{ket}</span>}</span>
        {ada && <ChevronRight size={18} color={t.text2} style={{ flex: "none", transform: buka ? "rotate(90deg)" : "none", transition: "transform .15s" }} />}
      </button>
      {buka && <div style={{ padding: "0 0 10px" }}>{isi.map((b) => (
        <div key={b.k} className="flex items-center justify-between" style={{ gap: 14, minHeight: 40, fontSize: 16, lineHeight: 1.35 }}>
          <span style={{ minWidth: 0 }}>{b.nama}{b.ket && <span style={{ color: t.text2 }}> {b.ket}</span>}</span><span style={{ flex: "none", fontWeight: 600, color: b.warna ?? t.text }}>{b.kanan}</span>
        </div>
      ))}</div>}
    </section>
  );
}

/** Rincian satu bulan (pemilik 29 Des): hanya yang BELUM ada di kartu uang — uang per hari (`KalenderUang`), Paling laku, Belum bayar (diketuk = daftarnya) — lalu "Unduh laporan" → PDF / Excel.
 *  Total bulan, Pre-order, Penjualan sebulan TIDAK diulang di sini. Ditolak: rel empat bagian, satu kertas panjang, batang, cerita, empat pintu, titik-titik, kalender sobek, poster + kalender ("bertabrakan"). */
export function RincianBulan({ ym, kini, awal, data, onYm, onClose }: { ym: Ym; kini: Ym; awal: Ym; data: RingkasBulan | null; onYm: (a: Ym) => void; onClose: () => void }) {
  const [isi, setIsi] = useState<Record<string, IsiBulan>>({}), [gagal, setGagal] = useState(false), [coba, setCoba] = useState(0);
  const [sibuk, setSibuk] = useState<"pdf" | "xlsx" | null>(null), [galat, setGalat] = useState(false), [pilihUnduh, setPilihUnduh] = useState(false);
  const kunci = `${ym.y}-${ym.m}`, d = isi[kunci];
  /* Transaksi sebulan diambil sekali per bulan selama lembar terbuka; ditunda sebentar supaya panah yang ditekan cepat tidak mengambil semua bulan (hemat kuota) */
  useEffect(() => {
    if (d) return;
    let batal = false; setGagal(false);
    const id = setTimeout(() => import("../../lib/unduhLaporan").then((m) => m.isiBulan(ym.y, ym.m)).then((x) => { if (!batal) setIsi((p) => ({ ...p, [kunci]: x })); }).catch(() => { if (!batal) setGagal(true); }), 350);
    return () => { batal = true; clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci, coba]);
  const unduh = async (jenis: "pdf" | "xlsx") => {
    if (sibuk) return;
    setSibuk(jenis); setGalat(false);
    try { const m = await import("../../lib/unduhLaporan"); await (jenis === "pdf" ? m.unduhPdfBulan : m.unduhExcelBulan)(ym.y, ym.m); } catch { setGalat(true); }
    setSibuk(null);
  };
  const geser = (n: number): Ym => { const v = ym.y * 12 + ym.m + n; return { y: Math.floor(v / 12), m: v % 12 }; };
  const no = (a: Ym) => a.y * 12 + a.m, bisaMundur = no(ym) > no(awal), bisaMaju = no(ym) < no(kini);
  const panah = (bisa: boolean): React.CSSProperties => ({ flex: "none", width: 44, height: 44, border: "none", background: "transparent", color: t.text, display: "grid", placeItems: "center", padding: 0, cursor: bisa ? "pointer" : "default", opacity: bisa ? 1 : 0.25 });
  const belum = d?.orang.filter((o) => o.belum > 0).sort((a, b) => b.belum - a.belum), angka = (n: number) => rupiah(n).replace(/^Rp\s?/, "");
  const hari = (data?.hari ?? []).map((h) => ({ ...h, total: h.po + h.pj })).filter((h) => h.total > 0).sort((a, b) => a.tgl.localeCompare(b.tgl));
  return (
    <Lembar judul="Rincian" kepala={
      /* Panah mengapit nama bulan; lebar tengah tetap, jadi panah tidak bergeser saat bulan berganti */
      <div className="flex items-center" style={{ height: 40, marginLeft: -4, whiteSpace: "nowrap" }}>
        <button aria-label="Bulan sebelumnya" disabled={!bisaMundur} onClick={() => onYm(geser(-1))} style={panah(bisaMundur)}><span style={BULAT}><ChevronLeft size={21} /></span></button>
        <span style={{ minWidth: 148, textAlign: "center" }}>{BULAN[ym.m]} {ym.y}</span>
        <button aria-label="Bulan berikutnya" disabled={!bisaMaju} onClick={() => onYm(geser(1))} style={panah(bisaMaju)}><span style={BULAT}><ChevronRight size={21} /></span></button>
      </div>
    } sub={<span>{!d ? "…" : d.persen == null ? "Uang masuk per hari" : d.persen === 0 ? `Sama dengan ${d.banding}` : `${d.persen > 0 ? "Naik" : "Turun"} ${Math.abs(d.persen)}% dibanding ${d.banding}`}</span>} onClose={onClose} kaki={
      <>
        <div className="flex" style={{ gap: 10, paddingTop: 12 }}>
          {!pilihUnduh ? (
            <button onClick={() => setPilihUnduh(true)} className="flex items-center justify-center" style={{ flex: 1, height: 48, gap: 8, border: "none", borderRadius: SUDUT.tombol, background: HALUS, fontFamily: "inherit", fontSize: 16, fontWeight: 600, color: t.text, cursor: "pointer" }}><Download size={18} />Unduh laporan</button>
          ) : (["pdf", "xlsx"] as const).map((j) => (
            <button key={j} onClick={() => unduh(j)} disabled={!!sibuk} aria-label={j === "pdf" ? "Unduh PDF" : "Unduh Excel"}
              style={{ flex: 1, height: 48, border: "none", borderRadius: SUDUT.tombol, background: t.primary, fontFamily: "inherit", fontSize: 16, fontWeight: 700, color: t.text, cursor: "pointer", opacity: sibuk && sibuk !== j ? 0.4 : 1 }}>
              {sibuk === j ? "Membuat…" : j === "pdf" ? "PDF" : "Excel"}
            </button>
          ))}
        </div>
        {galat && <div role="alert" style={{ paddingTop: 10, fontSize: 15, color: t.error }}>Gagal. Periksa koneksi lalu coba lagi.</div>}
      </>
    }>
      <div style={{ padding: "0 20px" }}>
        {hari.length > 0 && <KalenderUang key={kunci} y={ym.y} m={ym.m} hari={hari} namaBulan={BULAN[ym.m]} />}
        {data && !hari.length && <div style={{ padding: "40px 0", textAlign: "center", fontSize: 15.5, color: t.text2 }}>Belum ada uang masuk.</div>}
        {gagal && !d ? (
          <div className="flex items-center justify-between" style={{ fontSize: 15, color: t.error }}>Gagal memuat.
            <button onClick={() => setCoba((n) => n + 1)} style={{ minHeight: 44, padding: 0, border: "none", background: "transparent", fontFamily: "inherit", fontSize: 15, fontWeight: 700, color: t.text, cursor: "pointer" }}>Coba lagi</button>
          </div>
        ) : (
          <div style={{ background: t.surface, borderRadius: SUDUT.kartu, padding: "0 18px" }}>
            <Bagian key={`m${kunci}`} judul="Paling laku" nilai={!d ? "…" : d.menu[0]?.nama ?? "-"} ket={d?.menu[0] && `${d.menu[0].qty} porsi`} isi={d?.menu.map((m) => ({ k: m.nama, nama: m.nama, kanan: `${m.qty} porsi` })) ?? []} />
            <Bagian key={`b${kunci}`} garis judul="Belum bayar" nilai={!belum || !data ? "…" : belum.length ? rupiah(data.belum) : "Tidak ada"} ket={belum?.length ? `${belum.length} orang` : undefined} warna={belum?.length ? t.error : undefined}
              isi={belum?.map((o) => ({ k: `${o.nama}|${o.kelas}`, nama: o.nama, ket: o.kelas.replace(/^(SD|SMP|SMA) (?=\d)/, ""), kanan: angka(o.belum), warna: t.error })) ?? []} />
          </div>
        )}
      </div>
    </Lembar>
  );
}
