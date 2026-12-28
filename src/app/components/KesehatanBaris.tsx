import { useEffect, useMemo, useState } from "react";
import { Check, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { t, BAR_BAWAH } from "../../lib/theme";
import { Lembar } from "./LembarKantin";
import { hitungKesehatan, type Masalah, type Rincian } from "../../lib/kesehatan";
import type { MenuItem, Transaction } from "../../types";

/* Kesehatan di tab Kantin = TAMENG di kanan atas (pemilik 28 Des): hijau = aman; merah + gelembung "N perlu dicek" (bisa ditutup, muncul lagi hanya bila ada masalah BARU).
   Ketuk = popup DAFTAR CENTANG seperti Reminders iPhone: judul bagian kecil dan redup, tiap nama + SATU baris pendek; ketuk lingkaran = centang (hanya di HP ini), ketuk namanya = keterangan lengkap. SATU "Centang semua" di bawah (di tiap judul = numpuk). Yang sudah dicentang saat popup dibuka disembunyikan di balik "N selesai".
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
  const [rinci, setRinci] = useState(""); // satu baris yang keterangannya dibuka
  const [penuh, setPenuh] = useState<string[]>([]);
  const semua = useMemo(() => hitungKesehatan(transactions, menus), [transactions, menus]);
  const dicek = (m: Masalah, r: Rincian) => ok.includes(kunciBaris(m, r)) || ok.includes(kunciMasalah(m));
  const simpan = (n: string[]) => { setOk(n); simpanOk(n); };
  /* Kecentang tidak sengaja: bar Urungkan 6 detik (centang langsung tersimpan, tanpa tombol Simpan) */
  const [urung, setUrung] = useState<{ dulu: string[]; n: number } | null>(null);
  useEffect(() => { if (!urung) return; const id = setTimeout(() => setUrung(null), 6000); return () => clearTimeout(id); }, [urung]);
  const ganti = (m: Masalah, r: Rincian) => {
    const k = kunciBaris(m, r);
    if (!dicek(m, r)) { setUrung({ dulu: ok, n: 1 }); return simpan([...ok, k]); }
    setUrung(null);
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
    tutupGelembung(); setLihatSelesai(false); setUrung(null); setPenuh([]); setRinci("");
    setSelesaiAwal(semua.flatMap((m) => m.rincian.filter((r) => dicek(m, r)).map((r) => kunciBaris(m, r)))); setBuka(true);
  };
  const jumlahSelesai = selesaiAwal.length;
  const bagian = semua.map((m) => ({ m, isi: m.rincian.filter((r) => lihatSelesai || !selesaiAwal.includes(kunciBaris(m, r))) })).filter((b) => b.isi.length > 0);
  const belumTampil = bagian.flatMap(({ m, isi }) => isi.filter((r) => !dicek(m, r)).map((r) => kunciBaris(m, r)));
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
              const semuaTampil = penuh.includes(m.id), sisa = isi.length - DAFTAR;
              return (
                <section key={m.id} style={{ paddingBottom: 22 }}>
                  <h3 style={{ margin: "0 0 2px", fontSize: 14, fontWeight: 600, color: t.text2, lineHeight: "24px" }}>{m.judul}</h3>
                  {(semuaTampil ? isi : isi.slice(0, DAFTAR)).map((r, i) => {
                    const ya = dicek(m, r), k = kunciBaris(m, r), terbuka = rinci === k, judul = r.judul.replace(/ · \d+×$/, "");
                    return (
                      <div key={i} className="flex" style={{ alignItems: "flex-start", opacity: ya ? 0.5 : 1 }}>
                        <button role="checkbox" aria-checked={ya} aria-label={`Sudah dicek: ${judul}`} onClick={() => ganti(m, r)}
                          style={{ flex: "none", width: 44, height: 58, padding: 0, marginLeft: -2, border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center" }}>
                          <span aria-hidden style={{ width: 26, height: 26, marginLeft: 2, boxSizing: "border-box", borderRadius: 13, border: ya ? "none" : "2px solid #C4B89F", background: ya ? "#4E9A43" : "transparent", color: "#fff", display: "grid", placeItems: "center" }}>{ya && <Check size={16} strokeWidth={3} />}</span>
                        </button>
                        <button onClick={() => setRinci(terbuka ? "" : k)} aria-expanded={terbuka}
                          style={{ flex: 1, minWidth: 0, minHeight: 58, padding: "7px 0", border: "none", background: "transparent", fontFamily: "inherit", color: t.text, textAlign: "left", cursor: "pointer" }}>
                          <span style={{ display: "block", fontSize: 16, fontWeight: 600, lineHeight: "23px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: terbuka ? "normal" : "nowrap" }}>{judul}</span>
                          {terbuka ? [...r.garis, m.langkah].map((g, j) => <span key={j} style={{ display: "block", fontSize: 14, color: t.text2, lineHeight: "21px", overflowWrap: "anywhere" }}>{g}</span>)
                            : <span style={{ display: "block", fontSize: 14, color: t.text2, lineHeight: "21px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.singkat ?? r.garis[0]}</span>}
                        </button>
                      </div>
                    );
                  })}
                  {sisa > 0 && <button style={{ ...teks, marginLeft: 42 }} onClick={() => setPenuh((x) => (semuaTampil ? x.filter((y) => y !== m.id) : [...x, m.id]))}>{semuaTampil ? "Tutup sebagian" : `${sisa} lainnya`}</button>}
                </section>
              );
            })}
            <div className="flex items-center justify-between" style={{ gap: 12 }}>
              {jumlahSelesai > 0 ? <button style={teks} onClick={() => setLihatSelesai((x) => !x)}>{lihatSelesai ? "Sembunyikan yang selesai" : `${jumlahSelesai} selesai`}</button> : <span />}
              {belumTampil.length > 1 && <button style={teks} onClick={() => { setUrung({ dulu: ok, n: belumTampil.length }); simpan([...ok, ...belumTampil]); }}>Centang semua</button>}
            </div>
          </div>
          {urung && (
            <div role="status" style={{ position: "sticky", bottom: 0, padding: "8px 20px 0" }}>
              <div className="flex items-center" style={{ ...BAR_BAWAH, gap: 12, padding: "6px 6px 6px 20px" }}>
                <span style={{ flex: 1, fontSize: 14.5, fontWeight: 600 }}>{urung.n} dicentang</span>
                <button onClick={() => { simpan(urung.dulu); setUrung(null); }} style={{ minHeight: 44, padding: "0 18px", borderRadius: 999, border: "none", background: t.primary, color: t.onPrimary, fontFamily: "inherit", fontSize: 14.5, fontWeight: 700, cursor: "pointer" }}>Urungkan</button>
              </div>
            </div>
          )}
        </Lembar>
      )}
    </>
  );
}
