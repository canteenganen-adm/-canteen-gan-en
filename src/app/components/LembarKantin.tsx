import { useLayoutEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { TombolTutup } from "./KepalaSub";
import { rupiah } from "../../lib/format";
import { t } from "../../lib/theme";
import { BULAN, IkonSumber, type Ym } from "./KantinAtas";
import type { RingkasBulan } from "../../lib/canteenApi";

/* Lembar bawah milik tab Kantin: Pilih bulan, Rincian per hari. Latar OAT, kotak beige, terpilih kuning (pemilik 28 Des: "jangan putih"). */
const HALUS = "rgba(110,88,40,.10)";
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/* Garis di atas = pegangan seperti iOS: tarik ke atas untuk melebarkan, ke bawah untuk menutup. Tombol x dan ketuk di luar tetap ada. */
export function Lembar({ judul, onClose, children, kaki, z = 80 }: { judul: string; onClose: () => void; children: React.ReactNode; /** Selalu terlihat di bawah; hanya children yang bergulir. */ kaki?: React.ReactNode; z?: number }) {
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
          <div className="flex items-center justify-between"><div style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-.01em" }}>{judul}</div><TombolTutup onClick={onClose} /></div>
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
    <Lembar judul={tahun.length > 1 ? "Pilih bulan" : `Bulan ${th}`} onClose={onClose}>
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

export function RincianBulan({ ym, warna, data, hariIni, onClose }: { ym: Ym; /** warna kartu bulannya */ warna: string; data: RingkasBulan | null; hariIni: string; onClose: () => void }) {
  const rel = useRef<HTMLDivElement>(null);
  const hari = data ? data.hari : [];
  const [sibuk, setSibuk] = useState<"pdf" | "xlsx" | null>(null);
  const [galat, setGalat] = useState(false);
  /* Tiga kartu terlihat: tengah 50%, kiri dan kanan separuh (pemilik 28 Des). Ujungnya diisi kartu kosong supaya tetap tiga.
     Mulai dari hari ini / hari terakhir; yang di tengah membesar dan kuning mengikuti jari. */
  const mulaiDari = Math.max(0, hari.findIndex((h) => h.tgl === hariIni) < 0 ? hari.length - 1 : hari.findIndex((h) => h.tgl === hariIni));
  const [tengah, setTengah] = useState(mulaiDari);
  const kartuHari = () => [...(rel.current?.querySelectorAll<HTMLElement>("[data-hari]") ?? [])];
  const bentuk = () => {
    const el = rel.current; if (!el) return;
    const c = el.scrollLeft + el.clientWidth / 2; let dekat = 0, min = Infinity;
    kartuHari().forEach((k, i) => {
      const d = Math.abs(k.offsetLeft + k.offsetWidth / 2 - c);
      k.style.transform = `scale(${1 - 0.1 * Math.min(1, d / k.offsetWidth)})`;
      if (d < min) { min = d; dekat = i; }
    });
    setTengah(dekat);
  };
  const keTengah = (i: number, halus: boolean) => {
    const el = rel.current, k = kartuHari()[i]; if (!el || !k) return;
    el.scrollTo({ left: k.offsetLeft + k.offsetWidth / 2 - el.clientWidth / 2, behavior: halus ? "smooth" : "auto" });
  };
  useLayoutEffect(() => { keTengah(mulaiDari, false); bentuk(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);
  const unduh = async (jenis: "pdf" | "xlsx") => {
    if (sibuk) return;
    setSibuk(jenis); setGalat(false);
    try { const m = await import("../../lib/unduhLaporan"); await (jenis === "pdf" ? m.unduhPdfBulan : m.unduhExcelBulan)(ym.y, ym.m); } catch { setGalat(true); }
    setSibuk(null);
  };
  const angka = (n: number) => rupiah(n).replace(/^Rp\s?/, "");
  return (
    <Lembar judul={`Rincian ${BULAN[ym.m]} ${ym.y}`} onClose={onClose}>
      {!data ? <div style={{ padding: "44px 20px", textAlign: "center", fontSize: 16, color: t.text2 }}>Memuat…</div>
        : !hari.length ? <div style={{ padding: "44px 20px", textAlign: "center", fontSize: 16, color: t.text2 }}>Belum ada uang masuk.</div>
        : (
          <>
            <div ref={rel} onScroll={bentuk} role="group" aria-label="Uang masuk per hari" style={{ position: "relative", display: "flex", overflowX: "auto", scrollSnapType: "x mandatory", scrollbarWidth: "none" }}>
              {[null, ...hari, null].map((h, j) => {
                const i = j - 1;
                if (!h) return <div key={`kosong${j}`} aria-hidden style={{ flex: "none", width: j ? "25%" : "25%", padding: j ? "0 0 0 4px" : "0 4px 0 0", boxSizing: "border-box" }}></div>;
                const [y, m, d] = h.tgl.split("-").map(Number);
                return (
                  <button key={h.tgl} data-hari onClick={() => keTengah(i, true)} style={{ flex: "none", width: "50%", scrollSnapAlign: "center", border: "none", background: "transparent", padding: "0 7px", fontFamily: "inherit", color: t.text, textAlign: "left", cursor: "pointer" }}>
                    <div style={{ borderRadius: 22, padding: "18px 18px 17px", background: warna, opacity: i === tengah ? 1 : 0.5, transition: "opacity .2s" }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: t.text2, whiteSpace: "nowrap" }}>{h.tgl === hariIni ? "Hari ini" : `${HARI[new Date(y, m - 1, d).getDay()]}, ${d} ${BULAN[m - 1].slice(0, 3)}`}</div>
                      <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.02em", lineHeight: 1.45, whiteSpace: "nowrap", marginBottom: 10 }}>{rupiah(h.po + h.pj)}</div>
                      {([["Pre-order", h.po], ["Penjualan", h.pj]] as const).map(([a, n]) => <div key={a} className="flex items-center" style={{ gap: 8, fontSize: 13, fontWeight: 500, lineHeight: 1.85, minHeight: 27 }}><IkonSumber po={a === "Pre-order"} />{angka(n)}</div>)}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      <div className="flex items-center" style={{ gap: 6, padding: "20px 20px 0" }}>
        <span style={{ flex: 1, fontSize: 13, color: t.text2 }}>Simpan laporan</span>
        {(["pdf", "xlsx"] as const).map((j) => (
          <button key={j} onClick={() => unduh(j)} disabled={!!sibuk} aria-label={j === "pdf" ? "Unduh PDF" : "Unduh Excel"} className="flex items-center"
            style={{ height: 44, border: "none", background: "transparent", fontFamily: "inherit", color: t.text, padding: 0, cursor: "pointer", opacity: sibuk && sibuk !== j ? 0.4 : 1 }}>
            <span className="flex items-center" style={{ height: 34, gap: 7, padding: "0 13px", borderRadius: 18, background: HALUS, fontSize: 13, fontWeight: 600 }}><Download size={14} />{sibuk === j ? "Membuat…" : j === "pdf" ? "PDF" : "Excel"}</span>
          </button>
        ))}
      </div>
      {galat && <div role="alert" style={{ padding: "12px 20px 0", fontSize: 15, color: t.error }}>Gagal. Periksa koneksi lalu coba lagi.</div>}
    </Lembar>
  );
}

