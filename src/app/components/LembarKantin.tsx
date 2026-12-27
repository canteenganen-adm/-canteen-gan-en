import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { TombolTutup } from "./KepalaSub";
import { rupiah } from "../../lib/format";
import { t } from "../../lib/theme";
import { BEIGE, GAYA, GAYA_BERGANTI, KREM, OAT, type Ym } from "./KantinAtas";
import type { RingkasBulan } from "../../lib/canteenApi";

/* Lembar bawah milik tab Kantin: Pilih bulan, Rincian per hari, Tampilan. Latar OAT, kotak beige, terpilih kuning (pemilik 28 Des: "jangan putih"). */
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export function Lembar({ judul, onClose, children, terang }: { judul: string; onClose: () => void; children: React.ReactNode; terang?: boolean }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 80, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: terang ? "transparent" : "rgba(47,42,36,.30)" }} />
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
  minHeight: 54, border: "none", borderRadius: 18, fontFamily: "inherit", fontSize: 16.5, fontWeight: on ? 800 : 600, color: t.text,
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
  const [aktif, setAktif] = useState(-1);
  const [sibuk, setSibuk] = useState<"pdf" | "xlsx" | null>(null);
  const [galat, setGalat] = useState(false);
  const pusat = (i: number, halus: boolean) => {
    const el = rel.current, k = el?.children[i] as HTMLElement | undefined;
    if (el && k) el.scrollTo({ left: k.offsetLeft - (el.clientWidth - k.offsetWidth) / 2, behavior: halus ? "smooth" : "auto" });
  };
  /* mulai dari hari ini; kalau hari ini tidak ada uang masuk → hari terakhir yang ada */
  useEffect(() => { if (!hari.length) return; const i = hari.findIndex((h) => h.tgl === hariIni); const j = i < 0 ? hari.length - 1 : i; setAktif(j); pusat(j, false); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);
  const gulir = () => {
    const el = rel.current; if (!el) return;
    const c = el.scrollLeft + el.clientWidth / 2; let dekat = 0, jarak = Infinity;
    [...el.children].forEach((k, i) => { const h = k as HTMLElement, d = Math.abs(h.offsetLeft + h.offsetWidth / 2 - c); if (d < jarak) { jarak = d; dekat = i; } });
    if (dekat !== aktif) setAktif(dekat);
  };
  const unduh = async (jenis: "pdf" | "xlsx") => {
    if (sibuk) return;
    setSibuk(jenis); setGalat(false);
    try { const m = await import("../../lib/unduhLaporan"); await (jenis === "pdf" ? m.unduhPdfBulan : m.unduhExcelBulan)(ym.y, ym.m); } catch { setGalat(true); }
    setSibuk(null);
  };
  const angka = (n: number) => rupiah(n).replace(/^Rp\s?/, "");
  return (
    <Lembar judul={`Rincian ${BULAN[ym.m]}`} onClose={onClose}>
      {!data ? <div style={{ padding: "44px 20px", textAlign: "center", fontSize: 16, color: t.text2 }}>Memuat…</div>
        : !hari.length ? <div style={{ padding: "44px 20px", textAlign: "center", fontSize: 16, color: t.text2 }}>Belum ada uang masuk.</div>
        : (
          <div ref={rel} onScroll={gulir} role="group" aria-label="Uang masuk per hari" style={{ position: "relative", display: "flex", gap: 10, overflowX: "auto", scrollSnapType: "x mandatory", scrollbarWidth: "none", padding: "0 calc(50% - 113px)" }}>
            {hari.map((h, i) => {
              const [y, m, d] = h.tgl.split("-").map(Number);
              return (
                <button key={h.tgl} onClick={() => pusat(i, true)} style={{ flex: "none", width: 226, scrollSnapAlign: "center", border: "none", borderRadius: 26, padding: "14px 18px 15px", textAlign: "left", fontFamily: "inherit", color: t.text, cursor: "pointer", background: i === aktif ? KREM : BEIGE, transition: "background .15s" }}>
                  <div style={{ fontSize: 15, fontWeight: 500 }}>{HARI[new Date(y, m - 1, d).getDay()]}, {d} {BULAN[m - 1].slice(0, 3)}</div>
                  <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-.03em", lineHeight: 1.35, whiteSpace: "nowrap" }}>{rupiah(h.po + h.pj)}</div>
                  <div style={{ display: "flex", gap: 20, marginTop: 6 }}>
                    {([["Pre-order", h.po], ["Penjualan", h.pj]] as const).map(([a, n]) => <div key={a}><div style={{ fontSize: 14, fontWeight: 500, color: t.text2 }}>{a}</div><div style={{ fontSize: 15.5, fontWeight: 700 }}>{angka(n)}</div></div>)}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      <div style={{ display: "flex", gap: 9, padding: "18px 16px 0" }}>
        {(["pdf", "xlsx"] as const).map((j) => (
          <button key={j} onClick={() => unduh(j)} disabled={!!sibuk} aria-label={j === "pdf" ? "Unduh PDF" : "Unduh Excel"} className="flex items-center justify-center"
            style={{ ...kotak(false, !!sibuk && sibuk !== j), flex: 1, gap: 9, fontWeight: 700 }}>
            <Download size={19} />{sibuk === j ? "Membuat…" : j === "pdf" ? "PDF" : "Excel"}
          </button>
        ))}
      </div>
      {galat && <div role="alert" style={{ padding: "12px 20px 0", fontSize: 15, color: t.error }}>Gagal. Periksa koneksi lalu coba lagi.</div>}
    </Lembar>
  );
}

/** Tampilan bagian atas Kantin: latar di belakang lembar tetap terang supaya bentuknya langsung terlihat berganti. */
export function PilihGaya({ gaya, onPilih, onClose }: { gaya: string; onPilih: (g: string) => void; onClose: () => void }) {
  return (
    <Lembar judul="Tampilan" onClose={onClose} terang>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, padding: "0 16px" }}>
        {GAYA.map((g) => <button key={g} aria-pressed={g === gaya} onClick={() => onPilih(g)} style={{ ...kotak(g === gaya), minHeight: 48, fontSize: 15.5 }}>{g}</button>)}
        <button aria-pressed={gaya === GAYA_BERGANTI} onClick={() => onPilih(GAYA_BERGANTI)} style={{ ...kotak(gaya === GAYA_BERGANTI), minHeight: 48, fontSize: 15.5, gridColumn: "span 2" }}>{GAYA_BERGANTI}</button>
      </div>
    </Lembar>
  );
}
