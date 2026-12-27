import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { rupiah } from "../../lib/format";
import { t } from "../../lib/theme";

/* Bagian atas tab Kantin (pemilik 28 Des: "bisa terapin semua gak"): SEPULUH bentuk untuk angka yang sama, dipilih per HP di Akun → Tampilan.
   Geser kiri/kanan di mana saja = ganti bulan; ketuk nama bulan = pilih bulan. Warna: krem, oat, beige, abu (tanpa hijau/merah muda/putih). */

export const GAYA = ["Kartu", "Dompet", "Tumpukan", "Kipas", "Toples", "Amplop", "Kalender", "Polos", "Donat", "Deretan"] as const;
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
const BLN = BULAN.map((b) => b.slice(0, 3));

export interface AngkaBulan { po: number; pj: number; belum: number; persen: number | null; dari: string }
export interface Ym { y: number; m: number }
const geserYm = (a: Ym, d: number): Ym => { const v = a.y * 12 + a.m + d; return { y: Math.floor(v / 12), m: v % 12 }; };
const urut = (a: Ym) => a.y * 12 + a.m;

export default function KantinAtas({ gaya, ym, kini, awal, angka, onYm, onPilihBulan, onRincian }: {
  gaya: string; ym: Ym; kini: Ym; awal: Ym; angka: AngkaBulan | null; onYm: (a: Ym) => void; onPilihBulan: () => void; onRincian: () => void;
}) {
  const g = gaya === GAYA_BERGANTI ? gayaHariIni() : gaya;
  const [lebar, setLebar] = useState(() => window.innerWidth);
  useEffect(() => { const f = () => setLebar(window.innerWidth); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const w = Math.min(lebar, 460);
  const sempit = w < 400;

  const po = angka?.po ?? 0, pj = angka?.pj ?? 0, belum = angka?.belum ?? 0, total = po + pj;
  const rp = (n: number) => (angka ? rupiah(n) : "…");
  const rpKecil = (n: number) => (angka ? (sempit ? rupiah(n).replace(/^Rp\s?/, "") : rupiah(n)) : "…");
  const persenTeks = angka?.persen == null ? "" : angka.persen === 0 ? `sama dengan ${angka.dari}` : `${angka.persen > 0 ? "naik" : "turun"} ${Math.abs(angka.persen)}%`;

  /* ---- geser: isi mengikuti jari, lalu bulan berganti ---- */
  const depan = useRef<HTMLDivElement>(null);
  const jari = useRef<{ x: number; y: number; dx: number; datar: boolean | null } | null>(null);
  const [arah, setArah] = useState(0);
  const adaBaru = urut(ym) < urut(kini), adaLama = urut(ym) > urut(awal);
  const setX = (x: number, halus: boolean) => {
    const el = depan.current; if (!el) return;
    el.style.transition = halus ? "transform .17s ease-out" : "none";
    el.style.transform = x ? `translateX(${x}px)${g === "Tumpukan" ? ` rotate(${x / 45}deg)` : ""}` : "";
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
    setX((dx > 0 ? adaLama : adaBaru) ? dx : dx / 5, false);
  };
  const lepas = () => {
    const j = jari.current; jari.current = null; if (!j?.datar) return;
    const d = j.dx > 60 && adaLama ? -1 : j.dx < -60 && adaBaru ? 1 : 0;
    if (!d) { setX(0, true); return; }
    setX(d < 0 ? w : -w, true);
    setTimeout(() => { setArah(d); onYm(geserYm(ym, d)); }, 150);
  };
  useEffect(() => { setX(0, false); /* bulan baru mulai dari tempatnya; animasi masuk lewat CSS */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ym.y, ym.m, g]);

  /* ---- potongan bersama ---- */
  const tekan: React.CSSProperties = { border: "none", background: "transparent", fontFamily: "inherit", color: t.text, cursor: "pointer", padding: 0 };
  const NamaBulan = () => (
    <button onClick={onPilihBulan} aria-label={`Pilih bulan, sekarang ${BULAN[ym.m]} ${ym.y}`} className="flex items-center"
      style={{ ...tekan, gap: 4, minHeight: 44, margin: "-10px 0", fontSize: 16, fontWeight: 700, whiteSpace: "nowrap" }}>
      {BULAN[ym.m]} {ym.y}<ChevronDown size={17} strokeWidth={2.2} color={t.text2} />
    </button>
  );
  const Rincian = ({ latar = t.primary as string }) => (
    <button onClick={onRincian} style={{ ...tekan, height: 44, padding: "0 17px", borderRadius: 22, background: latar, fontSize: 15, fontWeight: 700, flex: "none" }}>Rincian</button>
  );
  const Total = ({ z }: { z: number }) => (
    <div aria-label="Uang masuk" style={{ fontSize: `min(${z}px, ${((z / 414) * 100 * (sempit ? 0.94 : 1)).toFixed(2)}vw)`, fontWeight: 800, letterSpacing: "-.035em", lineHeight: 1.35, whiteSpace: "nowrap" }}>{rp(total)}</div>
  );
  const Angka = ({ a, n, merah }: { a: string; n: number; merah?: boolean }) => (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: sempit ? 13 : 14, fontWeight: 500, color: t.text2, whiteSpace: "nowrap" }}>{a}</div>
      <div style={{ fontSize: sempit ? 15 : n >= 10_000_000 ? 15 : 16, fontWeight: 700, letterSpacing: "-.02em", color: merah && n > 0 ? t.error : t.text, whiteSpace: "nowrap" }}>{rpKecil(n)}</div>
    </div>
  );
  const Tiga = () => <><Angka a="Pre-order" n={po} /><Angka a="Penjualan" n={pj} /><Angka a="Belum dibayar" n={belum} merah /></>;
  const rata: React.CSSProperties = { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 };
  const abs = (s: React.CSSProperties): React.CSSProperties => ({ position: "absolute", ...s });

  const isi = () => {
    if (g === "Dompet") return (
      <div style={{ position: "relative", margin: "0 16px", background: KREM, borderRadius: "22px 30px 30px 22px", padding: "22px 22px 24px", boxShadow: "0 3px 0 #EBDCA6" }}>
        <div aria-hidden style={abs({ inset: 8, border: "1.5px dashed rgba(42,40,32,.17)", borderRadius: "16px 23px 23px 16px", pointerEvents: "none" })} />
        <div style={{ position: "relative" }}><NamaBulan /><Total z={33} /><div style={{ ...rata, marginTop: 12 }}><Tiga /></div></div>
        <button onClick={onRincian} style={{ ...tekan, ...abs({ right: -16, top: 34 }), height: 50, padding: "0 20px 0 13px", borderRadius: "25px 0 0 25px", background: MADU, fontSize: 15, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
          <span aria-hidden style={{ width: 12, height: 12, borderRadius: 6, background: KREM }} />Rincian
        </button>
      </div>
    );
    if (g === "Kipas") return (
      <div style={{ padding: "2px 16px 12px" }}>
        <div style={{ ...rata, padding: "0 4px" }}><div><NamaBulan /><Total z={33} /></div><Rincian /></div>
        <div style={{ display: "flex", marginTop: 12 }}>
          {([["Penjualan", pj, ABU, -5, 6], ["Belum dibayar", belum, BEIGE, 0, 0], ["Pre-order", po, KREM, 5, 6]] as const).map(([a, n, l, r, y], i) => (
            <div key={a} style={{ flex: "1 1 0", minWidth: 0, marginLeft: i ? -7 : 0, height: 92, background: l, borderRadius: 20, padding: sempit ? "14px 9px" : "14px 11px", transform: `translateY(${y}px) rotate(${r}deg)`, boxShadow: "-2px 2px 8px rgba(80,65,20,.10)" }}>
              <Angka a={a} n={n} merah={a === "Belum dibayar"} />
            </div>
          ))}
        </div>
      </div>
    );
    if (g === "Toples") {
      const isiMax = 134, tPo = total ? (po / total) * isiMax : 0, tPj = total ? (pj / total) * isiMax : 0;
      const bentuk = "M20 26h82c10 8 14 16 14 28v98c0 16-10 26-26 26H32c-16 0-26-10-26-26V54c0-12 4-20 14-28z";
      return (
        <div style={{ display: "flex", alignItems: "center", gap: sempit ? 12 : 18, padding: "0 20px" }}>
          <svg width={sempit ? 92 : 118} viewBox="0 0 122 184" style={{ flex: "none" }} aria-hidden>
            <defs><clipPath id="toples-kantin"><path d={bentuk} /></clipPath></defs>
            <g clipPath="url(#toples-kantin)"><rect width="122" height="184" fill={OAT} /><rect y={180 - tPo} width="122" height={tPo} fill={t.primary} /><rect y={180 - tPo - tPj} width="122" height={tPj} fill={MADU} /></g>
            <rect x="18" y="6" width="86" height="18" rx="8" fill={ABU_TUA} /><path d={bentuk} fill="none" stroke={ABU_TUA} strokeWidth="3" />
          </svg>
          <div style={{ flex: 1, minWidth: 0 }}>
            <NamaBulan /><Total z={29} />
            <div style={{ display: "flex", gap: 14, margin: "5px 0 9px" }}><Angka a="Pre-order" n={po} /><Angka a="Penjualan" n={pj} /></div>
            <div style={rata}><Angka a="Belum dibayar" n={belum} merah /><Rincian /></div>
          </div>
        </div>
      );
    }
    if (g === "Amplop") return (
      <div style={{ position: "relative", margin: "0 16px", background: KREM, borderRadius: 22, overflow: "hidden" }}>
        <svg viewBox="0 0 382 80" preserveAspectRatio="none" style={abs({ left: 0, top: 0, width: "100%", height: 80 })} aria-hidden><path d="M0 0H382L205 74Q191 80 177 74Z" fill="#F3E0A0" /></svg>
        <div style={{ position: "relative", padding: "11px 18px 14px", textAlign: "center" }}>
          <div style={{ display: "flex", justifyContent: "center" }}><NamaBulan /></div>
          <button onClick={onRincian} aria-label="Rincian" style={{ ...tekan, marginTop: 38, display: "inline-flex", alignItems: "center", gap: 4 }}><Total z={34} /><ChevronDown size={20} color={t.text2} style={{ transform: "rotate(-90deg)" }} /></button>
          <div style={{ ...rata, marginTop: 6, textAlign: "left" }}><Tiga /></div>
        </div>
      </div>
    );
    if (g === "Kalender") return (
      <div style={{ padding: "2px 20px 0" }}>
        <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
          <button onClick={onPilihBulan} aria-label={`Pilih bulan, sekarang ${BULAN[ym.m]} ${ym.y}`} style={{ ...tekan, flex: "none", width: sempit ? 92 : 112, height: 126, borderRadius: 22, background: OAT, overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <span style={{ width: "100%", height: 36, background: t.primary, display: "grid", placeItems: "center", fontSize: 15, fontWeight: 700 }}>{ym.y}</span>
            <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-.03em", lineHeight: 1.35, marginTop: 9 }}>{BLN[ym.m]}</span>
            <ChevronDown size={18} color={t.text2} />
          </button>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14.5, fontWeight: 500, color: t.text2 }}>Uang masuk{persenTeks && `, ${persenTeks}`}</div>
            <Total z={32} />
            <div style={{ display: "flex", gap: 16, marginTop: 7 }}><Angka a="Pre-order" n={po} /><Angka a="Penjualan" n={pj} /></div>
          </div>
        </div>
        <div style={{ ...rata, marginTop: 10 }}>
          <span style={{ fontSize: 16, fontWeight: 500 }}>Belum dibayar <b style={{ color: belum > 0 ? t.error : t.text, whiteSpace: "nowrap" }}>{rp(belum)}</b></span><Rincian />
        </div>
      </div>
    );
    if (g === "Polos") return (
      <div style={{ padding: "0 20px" }}>
        <div style={rata}><NamaBulan /><Rincian /></div>
        <Total z={42} />
        <div aria-hidden style={{ display: "flex", gap: 4, margin: "8px 0 12px" }}>
          {total + belum === 0 ? <span style={{ flex: 1, height: 14, borderRadius: 7, background: OAT }} /> : ([[po, t.primary], [pj, MADU], [belum, ABU_TUA]] as const).map(([n, l]) => n > 0 && <span key={l} style={{ flex: `${n} 1 0`, minWidth: 6, height: 14, borderRadius: 7, background: l }} />)}
        </div>
        <div style={rata}><Tiga /></div>
      </div>
    );
    if (g === "Donat") {
      const d = sempit ? 108 : 130, tb = 17, r = (d - tb) / 2, kel = 2 * Math.PI * r, sum = total + belum;
      let jalan = 0;
      return (
        <div style={{ margin: "0 16px", background: OAT, borderRadius: 26, padding: sempit ? "16px 14px" : "16px 18px", display: "flex", alignItems: "center", gap: sempit ? 13 : 18 }}>
          <div style={{ position: "relative", width: d, height: d, flex: "none" }}>
            <svg width={d} height={d} aria-hidden><g transform={`rotate(-90 ${d / 2} ${d / 2})`}>
              {sum === 0 && <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke={BEIGE} strokeWidth={tb} />}
              {sum > 0 && ([[po, t.primary], [pj, MADU], [belum, ABU_TUA]] as const).map(([n, l]) => { const f = n / sum, dari = jalan; jalan += f; return n > 0 && <circle key={l} cx={d / 2} cy={d / 2} r={r} fill="none" stroke={l} strokeWidth={tb} strokeDasharray={`${Math.max(0.5, f * kel - (f < 1 ? 3 : 0))} ${kel}`} strokeDashoffset={-dari * kel} />; })}
            </g></svg>
            {angka?.persen != null && <div aria-label={`${persenTeks} dari ${angka.dari}`} style={abs({ inset: 0, display: "grid", placeItems: "center", fontSize: sempit ? 17 : 20, fontWeight: 800, letterSpacing: "-.03em" })}>{angka.persen > 0 ? "+" : angka.persen < 0 ? "−" : ""}{Math.abs(angka.persen)}%</div>}
          </div>
          <div style={{ minWidth: 0 }}>
            <NamaBulan />
            <button onClick={onRincian} aria-label="Rincian" className="flex items-center" style={{ ...tekan, minHeight: 40 }}><Total z={25} /><ChevronDown size={19} color={t.text2} style={{ transform: "rotate(-90deg)", flex: "none" }} /></button>
            {([["Pre-order", po], ["Penjualan", pj], ["Belum", belum]] as const).map(([a, n]) => <div key={a} style={{ fontSize: 15, lineHeight: 1.6, whiteSpace: "nowrap" }}>{a} <b style={{ color: a === "Belum" && n > 0 ? t.error : t.text }}>{angka ? rupiah(n).replace(/^Rp\s?/, "") : "…"}</b></div>)}
          </div>
        </div>
      );
    }
    if (g === "Deretan") return (
      <div style={{ padding: "0 20px" }}>
        <div style={rata}><Total z={37} /><Rincian latar={BEIGE} /></div>
        <div style={{ ...rata, marginTop: 10, background: KREM, borderRadius: 20, padding: "12px 15px" }}><Tiga /></div>
      </div>
    );
    return ( /* Kartu dan Tumpukan: kartu yang sama; Tumpukan punya kartu bulan lain di belakangnya */
      <div style={{ margin: "0 16px", background: KREM, borderRadius: 25, padding: "15px 18px 16px", boxShadow: g === "Tumpukan" ? "0 -1px 6px rgba(80,65,20,.07)" : "none" }}>
        <div style={rata}><NamaBulan /><Rincian /></div>
        <Total z={34} />
        <div style={{ ...rata, marginTop: 9 }}><Tiga /></div>
      </div>
    );
  };

  /* Deretan: nama bulan berjajar, digulir sendiri; bulan terpilih di kanan */
  const deret = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = deret.current?.querySelector<HTMLElement>("[aria-current]"); const k = deret.current; if (el && k) k.scrollLeft = el.offsetLeft - k.clientWidth / 2 + el.offsetWidth / 2; }, [g, ym.y, ym.m]);
  const daftar = Array.from({ length: urut(kini) - urut(awal) + 1 }, (_, i) => geserYm(awal, i));

  return (
    <div data-gaya={g} onTouchStart={mulai} onTouchMove={gerak} onTouchEnd={lepas} onTouchCancel={() => { jari.current = null; setX(0, true); }}
      style={{ position: "relative", overflow: "hidden", touchAction: "pan-y", padding: "4px 0 8px" }}>
      <style>{`@keyframes kantin-kiri{from{transform:translateX(-46px);opacity:0}}@keyframes kantin-kanan{from{transform:translateX(46px);opacity:0}}@keyframes kantin-naik{from{transform:translateY(-20px) scale(.93);opacity:.5}}@media (prefers-reduced-motion:reduce){[data-masuk]{animation:none!important}}`}</style>
      {g === "Deretan" && (
        <div ref={deret} data-gulir="1" style={{ position: "relative", display: "flex", gap: 3, overflowX: "auto", scrollbarWidth: "none", padding: "0 16px 6px" }}>
          {daftar.map((a) => { const on = urut(a) === urut(ym); return (
            <button key={urut(a)} aria-current={on || undefined} onClick={() => { setArah(Math.sign(urut(a) - urut(ym))); onYm(a); }}
              style={{ ...tekan, flex: "none", height: 44, padding: "0 15px", borderRadius: 22, background: on ? t.primary : "transparent", color: on ? t.text : t.text2, fontSize: 16, fontWeight: on ? 800 : 600, marginLeft: a === daftar[0] ? "auto" : 0 }}>{BLN[a.m]}{a.y !== kini.y ? ` ${String(a.y).slice(2)}` : ""}</button>
          ); })}
        </div>
      )}
      {g === "Tumpukan" && <div style={{ height: 21 }} aria-hidden>
        <div style={abs({ left: 40, right: 40, top: 4, bottom: 26, borderRadius: 22, background: ABU })} /><div style={abs({ left: 28, right: 28, top: 14, bottom: 17, borderRadius: 23, background: BEIGE })} />
      </div>}
      <div ref={depan} style={{ position: "relative", willChange: "transform" }}>
        <div key={`${ym.y}-${ym.m}-${g}`} data-masuk style={arah ? { animation: `${g === "Tumpukan" ? "kantin-naik" : arah < 0 ? "kantin-kiri" : "kantin-kanan"} .24s ease-out` } : undefined}>{isi()}</div>
      </div>
    </div>
  );
}
