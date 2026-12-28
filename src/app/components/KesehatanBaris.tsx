import { useMemo, useState } from "react";
import { BookOpen, Check, ShieldAlert, ShieldCheck, ShoppingBag, Wallet, X } from "lucide-react";
import { t } from "../../lib/theme";
import { KREM, OAT } from "./KantinAtas";
import { Lembar } from "./LembarKantin";
import { hitungKesehatan, jumlahPerlu, type Masalah } from "../../lib/kesehatan";
import type { MenuItem, Transaction } from "../../types";

/* Kesehatan di tab Kantin = TAMENG di kanan atas (pemilik 28 Des): hijau = aman; merah + gelembung "N perlu dicek" (bisa ditutup, muncul lagi hanya bila ada masalah BARU).
   Ketuk = popup TIGA bagian (Pesanan, Bayar, Menu; daftar bergaris dengan tombol berbingkai ditolak): tiap bagian menunjukkan jumlah yang perlu dicek atau "Aman";
   isi bagian terpilih langsung terlihat, "Sudah dicek" = tandai (ketuk lagi = batal). Tarik ke atas = lebih banyak.
   Hanya MEMBACA data yang sudah dimuat (tanpa permintaan baru, tanpa menulis). */
const BAGIAN = [["Pesanan", ShoppingBag, ["total-nol", "item-murah", "kembar", "akhir-pekan"]], ["Bayar", Wallet, ["belum-lama"]], ["Menu", BookOpen, ["menu-ukuran", "menu-murah"]]] as const;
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
  const milik = (i: number, dari: Masalah[]) => dari.filter((m) => (BAGIAN[i][2] as readonly string[]).includes(m.id));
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
            <div role="tablist" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
              {BAGIAN.map(([label, Ic], i) => { const n = milik(i, belumDicek).length, on = i === bagian; return (
                <button key={label} role="tab" aria-selected={on} onClick={() => setBagian(i)}
                  style={{ border: "none", borderRadius: 22, padding: "14px 14px 13px", background: on ? KREM : OAT, color: t.text, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
                  <Ic size={21} strokeWidth={1.7} />
                  <span style={{ display: "block", fontSize: 14.5, fontWeight: 700, marginTop: 10, lineHeight: 1.35 }}>{label}</span>
                  <span style={{ display: "block", fontSize: 13, fontWeight: 500, color: n ? t.text2 : "#3F7F37" }}>{n ? `${n} temuan` : "Aman"}</span>
                </button>
              ); })}
            </div>
            {milik(bagian, semua).length === 0 && <div style={{ fontSize: 14, color: t.text2, padding: "22px 0" }}>Tidak ada yang perlu dicek.</div>}
            {milik(bagian, semua).map((m) => {
              const dicek = sudahDicek(m), penuh = rinci.includes(m.id), tampil = penuh ? m.rincian : m.rincian.slice(0, 3);
              return (
                <section key={m.id} style={{ paddingTop: 20 }}>
                  <div className="flex items-center justify-between" style={{ gap: 12 }}>
                    <div style={{ minWidth: 0, fontSize: 15, fontWeight: 700, lineHeight: 1.35 }}>{m.judul}</div>
                    <button onClick={() => ganti(m)} role="checkbox" aria-checked={dicek} aria-label={`Sudah dicek: ${m.judul}`} className="flex items-center"
                      style={{ flex: "none", height: 44, gap: 8, padding: 0, border: "none", background: "transparent", color: dicek ? "#3F7F37" : t.text2, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                      Sudah dicek<span style={{ width: 24, height: 24, borderRadius: 12, boxSizing: "border-box", display: "grid", placeItems: "center", border: dicek ? "none" : "2px solid #C9BEA8", background: dicek ? "#4E9A43" : "transparent", color: "#fff" }}>{dicek && <Check size={15} strokeWidth={3} />}</span>
                    </button>
                  </div>
                  <div style={{ opacity: dicek ? 0.5 : 1 }}>
                    {tampil.map((r, i) => (
                      <div key={i} style={{ padding: "7px 0" }}>
                        <div style={{ fontSize: 14, fontWeight: 600, overflowWrap: "anywhere" }}>{r.judul}</div>
                        {r.garis.map((g, k) => <div key={k} style={{ fontSize: 13, color: t.text2, lineHeight: 1.5, overflowWrap: "anywhere" }}>{g}</div>)}
                      </div>
                    ))}
                    {m.rincian.length > 3 && <button onClick={() => setRinci((x) => (penuh ? x.filter((y) => y !== m.id) : [...x, m.id]))} style={{ height: 44, padding: 0, border: "none", background: "transparent", fontFamily: "inherit", fontSize: 13.5, fontWeight: 700, color: t.text, cursor: "pointer" }}>{penuh ? "Tampilkan sedikit" : `${m.jumlah - 3} lainnya`}</button>}
                    {penuh && m.jumlah > m.rincian.length && <div style={{ fontSize: 13, color: t.text2 }}>…dan {m.jumlah - m.rincian.length} lainnya</div>}
                    <div style={{ fontSize: 13, color: t.text2, lineHeight: 1.45, paddingTop: 4 }}>{m.langkah}</div>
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
