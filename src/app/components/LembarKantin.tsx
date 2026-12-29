import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { TombolTutup } from "./KepalaSub";
import KalenderSobek from "./KalenderSobek";
import { rupiah } from "../../lib/format";
import { SUDUT, t } from "../../lib/theme";
import { BULAN, type Ym } from "./KantinAtas";
import type { RingkasBulan } from "../../lib/canteenApi";
import type { IsiBulan } from "../../lib/unduhLaporan";

/* Lembar bawah milik tab Kantin: Pilih bulan, Rincian per hari. Latar OAT, kotak beige, terpilih kuning (pemilik 28 Des: "jangan putih"). */
const HALUS = "rgba(110,88,40,.10)";

/* Garis di atas = pegangan seperti iOS: tarik ke atas untuk melebarkan, ke bawah untuk menutup. Tombol x dan ketuk di luar tetap ada. */
export function Lembar({ judul, sub, onClose, children, kaki, tanpaJudul, z = 80 }: { /** Satu baris tepat di bawah judul, menempel (pemilik 29 Des: "gap untuk apa?"). */ sub?: React.ReactNode; /** judul hanya untuk pembaca layar (isinya sudah menulis judul sendiri) */ tanpaJudul?: boolean; judul: string; onClose: () => void; children: React.ReactNode; /** Selalu terlihat di bawah; hanya children yang bergulir. */ kaki?: React.ReactNode; z?: number }) {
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
          <div className="flex items-center justify-between"><div style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-.01em" }}>{tanpaJudul ? null : judul}</div><TombolTutup onClick={onClose} /></div>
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

/** "4,6 juta" / "612 ribu": angka poster; angka pasnya selalu tertulis di bawahnya. */
const singkat = (n: number): [string, string] => (n >= 1e6 ? [(Math.floor(n / 1e5) / 10).toFixed(1).replace(".", ",").replace(",0", ""), "juta"] : n >= 1000 ? [String(Math.floor(n / 1000)), "ribu"] : [String(n), ""]);

/** Rincian satu bulan = POSTER + KALENDER SOBEK (pemilik 29 Des: gabungan G dan I, tanpa titik-titik). Preview singkat saja; yang lengkap ada di PDF dan Excel.
 *  Ditolak: rel empat bagian, satu kertas panjang, batang, cerita, empat pintu, titik-titik kalender. Angka bulan lain TIDAK ditulis (tinggal tekan panah). */
export function RincianBulan({ ym, kini, awal, data, onYm, onClose }: { ym: Ym; kini: Ym; awal: Ym; data: RingkasBulan | null; onYm: (a: Ym) => void; onClose: () => void }) {
  const [isi, setIsi] = useState<Record<string, IsiBulan>>({}), [gagal, setGagal] = useState(false), [coba, setCoba] = useState(0);
  const [sibuk, setSibuk] = useState<"pdf" | "xlsx" | null>(null), [galat, setGalat] = useState(false);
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
  const nBelum = d?.orang.filter((o) => o.belum > 0).length ?? 0, masuk = data ? data.po + data.pj : 0, [besar, satuan] = data ? singkat(masuk) : ["…", ""];
  const hari = (data?.hari ?? []).map((h) => ({ tgl: h.tgl, total: h.po + h.pj })).filter((h) => h.total > 0).sort((a, b) => a.tgl.localeCompare(b.tgl)), ramai = hari.reduce<(typeof hari)[number] | null>((a, h) => (!a || h.total > a.total ? h : a), null);
  return (
    <Lembar judul="Rincian" onClose={onClose} kaki={
      <>
        <div className="flex" style={{ gap: 10, paddingTop: 12 }}>
          {(["pdf", "xlsx"] as const).map((j) => (
            <button key={j} onClick={() => unduh(j)} disabled={!!sibuk} aria-label={j === "pdf" ? "Unduh PDF" : "Unduh Excel"} className="flex items-center justify-center"
              style={{ flex: 1, height: 48, gap: 8, border: "none", borderRadius: SUDUT.tombol, background: HALUS, fontFamily: "inherit", fontSize: 15, fontWeight: 600, color: t.text, cursor: "pointer", opacity: sibuk && sibuk !== j ? 0.4 : 1 }}>
              <Download size={16} />{sibuk === j ? "Membuat…" : j === "pdf" ? "PDF" : "Excel"}
            </button>
          ))}
        </div>
        {galat && <div role="alert" style={{ paddingTop: 10, fontSize: 15, color: t.error }}>Gagal. Periksa koneksi lalu coba lagi.</div>}
      </>
    }>
      <div style={{ padding: "0 20px" }}>
        <div style={{ background: t.primaryLight, borderRadius: SUDUT.kartu, padding: "4px 0 14px", textAlign: "center" }}>
          <div className="flex items-center justify-between">
            <button aria-label="Bulan sebelumnya" disabled={!bisaMundur} onClick={() => onYm(geser(-1))} style={panah(bisaMundur)}><ChevronLeft size={22} /></button>
            <span style={{ fontSize: 16.5, fontWeight: 700 }}>{BULAN[ym.m]} {ym.y}</span>
            <button aria-label="Bulan berikutnya" disabled={!bisaMaju} onClick={() => onYm(geser(1))} style={panah(bisaMaju)}><ChevronRight size={22} /></button>
          </div>
          <div aria-hidden className="flex items-baseline justify-center" style={{ gap: 6, fontSize: 22, fontWeight: 800, letterSpacing: "-.02em", whiteSpace: "nowrap" }}>Rp<span style={{ fontSize: 72, letterSpacing: "-.055em", lineHeight: 1.05 }}>{besar}</span>{satuan}</div>
          <div aria-label="Uang masuk bulan ini" style={{ fontSize: 15.5, fontWeight: 500, color: t.text2, lineHeight: 1.5 }}>{data ? rupiah(masuk) : "…"}</div>
        </div>
        <div style={{ height: 12 }} />
        {hari.length > 0 && <KalenderSobek key={kunci} hari={hari} ramai={ramai!.tgl} />}
        {data && !hari.length && <div style={{ padding: "40px 0", textAlign: "center", fontSize: 15.5, color: t.text2 }}>Belum ada uang masuk.</div>}
        {gagal && !d ? (
          <div className="flex items-center justify-between" style={{ fontSize: 15, color: t.error }}>Gagal memuat.
            <button onClick={() => setCoba((n) => n + 1)} style={{ minHeight: 44, padding: 0, border: "none", background: "transparent", fontFamily: "inherit", fontSize: 15, fontWeight: 700, color: t.text, cursor: "pointer" }}>Coba lagi</button>
          </div>
        ) : (
          <div style={{ background: t.surface, borderRadius: SUDUT.kartu, padding: "4px 16px" }}>
            {([["Paling laku", d ? (d.menu[0] ? `${d.menu[0].nama}, ${d.menu[0].qty} porsi` : "-") : "…", t.text], ["Belum bayar", !data ? "…" : !data.belum ? "Tidak ada" : `${nBelum ? `${nBelum} orang, ` : ""}${rupiah(data.belum)}`, data?.belum ? t.error : t.text]] as const).map(([a, b, w]) => (
              <div key={a} className="flex items-center justify-between" style={{ gap: 14, minHeight: 42, padding: "4px 0", boxSizing: "border-box", fontSize: 15, lineHeight: 1.35 }}><span style={{ flex: "none", color: t.text2 }}>{a}</span><b style={{ fontWeight: 700, color: w, textAlign: "right" }}>{b}</b></div>
            ))}
          </div>
        )}
      </div>
    </Lembar>
  );
}
