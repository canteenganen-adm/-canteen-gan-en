import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { TombolTutup } from "./KepalaSub";
import { rupiah } from "../../lib/format";
import { t } from "../../lib/theme";
import { BULAN, type Ym } from "./KantinAtas";
import type { RingkasBulan } from "../../lib/canteenApi";
import type { IsiBulan } from "../../lib/unduhLaporan";
import RailKategori from "./RailKategori";

/* Lembar bawah milik tab Kantin: Pilih bulan, Rincian per hari. Latar OAT, kotak beige, terpilih kuning (pemilik 28 Des: "jangan putih"). */
const HALUS = "rgba(110,88,40,.10)";
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/* Garis di atas = pegangan seperti iOS: tarik ke atas untuk melebarkan, ke bawah untuk menutup. Tombol x dan ketuk di luar tetap ada. */
export function Lembar({ judul, onClose, children, kaki, tanpaJudul, z = 80 }: { /** judul hanya untuk pembaca layar (isinya sudah menulis judul sendiri) */ tanpaJudul?: boolean; judul: string; onClose: () => void; children: React.ReactNode; /** Selalu terlihat di bawah; hanya children yang bergulir. */ kaki?: React.ReactNode; z?: number }) {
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
      <div ref={kotakRef} role="dialog" aria-label={judul} style={{ position: "relative", display: "flex", flexDirection: "column", background: "#FAF6EE", borderRadius: "26px 26px 0 0", maxWidth: 460, width: "100%", boxSizing: "border-box", margin: "0 auto", boxShadow: "0 -8px 30px rgba(47,42,36,.16)", maxHeight: "88dvh", overflow: "hidden", height: tinggi ?? "auto", transform: `translateY(${geser}px)`, transition: pegang ? "none" : "transform .25s ease-out, height .25s ease-out" }}>
        <div data-pegangan onPointerDown={mulai} onPointerMove={jalan} onPointerUp={lepas} onPointerCancel={lepas} style={{ flex: "none", touchAction: "none", cursor: "grab", userSelect: "none", padding: "9px 15px 10px 20px" }}>
          <div aria-hidden style={{ width: 40, height: 5, borderRadius: 3, background: "rgba(70,58,30,.28)", margin: "0 auto 5px", position: "relative", left: -2.5 }} />
          <div className="flex items-center justify-between"><div style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-.01em" }}>{tanpaJudul ? null : judul}</div><TombolTutup onClick={onClose} /></div>
        </div>
        <div style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", paddingBottom: kaki ? 0 : "calc(24px + env(safe-area-inset-bottom))" }}>{children}</div>
        {kaki && <div style={{ flex: "none", padding: "0 20px calc(18px + env(safe-area-inset-bottom))" }}>{kaki}</div>}
      </div>
    </div>
  );
}

const kotak = (on: boolean, mati = false): React.CSSProperties => ({
  minHeight: 54, border: "none", borderRadius: 18, fontFamily: "inherit", fontSize: 15.5, fontWeight: on ? 800 : 600, color: t.text,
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

type Bagian = "hari" | "belum" | "sudah" | "menu";
const BAGIAN: { id: Bagian; label: string }[] = [{ id: "hari", label: "Per hari" }, { id: "belum", label: "Belum" }, { id: "sudah", label: "Sudah" }, { id: "menu", label: "Terlaris" }];
/** Rincian satu bulan, dibaca LANGSUNG di layar (pemilik 28 Des: "preview tanpa download"): per hari, siapa belum, siapa sudah, menu terlaris. Panah = pindah bulan. */
export function RincianBulan({ ym, kini, awal, data, lalu, onYm, onClose }: { ym: Ym; kini: Ym; awal: Ym; data: RingkasBulan | null; /** bulan sebelumnya, untuk pembanding */ lalu: RingkasBulan | null; onYm: (a: Ym) => void; onClose: () => void }) {
  const [bagian, setBagian] = useState<Bagian>("hari");
  const [isi, setIsi] = useState<Record<string, IsiBulan>>({}), [gagal, setGagal] = useState(false), [coba, setCoba] = useState(0);
  const [sibuk, setSibuk] = useState<"pdf" | "xlsx" | null>(null), [galat, setGalat] = useState(false);
  const kunci = `${ym.y}-${ym.m}`, d = isi[kunci], perluIsi = bagian !== "hari";
  /* Transaksi sebulan hanya diambil saat dibutuhkan (hemat kuota), sekali per bulan selama lembar terbuka */
  useEffect(() => {
    if (!perluIsi || d) return;
    let batal = false; setGagal(false);
    import("../../lib/unduhLaporan").then((m) => m.isiBulan(ym.y, ym.m)).then((x) => { if (!batal) setIsi((p) => ({ ...p, [kunci]: x })); }).catch(() => { if (!batal) setGagal(true); });
    return () => { batal = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci, perluIsi, coba]);
  const unduh = async (jenis: "pdf" | "xlsx") => {
    if (sibuk) return;
    setSibuk(jenis); setGalat(false);
    try { const m = await import("../../lib/unduhLaporan"); await (jenis === "pdf" ? m.unduhPdfBulan : m.unduhExcelBulan)(ym.y, ym.m); } catch { setGalat(true); }
    setSibuk(null);
  };
  const angka = (n: number) => rupiah(n).replace(/^Rp\s?/, "");
  const geser = (n: number): Ym => { const v = ym.y * 12 + ym.m + n; return { y: Math.floor(v / 12), m: v % 12 }; };
  const no = (a: Ym) => a.y * 12 + a.m, bisaMundur = no(ym) > no(awal), bisaMaju = no(ym) < no(kini);
  const panah = (bisa: boolean): React.CSSProperties => ({ width: 44, height: 44, border: "none", borderRadius: 22, background: HALUS, color: t.text, display: "grid", placeItems: "center", padding: 0, cursor: bisa ? "pointer" : "default", opacity: bisa ? 1 : 0.35 });
  const baris = (k: string, kiri: string, kecil: string, kanan: string, warna?: string) => (
    <div key={k} className="flex flex-col justify-center" style={{ minHeight: 56, padding: "10px 0", boxSizing: "border-box", lineHeight: 1.35, borderBottom: `1px solid ${t.divider}` }}>
      <div className="flex justify-between" style={{ gap: 12, fontSize: 15.5 }}>
        <span style={{ minWidth: 0, fontWeight: 600 }}>{kiri}</span><span style={{ flex: "none", fontWeight: 700, color: warna ?? t.text }}>{kanan}</span>
      </div>
      {kecil && <div style={{ marginTop: 1, fontSize: 13.5, color: t.text2 }}>{kecil}</div>}
    </div>
  );
  const info = (teks: string) => <div style={{ padding: "36px 0", textAlign: "center", fontSize: 15.5, color: t.text2 }}>{teks}</div>;
  const daftar = () => {
    if (bagian === "hari") {
      if (!data) return info("Memuat…");
      return data.hari.length ? [...data.hari].reverse().map((h) => { const [y, m, tg] = h.tgl.split("-").map(Number);
        return baris(h.tgl, `${HARI[new Date(y, m - 1, tg).getDay()]}, ${tg} ${BULAN[m - 1].slice(0, 3)}`, [h.po && `Pre-order ${angka(h.po)}`, h.pj && `Penjualan ${angka(h.pj)}`].filter(Boolean).join(" · "), rupiah(h.po + h.pj)); }) : info("Belum ada uang masuk.");
    }
    if (!d) return gagal ? <div style={{ textAlign: "center" }}>{info("Gagal memuat. Periksa koneksi.")}<button onClick={() => setCoba((n) => n + 1)} style={{ ...kotak(true), minHeight: 46, padding: "0 22px" }}>Coba lagi</button></div> : info("Memuat…");
    if (bagian === "menu") {
      const maks = d.menu[0]?.qty || 1;
      return d.menu.length ? d.menu.map((m, i) => (
        <div key={m.nama} style={{ padding: "10px 0 12px" }}>
          <div className="flex items-baseline" style={{ gap: 10, fontSize: 15.5, lineHeight: 1.35 }}>
            <span style={{ flex: "none", minWidth: 20, color: t.text2 }}>{i + 1}</span><span style={{ flex: 1, minWidth: 0, fontWeight: 600 }}>{m.nama}</span><span style={{ flex: "none", fontWeight: 700 }}>{m.qty}</span>
          </div>
          <div aria-hidden style={{ height: 6, borderRadius: 3, margin: "7px 0 0 30px", background: t.divider }}><div style={{ height: 6, borderRadius: 3, width: `${Math.max(3, (m.qty / maks) * 100)}%`, background: t.primary }} /></div>
        </div>
      )) : info("Belum ada pesanan.");
    }
    const kol = bagian === "belum" ? "belum" : "lunas", orang = d.orang.filter((o) => o[kol] > 0).sort((a, b) => b[kol] - a[kol]);
    if (!orang.length && !(bagian === "sudah" && d.tunai)) return info(bagian === "belum" ? "Semua sudah bayar." : "Belum ada yang bayar.");
    return <>
      <div style={{ padding: "8px 0 4px", fontSize: 14, color: t.text2 }}>{orang.length} orang · {rupiah(orang.reduce((n, o) => n + o[kol], bagian === "sudah" ? d.tunai : 0))}</div>
      {orang.map((o) => baris(`${o.nama}|${o.kelas}`, o.nama, o.kelas.replace(/^(SD|SMP|SMA) (?=\d)/, ""), rupiah(o[kol]), bagian === "belum" ? t.error : t.successText))}
      {bagian === "sudah" && d.tunai > 0 && baris("tunai", "Tunai tanpa nama", "", rupiah(d.tunai), t.successText)}
    </>;
  };
  const sebelum = geser(-1);
  return (
    <Lembar judul="Rincian" onClose={onClose} kaki={
      <>
        <div className="flex items-center" style={{ gap: 8, paddingTop: 12 }}>
          <span style={{ flex: 1, fontSize: 14, color: t.text2 }}>Simpan laporan</span>
          {(["pdf", "xlsx"] as const).map((j) => (
            <button key={j} onClick={() => unduh(j)} disabled={!!sibuk} aria-label={j === "pdf" ? "Unduh PDF" : "Unduh Excel"} className="flex items-center"
              style={{ height: 44, gap: 7, padding: "0 15px", border: "none", borderRadius: 22, background: HALUS, fontFamily: "inherit", fontSize: 14, fontWeight: 600, color: t.text, cursor: "pointer", opacity: sibuk && sibuk !== j ? 0.4 : 1 }}>
              <Download size={15} />{sibuk === j ? "Membuat…" : j === "pdf" ? "PDF" : "Excel"}
            </button>
          ))}
        </div>
        {galat && <div role="alert" style={{ paddingTop: 10, fontSize: 15, color: t.error }}>Gagal. Periksa koneksi lalu coba lagi.</div>}
      </>
    }>
      <div style={{ padding: "0 20px", minHeight: "60dvh" }}>
        <div className="flex items-center" style={{ gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, color: t.text2 }}>{BULAN[ym.m]} {ym.y}</div>
            <div aria-label="Uang masuk bulan ini" style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-.03em", lineHeight: 1.3, whiteSpace: "nowrap" }}>{data ? rupiah(data.po + data.pj) : "…"}</div>
          </div>
          <button aria-label="Bulan sebelumnya" disabled={!bisaMundur} onClick={() => onYm(geser(-1))} style={panah(bisaMundur)}><ChevronLeft size={21} /></button>
          <button aria-label="Bulan berikutnya" disabled={!bisaMaju} onClick={() => onYm(geser(1))} style={panah(bisaMaju)}><ChevronRight size={21} /></button>
        </div>
        {bisaMundur && <div style={{ fontSize: 14, color: t.text2 }}>{BULAN[sebelum.m]} {lalu ? rupiah(lalu.po + lalu.pj) : "…"}</div>}
        <div style={{ position: "sticky", top: 0, zIndex: 2, background: "#FAF6EE", margin: "10px -10px 0", paddingBottom: 4 }}><RailKategori<Bagian> kecil pilihan={BAGIAN} nilai={bagian} onPilih={setBagian} /></div>
        {daftar()}
      </div>
    </Lembar>
  );
}
