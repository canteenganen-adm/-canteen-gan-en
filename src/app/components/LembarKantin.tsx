import { useLayoutEffect, useRef, useState } from "react";
import { Download, ShoppingCart, Utensils } from "lucide-react";
import { TombolTutup } from "./KepalaSub";
import { rupiah } from "../../lib/format";
import { t } from "../../lib/theme";
import { BEIGE, BULAN, KREM, OAT, type Ym } from "./KantinAtas";
import type { RingkasBulan } from "../../lib/canteenApi";

/* Lembar bawah milik tab Kantin: Pilih bulan, Rincian per hari. Latar OAT, kotak beige, terpilih kuning (pemilik 28 Des: "jangan putih"). */
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export function Lembar({ judul, onClose, children }: { judul: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 80, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(47,42,36,.30)" }} />
      <div role="dialog" aria-label={judul} style={{ position: "relative", background: OAT, borderRadius: "26px 26px 0 0", maxWidth: 460, width: "100%", margin: "0 auto", padding: "14px 0 calc(24px + env(safe-area-inset-bottom))", boxShadow: "0 -8px 30px rgba(47,42,36,.16)", maxHeight: "85dvh", overflowY: "auto" }}>
        <div className="flex items-center justify-between" style={{ padding: "0 10px 8px 20px" }}>
          <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-.01em" }}>{judul}</div>
          <TombolTutup onClick={onClose} />
        </div>
        {children}
      </div>
    </div>
  );
}

const kotak = (on: boolean, mati = false): React.CSSProperties => ({
  minHeight: 54, border: "none", borderRadius: 18, fontFamily: "inherit", fontSize: 15.5, fontWeight: on ? 800 : 600, color: t.text,
  background: on ? t.primary : BEIGE, opacity: mati ? 0.38 : 1, cursor: mati ? "default" : "pointer", padding: "0 6px",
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

export function RincianBulan({ ym, data, hariIni, onClose }: { ym: Ym; data: RingkasBulan | null; hariIni: string; onClose: () => void }) {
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
            <div className="flex" style={{ gap: 22, padding: "0 20px 14px" }}>
              {([["Pre-order", data.po, Utensils], ["Penjualan", data.pj, ShoppingCart]] as const).map(([a, n, Ic]) => (
                <span key={a} className="flex items-center" style={{ gap: 8 }}><Ic size={17} strokeWidth={1.9} color={t.text2} aria-hidden />
                  <span><span style={{ display: "block", fontSize: 13, color: t.text2, lineHeight: 1.35 }}>{a}</span><span style={{ display: "block", fontSize: 14.5, fontWeight: 700, lineHeight: 1.35 }}>{rupiah(n)}</span></span>
                </span>
              ))}
            </div>
            <div ref={rel} onScroll={bentuk} role="group" aria-label="Uang masuk per hari" style={{ position: "relative", display: "flex", overflowX: "auto", scrollSnapType: "x mandatory", scrollbarWidth: "none" }}>
              {[null, ...hari, null].map((h, j) => {
                const i = j - 1;
                if (!h) return <div key={`kosong${j}`} aria-hidden style={{ flex: "none", width: j ? "25%" : "25%", padding: j ? "0 0 0 4px" : "0 4px 0 0", boxSizing: "border-box" }}><div style={{ height: "90%", marginTop: "5%", background: BEIGE, opacity: 0.4, borderRadius: j ? "22px 0 0 22px" : "0 22px 22px 0" }} /></div>;
                const [y, m, d] = h.tgl.split("-").map(Number);
                return (
                  <button key={h.tgl} data-hari onClick={() => keTengah(i, true)} style={{ flex: "none", width: "50%", scrollSnapAlign: "center", border: "none", background: "transparent", padding: "0 4px", fontFamily: "inherit", color: t.text, textAlign: "left", cursor: "pointer" }}>
                    <div style={{ borderRadius: 22, padding: "14px 16px 15px", background: i === tengah ? KREM : BEIGE, transition: "background .2s" }}>
                      <div style={{ fontSize: 14.5, fontWeight: 500, whiteSpace: "nowrap" }}>{h.tgl === hariIni ? "Hari ini" : `${HARI[new Date(y, m - 1, d).getDay()]}, ${d} ${BULAN[m - 1].slice(0, 3)}`}</div>
                      <div style={{ fontSize: 21, fontWeight: 800, letterSpacing: "-.03em", lineHeight: 1.35, whiteSpace: "nowrap", marginBottom: 6 }}>{rupiah(h.po + h.pj)}</div>
                      {([["Pre-order", h.po, Utensils], ["Penjualan", h.pj, ShoppingCart]] as const).map(([a, n, Ic]) => <div key={a} className="flex items-center" style={{ gap: 9, fontSize: 14, fontWeight: 600, lineHeight: 1.7 }}><Ic size={16} strokeWidth={1.9} color={t.text2} aria-label={a} role="img" />{angka(n)}</div>)}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      <div className="flex items-center" style={{ gap: 6, padding: "14px 16px 0 20px" }}>
        <span style={{ flex: 1, fontSize: 14.5, color: t.text2 }}>Simpan laporan</span>
        {(["pdf", "xlsx"] as const).map((j) => (
          <button key={j} onClick={() => unduh(j)} disabled={!!sibuk} aria-label={j === "pdf" ? "Unduh PDF" : "Unduh Excel"} className="flex items-center"
            style={{ height: 44, border: "none", background: "transparent", fontFamily: "inherit", color: t.text, padding: 0, cursor: "pointer", opacity: sibuk && sibuk !== j ? 0.4 : 1 }}>
            <span className="flex items-center" style={{ height: 36, gap: 7, padding: "0 14px", borderRadius: 18, background: BEIGE, fontSize: 14, fontWeight: 700 }}><Download size={15} />{sibuk === j ? "Membuat…" : j === "pdf" ? "PDF" : "Excel"}</span>
          </button>
        ))}
      </div>
      {galat && <div role="alert" style={{ padding: "12px 20px 0", fontSize: 15, color: t.error }}>Gagal. Periksa koneksi lalu coba lagi.</div>}
    </Lembar>
  );
}

