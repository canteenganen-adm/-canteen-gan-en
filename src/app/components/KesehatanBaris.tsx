import { useMemo, useState } from "react";
import { Check, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { t } from "../../lib/theme";
import { Lembar } from "./LembarKantin";
import { hitungKesehatan, type Masalah, type Rincian } from "../../lib/kesehatan";
import type { MenuItem, Transaction } from "../../types";

/* Kesehatan di tab Kantin = TAMENG di kanan atas (pemilik 28 Des): hijau = aman; merah + gelembung "N perlu dicek" (bisa ditutup, muncul lagi hanya bila ada masalah BARU).
   Ketuk = popup DAFTAR CENTANG seperti Reminders iPhone: tiap nama satu baris dengan lingkaran di kiri; ketuk = centang (hanya di HP ini). Yang sudah dicentang saat popup dibuka disembunyikan di balik "N selesai".
   Kotak besar, tombol berbingkai, dan rel bagian DITOLAK.
   Hanya MEMBACA data yang sudah dimuat (tanpa permintaan baru, tanpa menulis). */
const KUNCI_GELEMBUNG = "ganen_kesehatan_gelembung";
const KUNCI = "ganen_kesehatan_ok";
const bacaOk = (): string[] => { try { return JSON.parse(localStorage.getItem(KUNCI) || "[]"); } catch { return []; } };
const simpanOk = (a: string[]) => { try { localStorage.setItem(KUNCI, JSON.stringify(a.slice(-400))); } catch { /* tanpa penyimpanan: muncul lagi, tidak masalah */ } };
/** Kunci lama: seluruh masalah dicentang sekaligus. Tetap dihormati. */
const kunciMasalah = (m: Masalah) => `${m.id}:${m.jumlah}`;
/** Kunci satu baris; berubah bila isinya berubah, jadi kejadian BARU muncul lagi sebagai belum dicek. */
const kunciBaris = (m: Masalah, r: Rincian) => `${m.id}|${r.judul}|${r.garis.join("|")}`;
const DAFTAR = 5;

export default function KesehatanBaris({ transactions, menus }: { transactions: Transaction[]; menus: MenuItem[] }) {
  const [buka, setBuka] = useState(false);
  const [ok, setOk] = useState<string[]>(bacaOk);
  const [selesaiAwal, setSelesaiAwal] = useState<string[]>([]); // sudah dicentang sebelum popup dibuka
  const [lihatSelesai, setLihatSelesai] = useState(false);
  const [penuh, setPenuh] = useState<string[]>([]);
  const semua = useMemo(() => hitungKesehatan(transactions, menus), [transactions, menus]);
  const dicek = (m: Masalah, r: Rincian) => ok.includes(kunciBaris(m, r)) || ok.includes(kunciMasalah(m));
  const simpan = (n: string[]) => { setOk(n); simpanOk(n); };
  const ganti = (m: Masalah, r: Rincian) => {
    const k = kunciBaris(m, r);
    if (!dicek(m, r)) return simpan([...ok, k]);
    // centang lama untuk seluruh masalah: pecah dulu jadi per baris, lalu lepas yang ini
    const dasar = ok.includes(kunciMasalah(m)) ? [...ok.filter((x) => x !== kunciMasalah(m)), ...m.rincian.map((x) => kunciBaris(m, x))] : ok;
    simpan(dasar.filter((x) => x !== k));
  };
  const belum = semua.filter((m) => m.perlu).flatMap((m) => m.rincian.filter((r) => !dicek(m, r)).map((r) => kunciBaris(m, r)));
  const perlu = belum.length, baik = perlu === 0;
  const [tutupTanda, setTutupTanda] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(KUNCI_GELEMBUNG) || "[]"); } catch { return []; } });
  const tutupGelembung = () => { setTutupTanda(belum); try { localStorage.setItem(KUNCI_GELEMBUNG, JSON.stringify(belum)); } catch { /* tanpa penyimpanan: muncul lagi, tidak masalah */ } };
  const gelembung = belum.some((k) => !tutupTanda.includes(k));
  const bukaLembar = () => {
    tutupGelembung(); setLihatSelesai(false); setPenuh([]);
    setSelesaiAwal(semua.flatMap((m) => m.rincian.filter((r) => dicek(m, r)).map((r) => kunciBaris(m, r)))); setBuka(true);
  };
  const jumlahSelesai = selesaiAwal.length;
  const bagian = semua.map((m) => ({ m, isi: m.rincian.filter((r) => lihatSelesai || !selesaiAwal.includes(kunciBaris(m, r))) })).filter((b) => b.isi.length > 0);
  const teks: React.CSSProperties = { height: 44, padding: 0, border: "none", background: "transparent", fontFamily: "inherit", fontSize: 14.5, fontWeight: 600, color: t.text2, cursor: "pointer", whiteSpace: "nowrap" };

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
        <Lembar judul="Perlu dicek" onClose={() => setBuka(false)}>
          <div style={{ padding: "0 20px", minHeight: "46dvh" }}>
            {!bagian.length && <div className="flex items-center" style={{ gap: 10, fontSize: 16, color: t.text2, padding: "22px 0" }}><ShieldCheck size={22} strokeWidth={1.7} color="#4E9A43" />Semua aman</div>}
            {bagian.map(({ m, isi }) => {
              const buka2 = penuh.includes(m.id), sisa = isi.length - DAFTAR, belumSini = isi.filter((r) => !dicek(m, r));
              return (
                <section key={m.id} style={{ paddingBottom: 14 }}>
                  <div className="flex items-center justify-between" style={{ gap: 12, minHeight: 44 }}>
                    <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-.01em", lineHeight: 1.35 }}>{m.judul}</h3>
                    {belumSini.length > 1 && <button style={teks} aria-label={`Centang semua: ${m.judul}`} onClick={() => simpan([...ok, ...belumSini.map((r) => kunciBaris(m, r))])}>Centang semua</button>}
                  </div>
                  {(buka2 ? isi : isi.slice(0, DAFTAR)).map((r, i) => {
                    const ya = dicek(m, r);
                    return (
                      <button key={i} role="checkbox" aria-checked={ya} onClick={() => ganti(m, r)}
                        style={{ display: "flex", width: "100%", gap: 14, padding: 0, border: "none", background: "transparent", fontFamily: "inherit", color: t.text, textAlign: "left", cursor: "pointer" }}>
                        <span aria-hidden style={{ flex: "none", width: 25, height: 25, marginTop: 11, boxSizing: "border-box", borderRadius: 13, border: ya ? "none" : "2px solid #C4B89F", background: ya ? "#4E9A43" : "transparent", color: "#fff", display: "grid", placeItems: "center" }}>{ya && <Check size={16} strokeWidth={3} />}</span>
                        <span style={{ flex: 1, minWidth: 0, padding: "11px 0 13px", borderTop: i ? `1px solid ${t.divider}` : "none", opacity: ya ? 0.5 : 1 }}>
                          <span style={{ display: "block", fontSize: 16, fontWeight: 600, lineHeight: "25px", overflowWrap: "anywhere" }}>{r.judul}</span>
                          {r.garis.map((g, j) => <span key={j} style={{ display: "block", fontSize: 14.5, color: t.text2, lineHeight: 1.5, overflowWrap: "anywhere" }}>{g}</span>)}
                        </span>
                      </button>
                    );
                  })}
                  {sisa > 0 && <button style={{ ...teks, marginLeft: 39 }} onClick={() => setPenuh((x) => (buka2 ? x.filter((y) => y !== m.id) : [...x, m.id]))}>{buka2 ? "Tutup sebagian" : `${sisa} lainnya`}</button>}
                </section>
              );
            })}
            {jumlahSelesai > 0 && <button style={teks} onClick={() => setLihatSelesai((x) => !x)}>{lihatSelesai ? "Sembunyikan yang selesai" : `${jumlahSelesai} selesai`}</button>}
          </div>
        </Lembar>
      )}
    </>
  );
}
