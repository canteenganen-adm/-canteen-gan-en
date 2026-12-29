import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { rupiah } from "../../lib/format";
import { t } from "../../lib/theme";
import { bacaNamaCatatan } from "../../lib/siapa";
import { PEMBARUAN } from "../../lib/pembaruan";
import { fetchCatatan, fetchCatatanTerbaru, fetchPesananLama, type Catatan, type FilterCatatan } from "../../lib/catatan";
import RailKategori from "./RailKategori";
import { JENIS_PANJANG, isiCatatan, jamDetik, jamMenit, ringkas } from "../../lib/bacaCatatan";
import { Lembar } from "./LembarKantin";

/* "Catatan" di tab Kantin (pemilik 28 Des, model STRUK dari delapan pilihan): tiga kejadian terbaru tercetak di kertas struk, yang baru keluar dari atas.
   Ketuk = popup Catatan (semua kejadian per hari). Hanya MEMBACA, dan berhenti saat layar tidak terlihat. */
const JEDA_MUAT = 12000;
const hariWib = (iso: string) => new Date(new Date(iso).getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"], BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const namaHari = (h: string) => { const d = new Date(h + "T00:00:00Z"); return h === hariWib(new Date().toISOString()) ? "Hari ini" : `${HARI[d.getUTCDay()]}, ${d.getUTCDate()} ${BLN[d.getUTCMonth()]}`; };
const KATA: Record<string, string> = { Pesan: "pesan", Jual: "beli", Lunas: "bayar", Tagih: "ditagih", "Batal Lunas": "batal lunas", Batal: "dibatalkan", Sampah: "ke Sampah", Pulih: "dipulihkan", HAPUS: "dihapus", Isi: "isi diubah", Tanggal: "tanggal diubah", Pembeli: "data diubah" };

/** [siapa/apa, kata kerja, uang]. Penjualan tanpa nama pembeli = "Cash". */
const baca = (c: Catatan): [string, string, string] => {
  const [jenis] = ringkas(c), ket = (c.ket ?? "").trim(), rp = ket.match(/Rp(\d+)/);
  if (c.tabel === "transaksi") return [ket.split(" · ")[0].replace(/^·.*|^Rp\d.*/, "").trim() || "Cash", KATA[jenis] ?? "diubah", rp ? rupiah(Number(rp[1])) : ""];
  if (c.tabel === "login") return [bacaNamaCatatan(c.siapa) || "Seseorang", c.aksi === "keluar" ? "keluar aplikasi" : "masuk aplikasi", ""];
  return [JENIS_PANJANG[jenis] ?? jenis, c.tabel === "menu" || c.tabel === "menu_stok" || c.tabel === "menu_tetap" ? ket.split(" · ")[0] : "", ""];
};

/** Satu baris garis waktu, sependek mungkin ("Batal Rp142.000", bukan kalimat): kata, uang/keterangan, warna titik, warna tulisan. Siapa yang melakukan menyusul sesudah titik; kanan hanya jam. */
const PENDEK: Record<string, string> = { Pesan: "Pesan", Jual: "Beli", Lunas: "Bayar", Tagih: "Ditagih", Batal: "Batal", "Batal Lunas": "Batal lunas", HAPUS: "Hapus", Sampah: "Sampah", Pulih: "Pulih", Isi: "Isi diubah", Tanggal: "Tanggal diubah", Pembeli: "Data diubah" };
const baris1 = (c: Catatan): [string, string, string, string] => {
  const [jenis] = ringkas(c), [, kerja, uang] = baca(c);
  if (c.tabel === "login") return [c.aksi === "keluar" ? "Keluar" : "Masuk", "", "#CFC5B1", t.text2];
  if (c.tabel !== "transaksi") return ["", kerja, "#CFC5B1", t.text2];
  const [titik, tulis] = jenis === "Lunas" ? ["#5BAF4E", t.successText] : jenis === "Pesan" || jenis === "Jual" ? ["#F2C230", "#8A6100"] : jenis === "Tagih" ? ["#B98A4A", "#8A5A1E"]
    : ["Batal", "Batal Lunas", "HAPUS", "Sampah"].includes(jenis) ? [t.error, t.error] : ["#CFC5B1", t.text2];
  return [PENDEK[jenis] ?? "Diubah", uang, titik, tulis];
};

export default function CatatanHidup({ onBuka, onBayar }: { onBuka: () => void; onBayar: () => void }) {
  const [baris, setBaris] = useState<Catatan[] | null>(null);
  const teratas = useRef<number | null>(null);
  const bayar = useRef(onBayar); bayar.current = onBayar;
  useEffect(() => {
    let batal = false;
    const muat = async () => {
      if (document.hidden) return;
      const d = await fetchCatatanTerbaru().catch(() => null);
      if (batal) return;
      if (!d) { setBaris((x) => x ?? []); return; } // gagal: biarkan yang lama
      const dulu = teratas.current;
      if (dulu !== null && d.some((c) => c.id > dulu && c.tabel === "transaksi" && c.sesudah?.paid === true)) bayar.current();
      teratas.current = Math.max(dulu ?? 0, d[0]?.id ?? 0);
      setBaris(d);
    };
    void muat();
    const id = setInterval(muat, JEDA_MUAT);
    document.addEventListener("visibilitychange", muat);
    return () => { batal = true; clearInterval(id); document.removeEventListener("visibilitychange", muat); };
  }, []);

  const kini = hariWib(new Date().toISOString()), tampil = (baris ?? []).filter((c) => hariWib(c.waktu) === kini).slice(0, 3);
  return (
    <button className="kantin-hari" style={{ color: t.text2 }} onClick={onBuka} aria-label="Buka semua catatan">
      <span className="kantin-judul" style={{ color: t.text }}><i />Catatan<ChevronRight size={17} strokeWidth={2} /></span>
      <span className="kantin-struk"><span className="kantin-kertas"><span key={tampil[0]?.id ?? 0} className={tampil.length ? "kantin-cetak" : undefined}>
        {tampil.map((c) => { const [a, b, uang] = baca(c); return <span key={c.id}><span><b>{a}</b><em>{b}</em></span><span>{uang || jamMenit(c.waktu)}</span></span>; })}
        {!tampil.length && <span>{baris ? "Hari ini belum ada" : "…"}</span>}
      </span></span></span>
    </button>
  );
}

const SARING: { id: FilterCatatan; label: string }[] = [{ id: "semua", label: "Semua" }, { id: "pesanan", label: "Pesan" }, { id: "lunas", label: "Bayar" }, { id: "ubah", label: "Ubah" }, { id: "hapus", label: "Hapus" }, { id: "menu", label: "Menu" }, { id: "pengaturan", label: "Atur" }, { id: "masuk", label: "Masuk" }, { id: "pembaruan", label: "Fitur baru" }];
const ORANG = ["Mama", "Papa", "Ching", "Pemesan"];
/** Daftar bawaan HP, transparan di atas ikon atau pil (tidak perlu popup di atas popup). */
const Daftar = ({ label, nilai, onPilih, isi }: { label: string; nilai: string; onPilih: (v: string) => void; isi: [string, string][] }) => (
  <select aria-label={label} value={nilai} onChange={(e) => onPilih(e.target.value)}>{isi.map(([v, a]) => <option key={v} value={v}>{a}</option>)}</select>
);

/** Popup Catatan: semua kejadian per hari, satu bar cari (kalender di dalamnya) + orang (lebar tetap) + rel jenis; yang dipilih tampil DI TEMPATNYA ("27 Des" menggantikan ikon kalender, "Papa" menggantikan "Siapa"), tanpa baris pil tambahan. Ketuk satu kejadian = isi dulu → sekarang, tanggal, jam, dan HP-nya terbuka di tempat (layar Catatan Perubahan sudah dihapus, 28 Des). */
export function SemuaCatatan({ onClose, awal = "semua" }: { onClose: () => void; awal?: FilterCatatan }) {
  const [baris, setBaris] = useState<Catatan[]>([]), [status, setStatus] = useState("memuat"), [habis, setHabis] = useState(true);
  const [jenis, setJenis] = useState<FilterCatatan>(awal), [pilihHari, setPilihHari] = useState(""), [orang, setOrang] = useState(""), [q, setQ] = useState("");
  const urutan = useRef(0), [buka, setBuka] = useState<number | null>(null);
  /* Pesanan sebelum catatan aktif (4 Nov) dibaca dari tabel transaksi, hanya di "Pesan" sesudah catatannya habis */
  const [lama, setLama] = useState<{ habis: boolean; kursor?: string }>({ habis: false });
  const muat = async (sebelumId?: number) => {
    const ini = ++urutan.current; if (!sebelumId) { setBaris([]); setLama({ habis: false }); setBuka(null); }
    if (jenis === "pembaruan") { setHabis(true); setStatus("ok"); return; }
    setStatus("memuat");
    const r = await fetchCatatan({ filter: jenis, q, sebelumId, hari: pilihHari || undefined, siapa: orang || undefined }).catch(() => null);
    if (ini !== urutan.current) return; // saringan sudah berganti
    if (r?.status !== "ok") { setStatus("galat"); return; }
    setBaris((x) => (sebelumId ? [...x, ...r.baris] : r.baris)); setHabis(r.habis); setStatus("ok");
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const id = setTimeout(() => void muat(), q ? 300 : 0); return () => clearTimeout(id); }, [jenis, pilihHari, orang, q]);
  const hari = [...new Set(baris.map((c) => hariWib(c.waktu)))];
  const daftarHari: [string, string][] = [["", "Semua hari"], ...Array.from({ length: 31 }, (_, n): [string, string] => { const h = hariWib(new Date(Date.now() - n * 86_400_000).toISOString()); return [h, n === 1 ? "Kemarin" : namaHari(h)]; })];
  const adaLama = habis && jenis === "pesanan" && !pilihHari && !orang && !lama.habis;
  const lagi = async () => {
    if (!adaLama || status === "galat") return muat(baris[baris.length - 1]?.id);
    const ini = ++urutan.current; setStatus("memuat");
    const r = await fetchPesananLama({ q, sebelumWaktu: lama.kursor }).catch(() => null);
    if (ini !== urutan.current) return;
    if (r?.status !== "ok") { setStatus("galat"); return; }
    setBaris((x) => [...x, ...r.baris]); setLama({ habis: r.habis, kursor: r.kursor }); setStatus("ok");
  };
  return (
    <Lembar judul="Catatan" onClose={onClose}>
      <div className="kantin-semua" style={{ color: t.text2, minHeight: "62dvh" }}>
        <div className="flex items-center" style={{ gap: 8, color: t.text }}>
          <div className="kantin-cari">
            <Search size={18} color={t.text2} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama" aria-label="Cari nama" />
            {q && <button aria-label="Hapus pencarian" onClick={() => setQ("")}><X size={17} /></button>}
            <span className="kantin-kalender">{pilihHari ? <b>{Number(pilihHari.slice(8))} {BLN[Number(pilihHari.slice(5, 7)) - 1]}</b> : <CalendarDays size={19} strokeWidth={1.8} />}<Daftar label="Pilih hari" nilai={pilihHari} onPilih={setPilihHari} isi={daftarHari} /></span>
          </div>
          <span className="kantin-pilih" style={{ width: 104, justifyContent: "space-between" }}>{orang || "Siapa"}<ChevronDown size={15} strokeWidth={2.2} /><Daftar label="Pilih orang" nilai={orang} onPilih={setOrang} isi={[["", "Semua"], ...ORANG.map((o): [string, string] => [o, o])]} /></span>
        </div>
        <div style={{ marginTop: 8 }}><RailKategori<FilterCatatan> pilihan={SARING} nilai={jenis} onPilih={setJenis} /></div>
        {hari.map((h) => <section key={h}><h3>{namaHari(h)}</h3>{baris.filter((c) => hariWib(c.waktu) === h).map((c) => { const [kata, isi, titik, tulis] = baris1(c), oleh = bacaNamaCatatan(c.siapa), siapa = c.tabel === "login" || oleh === "Pemesan" ? "" : oleh; const on = buka === c.id; return <div key={c.id} role="button" tabIndex={0} aria-expanded={on} style={{ cursor: "pointer" }} onClick={() => setBuka(on ? null : c.id)}><i style={{ background: titik }} /><span><b>{baca(c)[0]}</b><time>{jamMenit(c.waktu)}</time></span><p>{kata && <strong style={{ color: tulis }}>{kata}</strong>} {[isi, siapa].filter(Boolean).join(" · ")}</p>{on && <div className="kantin-isi">{isiCatatan(c).map(([apa, dulu, kini]) => <p key={apa}>{apa}<br /><b>{dulu && dulu !== "kosong" ? `${dulu} → ` : ""}{kini}</b></p>)}<p>{jamDetik(c.waktu)}{c.hp ? ` · HP ${c.hp}` : ""}</p></div>}</div>; })}</section>)}
        {jenis === "pembaruan" && PEMBARUAN.map((g) => <section key={g.tgl}><h3>{namaHari(g.tgl)}</h3>{g.butir.map((b, i) => { const [layar, ...isi] = b.split(": "), kepala = isi.length ? layar : "", sama = i > 0 && g.butir[i - 1].startsWith(`${kepala}: `); return <p key={b} style={{ padding: "4px 0", lineHeight: 1.5 }}>{kepala && !sama && <strong style={{ display: "block", marginTop: 8, color: t.text }}>{kepala}</strong>}{kepala ? isi.join(": ").replace(/^./, (h) => h.toUpperCase()) : b}</p>; })}</section>)}
        {status === "memuat" && <p style={{ padding: "16px 0" }}>Memuat…</p>}
        {status === "galat" && <p role="alert" style={{ padding: "16px 0", color: t.error }}>Gagal memuat. Periksa koneksi.</p>}
        {status === "ok" && !baris.length && jenis !== "pembaruan" && <p style={{ padding: "16px 0" }}>Tidak ada catatan.</p>}
        {(status === "galat" || (status === "ok" && (!habis || adaLama))) && <button className="kantin-pilih" style={{ margin: "10px auto 0", color: t.text }} onClick={() => void lagi()}>{status === "galat" ? "Coba lagi" : "Lebih lama"}</button>}
      </div>
    </Lembar>
  );
}
