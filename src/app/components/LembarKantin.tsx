import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { TombolTutup } from "./KepalaSub";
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

const KARTU: React.CSSProperties = { background: t.surface, borderRadius: SUDUT.kartu, padding: "0 18px" };
/** SATU ukuran untuk semua baris Rincian: tinggi 50, label kiri, isi kanan, tepi kanannya lurus. */
const BARIS: React.CSSProperties = { width: "100%", minHeight: 50, padding: "6px 0", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, border: "none", background: "transparent", fontFamily: "inherit", fontSize: 16, lineHeight: 1.35, color: t.text, textAlign: "left" };

type Baris = { k: string; nama: string; ket?: string; kanan: string; warna?: string };
/** Satu baris; diketuk = daftar lengkapnya terbuka di tempat. Panahnya menempel di label supaya tepi kanan semua baris lurus. */
function Bagian({ judul, nilai, warna, isi, awal }: { /** baris pertama kartu: tanpa garis atas */ awal?: boolean; judul: string; nilai: string; warna?: string; isi: Baris[] }) {
  const [buka, setBuka] = useState(false), ada = isi.length > 0;
  return (
    <section aria-label={judul} style={{ borderTop: awal ? "none" : `1px solid ${t.divider}` }}>
      <button onClick={() => setBuka(!buka)} disabled={!ada} aria-expanded={buka} style={{ ...BARIS, cursor: ada ? "pointer" : "default" }}>
        <span className="flex items-center" style={{ flex: "none", gap: 4, color: t.text2 }}>{judul}{ada && <ChevronRight size={17} style={{ transform: buka ? "rotate(90deg)" : "none", transition: "transform .15s" }} />}</span>
        <span style={{ minWidth: 0, textAlign: "right", fontWeight: 700, color: warna }}>{nilai}</span>
      </button>
      {buka && <div style={{ paddingBottom: 8 }}>{isi.map((b) => (
        <div key={b.k} style={{ ...BARIS, minHeight: 40, padding: "4px 0" }}>
          <span style={{ minWidth: 0 }}>{b.nama}{b.ket && <span style={{ color: t.text2 }}> {b.ket}</span>}</span><span style={{ flex: "none", fontWeight: 500, color: b.warna ?? t.text }}>{b.kanan}</span>
        </div>
      ))}</div>}
    </section>
  );
}

/** Rincian satu bulan = PERFORMA (pemilik 29 Des: "ramai apa enggak dibanding bulan lalu", "bayarnya cepat apa enggak"). Uang per hari hanya di PDF; TANPA kalender.
 *  Total bulan, Pre-order, Penjualan sebulan TIDAK diulang di sini. Ditolak: kalender, rel empat bagian, satu kertas panjang, batang, cerita, empat pintu, titik-titik, kalender sobek, poster. */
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
  const belum = d?.orang.filter((o) => o.belum > 0).sort((a, b) => b.belum - a.belum), angka = (n: number) => rupiah(n).replace(/^Rp\s?/, "");
  const arah = (p: number | null | undefined) => (!d ? "…" : p == null ? "-" : p === 0 ? "Sama" : `${p > 0 ? "Naik" : "Turun"} ${Math.abs(p)}%`);
  const lama = (h: number | null | undefined) => (h == null ? "Belum cukup data" : h === 0 ? "Hari yang sama" : `${h} hari`);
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
        <div className="flex items-center justify-between" style={{ margin: "0 -8px 10px" }}>
          {panah(ChevronLeft, "Bulan sebelumnya", bisaMundur, -1)}
          <div style={{ textAlign: "center", lineHeight: 1.35 }}><div style={{ fontSize: 17, fontWeight: 700 }}>{BULAN[ym.m]} {ym.y}</div><div style={{ minHeight: 19, fontSize: 14, color: t.text2 }}>{d?.persen != null || d?.persenPesanan != null ? `dibanding ${d.banding || "bulan lalu"}` : ""}</div></div>
          {panah(ChevronRight, "Bulan berikutnya", bisaMaju, 1)}
        </div>
        {gagal && !d ? (
          <div style={{ ...KARTU, ...BARIS, padding: "6px 18px", color: t.error }}>Gagal memuat.
            <button onClick={() => setCoba((n) => n + 1)} style={{ minHeight: 44, padding: 0, border: "none", background: "transparent", fontFamily: "inherit", fontSize: 16, fontWeight: 700, color: t.text, cursor: "pointer" }}>Coba lagi</button>
          </div>
        ) : (
          <div key={kunci}>
            <div style={{ ...KARTU, marginBottom: 12 }}>
              <Bagian awal judul="Uang masuk" nilai={arah(d?.persen)} isi={[]} />
              <Bagian judul={`Pesanan${d ? ` (${d.pesanan})` : ""}`} nilai={arah(d?.persenPesanan)} isi={[]} />
            </div>
            <div style={KARTU}>
              <Bagian awal judul="Lama bayar" nilai={!d ? "…" : lama(d.bayar.tengah)}
                isi={!d || d.bayar.tengah == null ? [] : [{ k: "lalu", nama: "Bulan sebelumnya", kanan: lama(d.bayarLalu) }, ...d.bayar.rinci.map(([nama, n]) => ({ k: nama, nama, kanan: `${n} pesanan` }))]} />
              <Bagian judul="Belum bayar" nilai={!belum || !data ? "…" : belum.length ? rupiah(data.belum) : "Tidak ada"} warna={belum?.length ? t.error : undefined}
                isi={belum?.map((o) => ({ k: `${o.nama}|${o.kelas}`, nama: o.nama, ket: o.kelas.replace(/^(SD|SMP|SMA) (?=\d)/, ""), kanan: angka(o.belum) })) ?? []} />
              <Bagian judul="Paling laku" nilai={!d ? "…" : d.menu[0]?.nama ?? "-"} isi={d?.menu.map((m) => ({ k: m.nama, nama: m.nama, kanan: `${m.qty} porsi` })) ?? []} />
            </div>
          </div>
        )}
      </div>
    </Lembar>
  );
}
