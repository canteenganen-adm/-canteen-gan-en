import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { TombolTutup } from "./KepalaSub";
import { rupiah } from "../../lib/format";
import { KET_DAFTAR, SUDUT, t } from "../../lib/theme";
import { BULAN, arahDari, type Ym } from "./KantinAtas";
import type { IsiBulan } from "../../lib/unduhLaporan";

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

/** Satu angka performa: angka besar, artinya, lalu angka bulan sebelumnya. */
const Angka = ({ nilai, arti, lalu }: { nilai: string; arti: string; lalu: string }) => (
  <div style={{ flex: 1, minWidth: 0, fontSize: 15, lineHeight: "21px", color: t.text2 }}>
    <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-.02em", lineHeight: "30px", color: t.text, whiteSpace: "nowrap" }}>{nilai}</div>
    <div>{arti}</div><div>{lalu}</div>
  </div>
);

/** Rincian satu bulan = PERFORMA (pemilik 29 Des: "lebih ke performanya"): berapa pesanan dan naik/turunnya, uangnya sampai mana (bayar, ditagih, belum ditagih), sekali pesan berapa, bayarnya cepat apa tidak, apa yang laku.
 *  TANPA nama yang belum bayar (sudah ada di Kesehatan), tanpa "kalau semua lunas", tanpa uang per hari (itu di PDF). Ditolak: kalender, tabel berlabel, grafik batang, garis, donat, poster, cerita. */
export function RincianBulan({ ym, kini, awal, onYm, onClose }: { ym: Ym; kini: Ym; awal: Ym; onYm: (a: Ym) => void; onClose: () => void }) {
  const [isi, setIsi] = useState<Record<string, IsiBulan>>({}), [gagal, setGagal] = useState(false), [coba, setCoba] = useState(0);
  const [sibuk, setSibuk] = useState<"pdf" | "xlsx" | null>(null), [galat, setGalat] = useState(false), [semua, setSemua] = useState(false);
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
  const angka = (n: number) => rupiah(n).replace(/^Rp\s?/, ""), bulanLalu = BULAN[(ym.m + 11) % 12];
  const lama = (h: number) => (h === 0 ? "Hari itu juga" : `${h} hari`);
  const uang = d ? ([["Sudah bayar", d.sudah, t.primary], ["Sudah ditagih, belum bayar", d.ditagih, t.error], ["Belum ditagih", d.belumDitagih, "#DCD1BC"]] as const) : [];
  const GARIS = <div style={{ height: 1, background: t.border, margin: "16px 0" }} />;
  const panah = (Ic: typeof ChevronLeft, label: string, bisa: boolean, n: number) => (
    <button aria-label={label} disabled={!bisa} onClick={() => onYm(geser(n))} style={{ width: 44, height: 44, padding: 0, border: "none", background: "transparent", color: t.text, display: "grid", placeItems: "center", cursor: bisa ? "pointer" : "default", opacity: bisa ? 1 : 0.25 }}><Ic size={23} /></button>
  );
  return (
    <Lembar judul="Rincian" onClose={onClose} kaki={
      <>
        <div className="flex items-center justify-between" style={{ gap: 8, paddingTop: 14 }}>
          <span className="flex items-center" style={{ flex: 1, gap: 8, fontSize: 16, fontWeight: 600, whiteSpace: "nowrap" }}><Download size={18} />Unduh laporan</span>
          {(["pdf", "xlsx"] as const).map((j) => (
            <button key={j} onClick={() => unduh(j)} disabled={!!sibuk} aria-label={j === "pdf" ? "Unduh PDF" : "Unduh Excel"}
              style={{ flex: "none", width: 80, height: 44, padding: 0, border: "none", borderRadius: SUDUT.tombol, background: t.primary, fontFamily: "inherit", fontSize: 15.5, fontWeight: 700, color: t.onPrimary, cursor: "pointer", opacity: sibuk && sibuk !== j ? 0.4 : 1 }}>
              {sibuk === j ? "…" : j === "pdf" ? "PDF" : "Excel"}
            </button>
          ))}
        </div>
        {galat && <div role="alert" style={{ paddingTop: 10, fontSize: 15, color: t.error }}>Gagal. Periksa koneksi lalu coba lagi.</div>}
      </>
    }>
      <div style={{ padding: "0 20px" }}>
        <div className="flex items-center justify-between" style={{ margin: "0 -8px 8px" }}>
          {panah(ChevronLeft, "Bulan sebelumnya", bisaMundur, -1)}
          <div style={{ fontSize: 17, fontWeight: 700 }}>{BULAN[ym.m]} {ym.y}</div>
          {panah(ChevronRight, "Bulan berikutnya", bisaMaju, 1)}
        </div>
        {gagal && !d ? (
          <div className="flex items-center justify-between" style={{ fontSize: 16, color: t.error }}>Gagal memuat.
            <button onClick={() => setCoba((n) => n + 1)} style={{ minHeight: 44, padding: 0, border: "none", background: "transparent", fontFamily: "inherit", fontSize: 16, fontWeight: 700, color: t.text, cursor: "pointer" }}>Coba lagi</button>
          </div>
        ) : !d ? <div style={{ minHeight: 300, fontSize: 34, fontWeight: 800 }}>…</div> : !d.pesanan ? <div style={{ padding: "8px 0 24px", fontSize: 18, fontWeight: 700 }}>Belum ada pesanan</div> : (
          <div>
            <div aria-label="Pesanan" style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-.025em", lineHeight: "40px" }}>{angka(d.pesanan)} pesanan</div>
            {d.persenPesanan != null && <div style={{ fontSize: 18, fontWeight: 700, lineHeight: "24px", marginTop: 2 }}>{arahDari(d.persenPesanan, ym)}</div>}
            <div aria-hidden className="flex" style={{ height: 14, gap: 3, margin: "18px 0 8px", borderRadius: 7, overflow: "hidden" }}>
              {uang.filter(([, n]) => n > 0).map(([nama, n, warna]) => <div key={nama} style={{ flex: `${n} 0 6px`, background: warna, borderRadius: 3 }} />)}
            </div>
            <div aria-label="Pembayaran">{uang.map(([nama, n, warna]) => (
              <div key={nama} className="flex items-center" style={{ gap: 9, fontSize: 16, lineHeight: "28px" }}>
                <i aria-hidden style={{ flex: "none", width: 11, height: 11, borderRadius: 4, background: warna }} /><span style={{ flex: 1, color: t.text2 }}>{nama}</span><b style={{ fontWeight: 700 }}>{angka(n)}</b>
              </div>
            ))}</div>
            {GARIS}
            <div className="flex" style={{ gap: 16 }}>
              <Angka nilai={d.rata == null ? "-" : rupiah(d.rata)} arti="sekali pesan" lalu={d.rataLalu == null ? "" : `${bulanLalu} ${angka(d.rataLalu)}`} />
              <Angka nilai={d.bayar == null ? "-" : lama(d.bayar)} arti={d.bayar == null ? "lama bayar, belum cukup data" : "lama bayar"} lalu={d.bayarLalu == null ? "" : `${bulanLalu} ${lama(d.bayarLalu).toLowerCase()}`} />
            </div>
            {d.menu.length > 0 && <>{GARIS}
              <section aria-label="Paling laku">
                <button onClick={() => setSemua(!semua)} aria-expanded={semua} className="flex items-center justify-between" style={{ width: "100%", minHeight: 44, margin: "-10px 0", padding: 0, border: "none", background: "transparent", fontFamily: "inherit", fontSize: 18, fontWeight: 700, color: t.text, cursor: "pointer" }}>Menu paling laku<ChevronRight size={20} style={{ marginRight: -5, transform: semua ? "rotate(90deg)" : "none", transition: "transform .15s" }} /></button>
                {semua && <div style={{ paddingTop: 12 }}>{d.menu.map((m) => <div key={m.nama} className="flex justify-between" style={{ gap: 14, padding: "3px 0", fontSize: 16, lineHeight: "24px" }}><span style={{ minWidth: 0 }}>{m.nama}</span><span style={{ flex: "none", color: t.text2 }}>{m.qty} porsi</span></div>)}</div>}
              </section></>}
          </div>
        )}
      </div>
    </Lembar>
  );
}
