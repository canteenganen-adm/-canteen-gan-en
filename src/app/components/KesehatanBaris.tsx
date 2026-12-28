import { useMemo, useState } from "react";
import { Check, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { t } from "../../lib/theme";
import RailKategori from "./RailKategori";
import { Lembar } from "./LembarKantin";
import { hitungKesehatan, jumlahPerlu, type Masalah } from "../../lib/kesehatan";
import type { MenuItem, Transaction } from "../../types";

/* Kesehatan di tab Kantin = TAMENG di kanan atas (pemilik 28 Des): hijau = aman; merah + gelembung "N perlu dicek" (bisa ditutup, muncul lagi hanya bila ada masalah BARU).
   Ketuk = popup TIGA bagian (Pesanan, Bayar, Menu) memakai rel yang sama dengan layar lain, TANPA kotak; angka di rel = yang belum dicek; tulisan besar dan lega;
   isi bagian terpilih langsung terlihat, "Sudah dicek" = tandai (ketuk lagi = batal). Tarik ke atas = lebih banyak.
   Hanya MEMBACA data yang sudah dimuat (tanpa permintaan baru, tanpa menulis). */
const BAGIAN = [["Pesanan", ["total-nol", "item-murah", "kembar", "akhir-pekan"]], ["Bayar", ["belum-lama"]], ["Menu", ["menu-ukuran", "menu-murah"]]] as const;
const KUNCI_GELEMBUNG = "ganen_kesehatan_gelembung";
const KUNCI = "ganen_kesehatan_ok";
const bacaOk = (): string[] => { try { return JSON.parse(localStorage.getItem(KUNCI) || "[]"); } catch { return []; } };
const simpanOk = (a: string[]) => { try { localStorage.setItem(KUNCI, JSON.stringify(a.slice(-60))); } catch { /* tanpa penyimpanan: muncul lagi, tidak masalah */ } };
/** Kunci berubah bila jumlahnya berubah, jadi masalah BARU yang sejenis muncul lagi sebagai belum dicek. */
const kunciMasalah = (m: Masalah) => `${m.id}:${m.jumlah}`;

export default function KesehatanBaris({ transactions, menus }: { transactions: Transaction[]; menus: MenuItem[] }) {
  const [buka, setBuka] = useState(false);
  const [rinci, setRinci] = useState<string[]>([]); // masalah yang semua rinciannya dibuka
  const [bagian, setBagian] = useState(0);
  const [ok, setOk] = useState<string[]>(bacaOk);
  const semua = useMemo(() => hitungKesehatan(transactions, menus), [transactions, menus]);
  const belumDicek = semua.filter((m) => !ok.includes(kunciMasalah(m)));
  const perlu = jumlahPerlu(belumDicek);
  const sudahDicek = (m: Masalah) => ok.includes(kunciMasalah(m));
  const ganti = (m: Masalah) => setOk((prev) => { const k = kunciMasalah(m); const n = prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]; simpanOk(n); return n; });
  const baik = perlu === 0;

  const tanda = belumDicek.map(kunciMasalah).join("|");
  const [tutupTanda, setTutupTanda] = useState(() => { try { return localStorage.getItem(KUNCI_GELEMBUNG) || ""; } catch { return ""; } });
  const tutupGelembung = () => { setTutupTanda(tanda); try { localStorage.setItem(KUNCI_GELEMBUNG, tanda); } catch { /* tanpa penyimpanan: muncul lagi, tidak masalah */ } };
  const gelembung = !baik && belumDicek.some((m) => !tutupTanda.split("|").includes(kunciMasalah(m)));
  const milik = (i: number, dari: Masalah[]) => dari.filter((m) => (BAGIAN[i][1] as readonly string[]).includes(m.id));
  const bukaLembar = () => { tutupGelembung(); setBagian(Math.max(0, BAGIAN.findIndex((_, i) => milik(i, belumDicek).length > 0))); setBuka(true); };

  return (
    <>
      <button className="kantin-ikon" onClick={bukaLembar} aria-label={`Kesehatan, ${baik ? "semua baik" : `${perlu} perlu dicek`}`} style={{ color: baik ? "#4E9A43" : t.error }}>
        {baik ? <ShieldCheck size={23} strokeWidth={1.7} /> : <ShieldAlert size={23} strokeWidth={1.9} />}
      </button>
      {gelembung && !buka && (
        <div className="kantin-gelembung" role="status">
          <button onClick={bukaLembar}>{perlu} perlu dicek</button>
          <button aria-label="Tutup pemberitahuan" onClick={tutupGelembung} style={{ color: t.text2 }}><X size={15} strokeWidth={2.2} /></button>
        </div>
      )}
      {buka && (
        <Lembar judul="Kesehatan" onClose={() => setBuka(false)}>
          <div style={{ padding: "0 20px", minHeight: "46dvh" }}>
            <div style={{ margin: "-4px -10px 0" }}><RailKategori<string> pilihan={BAGIAN.map(([label], i) => { const n = milik(i, belumDicek).length; return { id: String(i), label: n ? `${label} ${n}` : label }; })} nilai={String(bagian)} onPilih={(v) => setBagian(Number(v))} /></div>
            {milik(bagian, semua).length === 0 && <div className="flex items-center" style={{ gap: 10, fontSize: 16, color: t.text2, padding: "26px 0" }}><ShieldCheck size={22} strokeWidth={1.7} color="#4E9A43" />Aman</div>}
            {milik(bagian, semua).map((m) => {
              const dicek = sudahDicek(m), penuh = rinci.includes(m.id), tampil = penuh ? m.rincian : m.rincian.slice(0, 3);
              return (
                <section key={m.id} style={{ padding: "22px 0 10px" }}>
                  <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.01em", lineHeight: 1.35 }}>{m.judul}</div>
                  <div style={{ fontSize: 15, color: t.text2, lineHeight: 1.5, marginTop: 4 }}>{m.langkah}</div>
                  <div style={{ display: "grid", gap: 20, padding: "20px 0 6px", opacity: dicek ? 0.5 : 1 }}>
                    {tampil.map((r, i) => (
                      <div key={i} style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.4, overflowWrap: "anywhere" }}>{r.judul}</div>
                        {r.garis.map((g, k) => <div key={k} style={{ fontSize: 15, color: t.text2, lineHeight: 1.55, marginTop: 2, overflowWrap: "anywhere" }}>{g}</div>)}
                      </div>
                    ))}
                  </div>
                  {penuh && m.jumlah > m.rincian.length && <div style={{ fontSize: 15, color: t.text2, paddingTop: 12 }}>…dan {m.jumlah - m.rincian.length} lainnya</div>}
                  <div className="flex items-center justify-between" style={{ gap: 12, marginTop: 14 }}>
                    <button className="kantin-pilih" onClick={() => ganti(m)} role="checkbox" aria-checked={dicek} aria-label={`Sudah dicek: ${m.judul}`}
                      style={{ padding: "0 18px", fontSize: 15, background: dicek ? t.successBg : t.primary, color: dicek ? t.successText : t.text }}>{dicek && <Check size={17} strokeWidth={2.6} />}Sudah dicek</button>
                    {m.rincian.length > 3 && <button className="kantin-pilih" style={{ background: "none", padding: 0, fontSize: 15 }} onClick={() => setRinci((x) => (penuh ? x.filter((y) => y !== m.id) : [...x, m.id]))}>{penuh ? "Tutup sebagian" : `${m.jumlah - 3} lainnya`}</button>}
                  </div>
                </section>
              );
            })}
          </div>
        </Lembar>
      )}
    </>
  );
}
