import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { rupiah } from "../../lib/format";
import { t } from "../../lib/theme";

/* Bagian atas tab Kantin (pemilik 28 Des: "bisa terapin semua gak"): beberapa bentuk untuk angka yang sama, dipilih per HP di Akun → Tampilan.
   28 Des: Kipas, Amplop, Polos, Deretan dibuang pemilik; semua diperkecil ("terlalu penuh").
   Geser kiri/kanan di mana saja = ganti bulan; ketuk nama bulan = pilih bulan. Warna: krem, oat, beige, abu (tanpa hijau/merah muda/putih). */

export const GAYA = ["Tumpukan", "Toples", "Donat", "Dompet", "Kartu", "Kalender"] as const;
export const GAYA_BERGANTI = "Ganti tiap hari";
const K_GAYA = "ganen_gaya_kantin";
export const bacaGaya = (): string => {
  try { const g = localStorage.getItem(K_GAYA) || ""; return g === GAYA_BERGANTI || (GAYA as readonly string[]).includes(g) ? g : "Tumpukan"; } catch { return "Tumpukan"; }
};
export const simpanGaya = (g: string) => { try { localStorage.setItem(K_GAYA, g); } catch { /* tanpa penyimpanan: kembali ke bawaan */ } };
const gayaHariIni = () => GAYA[Math.floor((Date.now() + 7 * 3_600_000) / 86_400_000) % GAYA.length];

export const OAT = "#F1EBE0", BEIGE = "#E6DCC8", KREM = "#FBEFC0", ABU = "#E3DFD6";
const ABU_TUA = "#D3CEC3", MADU = "#DDBB6E";
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
/** Tumpukan: tiap bulan punya warnanya sendiri, jadi kartu yang naik memang kartu yang tadi terlihat di belakang. */
const WARNA_BULAN = [KREM, BEIGE, ABU];
const BLN = BULAN.map((b) => b.slice(0, 3));

export interface AngkaBulan { po: number; pj: number; belum: number; persen: number | null; dari: string }
export interface Ym { y: number; m: number }
const geserYm = (a: Ym, d: number): Ym => { const v = a.y * 12 + a.m + d; return { y: Math.floor(v / 12), m: v % 12 }; };
const urut = (a: Ym) => a.y * 12 + a.m;

export default function KantinAtas({ gaya, ym, kini, awal, angkaDari, onYm, onPilihBulan, onRincian }: {
  gaya: string; ym: Ym; kini: Ym; awal: Ym; angkaDari: (a: Ym) => AngkaBulan | null; onYm: (a: Ym) => void; onPilihBulan: () => void; onRincian: () => void;
}) {
  const g = gaya === GAYA_BERGANTI ? gayaHariIni() : gaya;
  const [lebar, setLebar] = useState(() => window.innerWidth);
  useEffect(() => { const f = () => setLebar(window.innerWidth); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const w = Math.min(lebar, 460);
  const sempit = w < 400;

  const angka = angkaDari(ym);
  const po = angka?.po ?? 0, pj = angka?.pj ?? 0, belum = angka?.belum ?? 0, total = po + pj;
  const persenTeks = angka?.persen == null ? "" : angka.persen === 0 ? `sama dengan ${angka.dari}` : `${angka.persen > 0 ? "naik" : "turun"} ${Math.abs(angka.persen)}%`;

  /* ---- geser: isi mengikuti jari, lalu bulan berganti ---- */
  const depan = useRef<HTMLDivElement>(null);
  const jari = useRef<{ x: number; y: number; dx: number; datar: boolean | null } | null>(null);
  const [arah, setArah] = useState(0);
  const adaBaru = urut(ym) < urut(kini), adaLama = urut(ym) > urut(awal);
  const tumpuk = g === "Tumpukan";
  const belakang = useRef<HTMLDivElement>(null);
  const [tetangga, setTetangga] = useState(-1); // kartu di belakang: bulan sebelumnya, atau sesudahnya saat diusap ke kiri
  const DIAM = "translateY(-7px) scale(.94)";
  const setX = (x: number, halus: boolean) => {
    const el = depan.current; if (!el) return;
    el.style.transition = halus ? "transform .17s ease-out" : "none";
    el.style.transform = x ? `translateX(${x}px)${tumpuk ? ` rotate(${x / 45}deg)` : ""}` : "";
    const b = belakang.current; if (!b) return;
    const p = Math.min(1, Math.abs(x) / (w * 0.55)); // makin jauh diusap, kartu belakang makin maju
    b.style.transition = el.style.transition;
    b.style.transform = x ? `translateY(${-7 * (1 - p)}px) scale(${0.94 + 0.06 * p})` : DIAM;
  };
  const mulai = (e: React.TouchEvent) => {
    for (let el = e.target as HTMLElement | null; el && el !== e.currentTarget; el = el.parentElement) if (el.dataset.gulir) return;
    jari.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, datar: null };
  };
  const gerak = (e: React.TouchEvent) => {
    const j = jari.current; if (!j) return;
    const dx = e.touches[0].clientX - j.x, dy = e.touches[0].clientY - j.y;
    if (j.datar === null && Math.hypot(dx, dy) > 8) j.datar = Math.abs(dx) > Math.abs(dy);
    if (!j.datar) return;
    j.dx = dx;
    if (tumpuk) { const d = dx < 0 && adaBaru ? 1 : -1; if (d !== tetangga) setTetangga(d); }
    setX((dx > 0 ? adaLama : adaBaru) ? dx : dx / 5, false);
  };
  const lepas = () => {
    const j = jari.current; jari.current = null; if (!j?.datar) return;
    const d = j.dx > 60 && adaLama ? -1 : j.dx < -60 && adaBaru ? 1 : 0;
    if (!d) { setX(0, true); return; }
    setX(d < 0 ? w : -w, true);
    setTimeout(() => { setArah(tumpuk ? 0 : d); onYm(geserYm(ym, d)); }, 175);
  };
  useLayoutEffect(() => { setTetangga(-1); setX(0, false); /* bulan baru mulai dari tempatnya; animasi masuk lewat CSS */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ym.y, ym.m, g]);

  /* ---- potongan bersama ---- */
  const tekan: React.CSSProperties = { border: "none", background: "transparent", fontFamily: "inherit", color: t.text, cursor: "pointer", padding: 0 };
  /* fungsi biasa, BUKAN komponen: komponen yang dibuat di dalam render akan dipasang ulang dan memutus sentuhan jari */
  const namaBulan = (a: Ym = ym) => (
    <button onClick={onPilihBulan} aria-label={`Pilih bulan, sekarang ${BULAN[a.m]} ${a.y}`} className="flex items-center"
      style={{ ...tekan, gap: 4, minHeight: 44, margin: "-11px 0", fontSize: 14.5, fontWeight: 600, whiteSpace: "nowrap" }}>
      {BULAN[a.m]} {a.y}<ChevronDown size={16} strokeWidth={2.2} color={t.text2} />
    </button>
  );
  const rincian = () => (
    <button onClick={onRincian} style={{ ...tekan, height: 44, margin: "-4px 0", display: "flex", alignItems: "center", flex: "none" }}>
      <span style={{ height: 33, padding: "0 14px", borderRadius: 17, background: t.primary, fontSize: 13.5, fontWeight: 700, display: "grid", placeItems: "center" }}>Rincian</span>
    </button>
  );
  const uang = (z: number, d = angka) => (
    <div aria-label="Uang masuk" style={{ fontSize: `min(${z}px, ${((z / 414) * 100).toFixed(2)}vw)`, fontWeight: 800, letterSpacing: "-.035em", lineHeight: 1.35, whiteSpace: "nowrap" }}>{d ? rupiah(d.po + d.pj) : "…"}</div>
  );
  const satu = (a: string, n: number, d = angka) => (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 13, fontWeight: 500, color: t.text2, whiteSpace: "nowrap" }}>{a}</div>
      <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: "-.02em", lineHeight: 1.35, color: a.startsWith("Belum") && n > 0 ? t.error : t.text, whiteSpace: "nowrap" }}>{!d ? "…" : sempit ? rupiah(n).replace(/^Rp\s?/, "") : rupiah(n)}</div>
    </div>
  );
  const tiga = (d = angka) => <>{satu("Pre-order", d?.po ?? 0, d)}{satu("Penjualan", d?.pj ?? 0, d)}{satu("Belum dibayar", d?.belum ?? 0, d)}</>;
  const rata: React.CSSProperties = { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 };
  const abs = (s: React.CSSProperties): React.CSSProperties => ({ position: "absolute", ...s });
  const kartu = (a: Ym, latar: string, bayang = false) => { const d = angkaDari(a); return (
    <div style={{ margin: "0 16px", background: latar, borderRadius: 24, padding: "18px 18px 19px", boxShadow: bayang ? "0 -1px 6px rgba(80,65,20,.08)" : "none" }}>
      <div style={rata}>{namaBulan(a)}{rincian()}</div>
      {uang(27, d)}
      <div style={{ ...rata, marginTop: 14 }}>{tiga(d)}</div>
    </div>
  ); };
  const warna = (a: Ym) => WARNA_BULAN[((urut(kini) - urut(a)) % 3 + 3) % 3];

  const isi = () => {
    if (g === "Dompet") return (
      <div style={{ position: "relative", margin: "0 16px", background: KREM, borderRadius: "20px 26px 26px 20px", padding: "23px 22px", boxShadow: "0 3px 0 #EBDCA6" }}>
        <div aria-hidden style={abs({ inset: 7, border: "1.5px dashed rgba(42,40,32,.17)", borderRadius: "14px 20px 20px 14px", pointerEvents: "none" })} />
        <div style={{ position: "relative" }}>{namaBulan()}{uang(27)}<div style={{ ...rata, marginTop: 14 }}>{tiga()}</div></div>
        <button onClick={onRincian} style={{ ...tekan, ...abs({ right: -7, top: 24 }), height: 40, padding: "0 12px 0 14px", borderRadius: 20, background: MADU, fontSize: 13.5, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
          Rincian<span aria-hidden style={{ width: 11, height: 11, borderRadius: 6, background: KREM }} />
        </button>
      </div>
    );
    if (g === "Toples") {
      const isiMax = 134, tPo = total ? (po / total) * isiMax : 0, tPj = total ? (pj / total) * isiMax : 0;
      const bentuk = "M20 26h82c10 8 14 16 14 28v98c0 16-10 26-26 26H32c-16 0-26-10-26-26V54c0-12 4-20 14-28z";
      return (
        <div style={{ display: "flex", alignItems: "center", gap: sempit ? 12 : 18, padding: "0 20px 0 22px" }}>
          <svg width={sempit ? 88 : 110} viewBox="0 0 122 184" style={{ flex: "none" }} aria-hidden>
            <defs><clipPath id="toples-kantin"><path d={bentuk} /></clipPath></defs>
            <g clipPath="url(#toples-kantin)"><rect width="122" height="184" fill={OAT} /><rect y={180 - tPo} width="122" height={tPo} fill={t.primary} /><rect y={180 - tPo - tPj} width="122" height={tPj} fill={MADU} /></g>
            <rect x="18" y="6" width="86" height="18" rx="8" fill={ABU_TUA} /><path d={bentuk} fill="none" stroke={ABU_TUA} strokeWidth="3" />
          </svg>
          <div style={{ flex: 1, minWidth: 0 }}>
            {namaBulan()}{uang(24)}
            <div style={{ display: "flex", gap: 16, margin: "4px 0 6px" }}>{satu("Pre-order", po)}{satu("Penjualan", pj)}</div>
            <div style={rata}>{satu("Belum dibayar", belum)}{rincian()}</div>
          </div>
        </div>
      );
    }
    if (g === "Kalender") return (
      <div style={{ padding: "2px 20px 0" }}>
        <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
          <button onClick={onPilihBulan} aria-label={`Pilih bulan, sekarang ${BULAN[ym.m]} ${ym.y}`} style={{ ...tekan, flex: "none", width: sempit ? 88 : 100, height: 108, borderRadius: 20, background: OAT, overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <span style={{ width: "100%", height: 31, background: t.primary, display: "grid", placeItems: "center", fontSize: 15, fontWeight: 700 }}>{ym.y}</span>
            <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-.03em", lineHeight: 1.35, marginTop: 7 }}>{BLN[ym.m]}</span>
            <ChevronDown size={18} color={t.text2} />
          </button>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14.5, fontWeight: 500, color: t.text2 }}>Uang masuk{persenTeks && `, ${persenTeks}`}</div>
            {uang(25)}
            <div style={{ display: "flex", gap: 16, marginTop: 7 }}>{satu("Pre-order", po)}{satu("Penjualan", pj)}</div>
          </div>
        </div>
        <div style={{ ...rata, marginTop: 10 }}>
          <span style={{ fontSize: 15, fontWeight: 500 }}>Belum dibayar <b style={{ color: belum > 0 ? t.error : t.text, whiteSpace: "nowrap" }}>{angka ? rupiah(belum) : "…"}</b></span>{rincian()}
        </div>
      </div>
    );
    if (g === "Donat") {
      const d = sempit ? 100 : 116, tb = 15, r = (d - tb) / 2, kel = 2 * Math.PI * r, sum = total + belum;
      let jalan = 0;
      return (
        <div style={{ margin: "0 16px", background: OAT, borderRadius: 26, padding: sempit ? "13px 14px" : "14px 18px", display: "flex", alignItems: "center", gap: sempit ? 13 : 18 }}>
          <div style={{ position: "relative", width: d, height: d, flex: "none" }}>
            <svg width={d} height={d} aria-hidden><g transform={`rotate(-90 ${d / 2} ${d / 2})`}>
              {sum === 0 && <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke={BEIGE} strokeWidth={tb} />}
              {sum > 0 && ([[po, t.primary], [pj, MADU], [belum, ABU_TUA]] as const).map(([n, l]) => { const f = n / sum, dari = jalan; jalan += f; return n > 0 && <circle key={l} cx={d / 2} cy={d / 2} r={r} fill="none" stroke={l} strokeWidth={tb} strokeDasharray={`${Math.max(0.5, f * kel - (f < 1 ? 3 : 0))} ${kel}`} strokeDashoffset={-dari * kel} />; })}
            </g></svg>
            {angka?.persen != null && <div aria-label={`${persenTeks} dari ${angka.dari}`} style={abs({ inset: 0, display: "grid", placeItems: "center", fontSize: sempit ? 17 : 20, fontWeight: 800, letterSpacing: "-.03em" })}>{angka.persen > 0 ? "+" : angka.persen < 0 ? "−" : ""}{Math.abs(angka.persen)}%</div>}
          </div>
          <div style={{ minWidth: 0 }}>
            {namaBulan()}
            <button onClick={onRincian} aria-label="Rincian" className="flex items-center" style={{ ...tekan, minHeight: 36 }}>{uang(22)}<ChevronDown size={19} color={t.text2} style={{ transform: "rotate(-90deg)", flex: "none" }} /></button>
            {([["Pre-order", po], ["Penjualan", pj], ["Belum", belum]] as const).map(([a, n]) => <div key={a} style={{ fontSize: 13.5, lineHeight: 1.55, whiteSpace: "nowrap" }}>{a} <b style={{ color: a === "Belum" && n > 0 ? t.error : t.text }}>{angka ? rupiah(n).replace(/^Rp\s?/, "") : "…"}</b></div>)}
          </div>
        </div>
      );
    }
    return kartu(ym, tumpuk ? warna(ym) : KREM, tumpuk);
  };

  return (
    <div data-gaya={g} onTouchStart={mulai} onTouchMove={gerak} onTouchEnd={lepas} onTouchCancel={() => { jari.current = null; setX(0, true); }}
      style={{ position: "relative", overflow: "hidden", touchAction: "pan-y", padding: tumpuk ? "16px 0 4px" : "4px 0" }}>
      <style>{`@keyframes kantin-kiri{from{transform:translateX(-46px);opacity:0}}@keyframes kantin-kanan{from{transform:translateX(46px);opacity:0}}@media (prefers-reduced-motion:reduce){[data-masuk]{animation:none!important}}`}</style>
      {tumpuk && adaLama && <div aria-hidden style={abs({ left: 40, right: 40, top: 2, bottom: 24, borderRadius: 20, background: warna(geserYm(ym, -2)) })} />}
      {tumpuk && <div ref={belakang} aria-hidden style={{ ...abs({ left: 0, right: 0, top: 16 }), transformOrigin: "50% 0", transform: DIAM, pointerEvents: "none", visibility: tetangga > 0 ? "visible" : adaLama ? "visible" : "hidden" }}>
        {kartu(geserYm(ym, tetangga), warna(geserYm(ym, tetangga)))}
      </div>}
      <div ref={depan} style={{ position: "relative", willChange: "transform" }}>
        <div key={`${ym.y}-${ym.m}-${g}`} data-masuk style={arah ? { animation: `${arah < 0 ? "kantin-kiri" : "kantin-kanan"} .24s ease-out` } : undefined}>{isi()}</div>
      </div>
    </div>
  );
}
