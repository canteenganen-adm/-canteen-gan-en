import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { t } from "../../lib/theme";
import { TEMPAT, type Langkah, type Tempat } from "../../lib/isiPetunjuk";
import { sudahBisa } from "./PetunjukGeser";

/* Petunjuk tahun baru (pemilik 28-29 Des: bubble kecil, tanpa judul, tanpa "Oke", dan menjelaskan SEMUA fungsi): mulai 1 Jan 2027, saat sebuah tab atau popup
   PERTAMA kali dibuka, barangnya disorot satu per satu (isi: lib/isiPetunjuk.ts). Ketuk di mana saja = lanjut (kecuali langkah terakhir: harus tombol centang), panah kiri = kembali, "Lewati" = lewati halaman ini, lanjut ke tab berikutnya. Sekali per tempat per HP.
   Pemilik 30 Des: SEKALI JALAN dari Pre-order sampai Kantin begitu aplikasi dibuka (tidak menunggu tab dibuka), dan bisa DIGERET: kiri = lanjut, kanan = kembali, juga menyeberang tab.
   Barang yang sedang tidak terlihat dilompati. Diulang dari ikon orang → Panduan (`ulangSorot`, berlaku juga sebelum 1 Jan). */
/** Simulasi di Penjualan (langkah `sim`): detail true = mulai/ulang dengan keranjang kosong, false = kembalikan keranjang asli. */
export const SIMULASI = "ganen-simulasi";
/** Jumlah isi keranjang ASLI di Penjualan. Selama ada isinya, petunjuk tidak pindah tab sendiri: pindah tab mengosongkan keranjang. */
export const keranjangAsli = { isi: 0 };
let simJalan: Tempat | null = null;
const simulasi = (x: Tempat | null) => { if (x || simJalan) window.dispatchEvent(new CustomEvent(SIMULASI, { detail: !!x })); simJalan = x; };
const MULAI = Date.parse("2027-01-01T00:00:00+07:00"), KUNCI = "ganen_sorot_2027" /* ganti nama kunci = panduan mulai lagi di SEMUA HP (pemilik 1 Jan: yang sudah mencoba sebelum tanggal 1 tidak mendapat panduan) */, ULANG = "ganen-sorot";
type Ingat = { paksa?: boolean; sudah: string[] };
let ingatan: Ingat | null = null;
const baca = (): Ingat => {
  if (!ingatan) { try { ingatan = JSON.parse(localStorage.getItem(KUNCI) || "") as Ingat; } catch { ingatan = { sudah: [] }; } }
  return ingatan;
};
const simpan = (v: Ingat) => { ingatan = v; try { localStorage.setItem(KUNCI, JSON.stringify(v)); } catch { /* tetap diingat selama aplikasi terbuka */ } };
export const sorotMenunggu = (id: string) => { const v = baca(); return (!!v.paksa || Date.now() >= MULAI) && !v.sudah.includes(id); };
/** Diminta dari Akun → Panduan: live di layar DULU, Buku Panduan (teks) terbuka sesudahnya (pemilik 1 Jan). */
export const BUKU = "ganen-buku", bukuPanduan = { sesudah: false, buka: false };
export const ulangSorot = () => { bukuPanduan.sesudah = true; simpan({ paksa: true, sudah: [] }); window.dispatchEvent(new Event(ULANG)); };

type Kotak = { x: number; y: number; w: number; h: number };
const terlihat = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
/** Popup yang dikenal menang atas tab; popup lain yang terbuka = diam. */
const tempatKini = (tab: string): Tempat | undefined => {
  if (simJalan) return simJalan;
  const popup = TEMPAT.filter((x) => x.ada && [...document.querySelectorAll(x.ada)].some(terlihat));
  const layar = popup.find((x) => sorotMenunggu(x.id)) ?? popup.find((x) => !x.hal);
  if (layar) return layar;
  return document.querySelector("[role=dialog]:not([data-petunjuk])") ? undefined : TEMPAT.find((x) => x.id === tab);
};
/** Kotak barang yang benar-benar terlihat (tidak tertutup popup, tidak terpotong tepi layar). */
const cariBarang = (l: Langkah): { el: HTMLElement; k: Kotak } | null => {
  const kata = l.kata ? new RegExp(l.kata) : null, L = window.innerWidth;
  /* selektor berkoma = urutan pilihan, bukan urutan di layar */
  for (const el of (l.cari ?? "button").split(", ").flatMap((c) => [...document.querySelectorAll<HTMLElement>(c)])) {
    if (kata && !kata.test(el.innerText.trim())) continue;
    const r = el.getBoundingClientRect(), x = Math.max(r.left, 6), w = Math.min(r.right, L - 6) - x;
    if (w <= 0 || !r.height || r.top < 0 || r.bottom > window.innerHeight) continue;
    const atas = document.elementsFromPoint(x + w / 2, r.top + r.height / 2).find((e) => !e.closest("[data-petunjuk]"));
    if (atas && el.contains(atas)) return { el, k: { x, y: r.top, w, h: r.height } };
  }
  return null;
};
const ukur = (l: Langkah) => cariBarang(l)?.k ?? null;
/** Di HALAMAN (bukan popup) barang di bawah layar digulir dulu supaya ikut dijelaskan. */
const ukurGulir = (l: Langkah, hal?: boolean) => { const k = ukur(l); if (k || !hal || !l.cari) return k; const e = [...document.querySelectorAll(l.cari)].find(terlihat); if (!e) return null; e.scrollIntoView({ block: "center" }); return ukur(l); };
const sama = (a: Kotak, b: Kotak) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.w - b.w) + Math.abs(a.h - b.h) < 1;
type Tampil = { tempat: Tempat; i: number; k: Kotak };

export default function PetunjukSorot({ tab, onTab }: { tab: string; onTab: (id: string) => void }) {
  const [v, setV] = useState<Tampil | null>(null);
  const [putar, setPutar] = useState(0);
  /** Pesan penutup sesudah halaman terakhir: di mana mencari Panduan lagi, tombol OK (pemilik 1 Jan). Tidak muncul bila dimulai dari Panduan: Buku yang terbuka. */
  const [penutup, setPenutup] = useState<{ k: Kotak | null } | null>(null);
  const bukaPenutup = () => { if (bukuPanduan.sesudah) { bukaBuku(); return; } window.scrollTo(0, 0); setTimeout(() => setPenutup({ k: ukur({ nama: "", teks: "", cari: "[aria-label^=Akun]" }) }), 250); };
  const mulai = useRef<{ id: string; i: number; mundur?: boolean }>({ id: "", i: 0 });
  /** Layar yang dibuka petunjuk sendiri (langkah `buka`, mis. Tagih): sesudah dijelaskan, ditutup lalu kembali ke langkah ini (pemilik 2 Jan: "Tagih kenapa tidak masuk panduan"). */
  const pulang = useRef<{ id: string; i: number; tutup: string; sejak: number } | null>(null);
  const pulangkan = () => { const p = pulang.current; if (!p) return false; pulang.current = null; document.querySelector<HTMLElement>(p.tutup)?.click(); mulai.current = { id: p.id, i: p.i }; setV(null); return true; };
  const loncat = useRef(false), jari = useRef<{ x: number; y: number; d: number } | null>(null), habisGeser = useRef(false);
  const [geser, setGeser] = useState(0);
  const cek = useRef<(langsung?: boolean) => void>(() => {});
  useEffect(() => { const f = () => { loncat.current = true; pulang.current = null; mulai.current = { id: "", i: 0 }; setPenutup(null); setPutar((n) => n + 1); onTab(TEMPAT[0].id); }; window.addEventListener(ULANG, f); return () => window.removeEventListener(ULANG, f); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /** Tab berikutnya yang belum dijelaskan: petunjuk berjalan SENDIRI dari tab ke tab (pemilik 29 Des: "jangan harus kubuka dulu baru tahu ada panduan"). */
  const berikut = (id: string) => { const n = TEMPAT.findIndex((x) => x.id === id); return n < 0 || TEMPAT[n].ada || keranjangAsli.isi > 0 ? undefined : TEMPAT.slice(n + 1).find((x) => !x.ada && sorotMenunggu(x.id)); };
  const sebelum = (id: string) => { const n = TEMPAT.findIndex((x) => x.id === id); return n < 0 || TEMPAT[n].ada || keranjangAsli.isi > 0 ? undefined : TEMPAT.slice(0, n).reverse().find((x) => !x.ada); };
  const bukaBuku = () => { if (!bukuPanduan.sesudah) return; bukuPanduan.sesudah = false; bukuPanduan.buka = true; onTab("kantin"); window.dispatchEvent(new Event(BUKU)); };
  /** Lewati = HALAMAN INI saja, lalu lanjut ke tab berikutnya (pemilik 1 Jan); di halaman terakhir = selesai. */
  const lewati = () => { if (v) selesai(v.tempat.id); };
  const selesai = (id: string) => { simulasi(null); const lagi = berikut(id), a = baca(); if (!a.sudah.includes(id)) simpan({ ...a, sudah: [...a.sudah, id] }); if (pulangkan()) return; if (id === "tagihan") sudahBisa("utang"); setV(null); if (lagi) onTab(lagi.id); else if (id === "kantin") bukaPenutup(); else if (!TEMPAT.find((x) => x.id === id)?.ada) bukaBuku(); };

  /* Tampil sesudah barangnya diam di dua pengukuran berturut-turut; ikut bergerak bila isi layar berubah. */
  useEffect(() => {
    setV(null);
    let lalu: Tampil | null = null;
    cek.current = (langsung) => {
      if (!TEMPAT.some((x) => sorotMenunggu(x.id))) { clearInterval(id); return; }
      const tempat = tempatKini(tab);
      /* Layar yang dibuka petunjuk tidak muncul juga: tutup dan teruskan, jangan macet */
      if (pulang.current && !tempat?.ada) { if (Date.now() - pulang.current.sejak > 2500) pulangkan(); return; }
      /* Aplikasi baru dibuka: langsung ke tab pertama yang belum dijelaskan, sekali saja */
      if (!loncat.current && tempat && !tempat.ada && !keranjangAsli.isi) {
        loncat.current = true;
        const awal = TEMPAT.find((x) => !x.ada && sorotMenunggu(x.id));
        if (awal && awal.id !== tab) { onTab(awal.id); return; }
      }
      if (!tempat || !sorotMenunggu(tempat.id)) { lalu = null; setV(null); return; }
      if (mulai.current.id !== tempat.id) mulai.current = { id: tempat.id, i: 0 };
      let i = mulai.current.i, k: Kotak | null = null;
      if (mulai.current.mundur) { while (i > 0 && !(k = ukurGulir(tempat.langkah[i], tempat.hal))) i--; if (k) mulai.current = { id: tempat.id, i }; }
      for (; i < tempat.langkah.length && !(k = ukurGulir(tempat.langkah[i], tempat.hal)); i++);
      if (!k) { lalu = null; if (mulai.current.i > 0) selesai(tempat.id); else setV(null); return; }
      const kini = { tempat, i, k };
      if (langsung || (lalu && lalu.tempat === tempat && lalu.i === i && sama(lalu.k, k))) setV((s) => (s && s.tempat === tempat && s.i === i && sama(s.k, k!) ? s : kini));
      lalu = kini;
    };
    const id = setInterval(() => cek.current(), 400);
    return () => { clearInterval(id); simulasi(null); };
  }, [tab, putar]);

  /* Langkah usap: sentuhan diteruskan ke barangnya, tetapi KETUKAN di sana ditahan supaya tidak membuka layar lain. */
  const usap = !!v?.tempat.langkah[v.i].usap;
  useEffect(() => {
    if (!usap) return;
    const f = (e: MouseEvent) => { if (!(e.target as Element).closest("[data-petunjuk]")) { e.stopPropagation(); e.preventDefault(); } };
    window.addEventListener("click", f, true);
    return () => window.removeEventListener("click", f, true);
  }, [usap]);

  if (!v && penutup) {
    const p = penutup.k;
    return (
      <div data-petunjuk role="dialog" aria-label="Panduan selesai" style={{ position: "fixed", inset: 0, zIndex: 120, overflow: "hidden", background: p ? undefined : "rgba(42,40,32,.45)" }}>
        {p && <div style={{ position: "absolute", left: p.x - 4, top: p.y - 4, width: p.w + 8, height: p.h + 8, borderRadius: 14, boxShadow: "0 0 0 2000px rgba(42,40,32,.45)" }} />}
        {p && <span aria-hidden style={{ position: "absolute", left: p.x + p.w / 2 - 7, top: p.y + p.h + 11, width: 14, height: 14, borderRadius: 3, background: t.surface, transform: "rotate(45deg)" }} />}
        <div style={{ position: "absolute", right: 14, top: p ? p.y + p.h + 17 : "40%", width: Math.min(300, window.innerWidth - 28), boxSizing: "border-box", background: t.surface, borderRadius: 14, padding: "14px 16px" }}>
          <div style={{ fontSize: 15.5, fontWeight: 500, lineHeight: 1.42, color: t.text }}><b style={{ fontWeight: 700 }}>Panduan selesai.</b> Jika lupa, bisa cek lagi di ikon ini, bagian <b style={{ fontWeight: 700 }}>Panduan</b>.</div>
          <button onClick={() => setPenutup(null)} style={{ width: "100%", height: 46, marginTop: 12, borderRadius: 12, border: "none", background: t.primary, color: t.onPrimary, fontSize: 15.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>OK</button>
        </div>
      </div>
    );
  }
  if (!v) return null;
  const { tempat, i, k } = v, l = tempat.langkah[i], akhir = i === tempat.langkah.length - 1, lagi = akhir ? berikut(tempat.id) : undefined, habis = akhir && !pulang.current;
  const lanjut = () => {
    if (l.ketuk) {
      if (!simJalan) simulasi(tempat);
      cariBarang(l)?.el.click();
      if (akhir) { selesai(tempat.id); return; }
      mulai.current = { id: tempat.id, i: i + 1 }; setV(null); return; // tunggu layarnya berubah; pengukuran berikutnya memunculkan langkah lanjutannya
    }
    const layar = l.buka ? TEMPAT.find((x) => x.id === l.buka) : undefined, tombol = layar?.tutup && sorotMenunggu(layar.id) ? cariBarang(l)?.el : undefined;
    if (layar?.tutup && tombol) { pulang.current = { id: tempat.id, i: i + 1, tutup: layar.tutup, sejak: Date.now() }; setV(null); tombol.click(); return; }
    mulai.current = { id: tempat.id, i: i + 1 }; if (akhir) selesai(tempat.id); else cek.current(true);
  };
  /** Langkah sebelumnya yang masih terlihat; di dalam simulasi yang layarnya sudah berganti = ulang simulasi dari awal. */
  const kembali = () => {
    let j = i - 1; while (j >= 0 && !cariBarang(tempat.langkah[j])) j--;
    if (simJalan && j < 0) { j = tempat.langkah.findIndex((x) => x.sim); simulasi(tempat); }
    if (j < 0) { // langkah pertama: kembali ke tab sebelumnya
      const p = sebelum(tempat.id); if (!p) return;
      simpan({ ...baca(), sudah: baca().sudah.filter((x) => x !== p.id) });
      mulai.current = { id: p.id, i: p.langkah.length - 1, mundur: true }; setV(null); onTab(p.id); return;
    }
    mulai.current = { id: tempat.id, i: j }; if (simJalan) setV(null); else cek.current(true);
  };
  const bisaKembali = i > 0 || !!sebelum(tempat.id);
  /* Digeret: bubble ikut jari; lewat 45px = pindah. Sentuhan di barang yang boleh diusap tetap milik barangnya. */
  const geret = {
    onPointerDown: (e: React.PointerEvent) => { jari.current = { x: e.clientX, y: e.clientY, d: 0 }; habisGeser.current = false; },
    onPointerMove: (e: React.PointerEvent) => { const s = jari.current; if (!s) return; s.d = e.clientX - s.x; if (Math.abs(s.d) > 8 && Math.abs(s.d) > Math.abs(e.clientY - s.y)) { habisGeser.current = true; setGeser(s.d); } },
    onPointerUp: () => { const s = jari.current; jari.current = null; setGeser(0); if (!s || !habisGeser.current) return; setTimeout(() => { habisGeser.current = false; }, 50); if (s.d < -45 && (!habis || lagi)) lanjut(); else if (s.d > 45 && bisaKembali) kembali(); },
    onPointerCancel: () => { jari.current = null; setGeser(0); },
    onClickCapture: (e: React.MouseEvent) => { if (habisGeser.current) { habisGeser.current = false; e.stopPropagation(); e.preventDefault(); } },
  };
  const L = window.innerWidth, lebar = Math.min(300, L - 28), kiri = Math.max(14, Math.min(k.x - 4, L - lebar - 14)), bawah = k.y + k.h + 170 < window.innerHeight;
  const ujung = Math.max(kiri + 14, Math.min(k.x + Math.min(k.w / 2, 40) - 7, kiri + lebar - 28));
  return (
    <div data-petunjuk role="dialog" aria-label="Petunjuk" {...geret} onClick={habis || usap ? undefined : lanjut} style={{ position: "fixed", inset: 0, zIndex: 120, overflow: "hidden", cursor: "pointer", touchAction: "none", pointerEvents: usap ? "none" : "auto" }}>
      <style>{"@keyframes jari-kiri{0%{opacity:0;transform:translateX(70px)}20%{opacity:1}75%{opacity:1;transform:translateX(-70px)}100%{opacity:0;transform:translateX(-70px)}}@keyframes jari-kanan{0%{opacity:0;transform:translateX(-70px)}20%{opacity:1}75%{opacity:1;transform:translateX(70px)}100%{opacity:0;transform:translateX(70px)}}"}</style>
      <div style={{ position: "absolute", left: k.x - 4, top: k.y - 4, width: k.w + 8, height: k.h + 8, borderRadius: 14, boxShadow: "0 0 0 2000px rgba(42,40,32,.45)" }} />
      {usap && [{ left: 0, right: 0, top: 0, height: k.y }, { left: 0, right: 0, top: k.y + k.h, bottom: 0 }].map((s, n) => <div key={n} aria-hidden style={{ position: "absolute", pointerEvents: "auto", ...s }} />)}
      {l.gerak && <span key={i} aria-hidden data-jari style={{ position: "absolute", left: k.x + k.w / 2 - 17, top: k.y + k.h / 2 - 17, width: 34, height: 34, borderRadius: 999, background: "rgba(42,40,32,.35)", border: "3px solid #fff", boxSizing: "border-box", animation: `jari-${l.gerak} 1.8s ease-in-out 3 both` }} />}
      <span aria-hidden style={{ position: "absolute", left: ujung, ...(bawah ? { top: k.y + k.h + 11 } : { top: k.y - 25 }), width: 14, height: 14, borderRadius: 3, background: t.surface, transform: "rotate(45deg)" }} />
      <div style={{ position: "absolute", left: kiri, width: lebar, boxSizing: "border-box", ...(bawah ? { top: k.y + k.h + 17 } : { bottom: window.innerHeight - k.y + 17 }), background: t.surface, borderRadius: 14, padding: "12px 8px 6px 16px", pointerEvents: "auto", touchAction: "none", userSelect: "none", transform: `translateX(${geser}px)`, transition: geser ? "none" : "transform .2s ease-out" }}>
        <div aria-live="polite" style={{ fontSize: 15.5, fontWeight: 500, lineHeight: 1.42, color: t.text, paddingRight: 8 }}><b style={{ fontWeight: 700 }}>{l.nama}:</b> {l.teks}{l.sim && <span style={{ display: "block", fontSize: 13.5, color: t.text2 }}>Hanya contoh, tidak dicatat.</span>}</div>
        <div className="flex items-center justify-between">
          {akhir ? <span /> : <button onClick={(e) => { e.stopPropagation(); lewati(); }} style={{ height: 44, padding: 0, border: "none", background: "transparent", fontFamily: "inherit", fontSize: 14, fontWeight: 500, color: t.text2, cursor: "pointer" }}>Lewati</button>}
          <span className="flex">
          {bisaKembali && <button aria-label="Kembali" onClick={(e) => { e.stopPropagation(); kembali(); }} style={{ width: 44, height: 44, border: "none", background: "transparent", padding: 0, cursor: "pointer", display: "grid", placeItems: "center" }}>
            <span style={{ width: 34, height: 34, borderRadius: 10, background: t.divider, color: t.text, display: "grid", placeItems: "center" }}><ChevronLeft size={20} strokeWidth={2.4} /></span>
          </button>}
          <button aria-label={habis ? "Selesai" : "Lanjut"} onClick={(e) => { e.stopPropagation(); lanjut(); }} style={{ minWidth: 44, height: 44, border: "none", background: "transparent", padding: lagi ? "0 5px" : 0, cursor: "pointer", display: "grid", placeItems: "center", fontFamily: "inherit", fontSize: 14, fontWeight: 700 }}>
            <span className="flex items-center justify-center" style={{ minWidth: 34, height: 34, boxSizing: "border-box", padding: lagi ? "0 6px 0 12px" : 0, borderRadius: 10, background: t.primary, color: t.onPrimary }}>{lagi?.judul}{habis && !lagi && !l.buka ? <Check size={18} strokeWidth={2.6} /> : <ChevronRight size={20} strokeWidth={2.4} />}</span>
          </button>
          </span>
        </div>
      </div>
    </div>
  );
}
