import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { rupiah } from "../../lib/format";
import { t } from "../../lib/theme";
import { bacaNamaCatatan } from "../../lib/siapa";
import { fetchCatatan, fetchCatatanTerbaru, type Catatan, type FilterCatatan } from "../../lib/catatan";
import RailKategori from "./RailKategori";
import { JENIS_PANJANG, jamMenit, ringkas } from "../screens/CatatanPerubahan";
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

/** Kalimat di garis waktu: apa yang terjadi dan siapa yang melakukannya, plus warna titiknya. */
const TULIS: Record<string, string> = { "#F2C230": "#8A6100", "#5BAF4E": t.successText, "#B98A4A": "#8A5A1E", [t.error]: t.error }; // warna titik versi tulisan (cukup gelap)
const cerita = (c: Catatan): [string, string] => {
  const [jenis] = ringkas(c), [, kerja, uang] = baca(c), siapa = bacaNamaCatatan(c.siapa), oleh = siapa ? ` oleh ${siapa}` : "";
  if (c.tabel === "login") return [kerja, "#CFC5B1"];
  if (c.tabel !== "transaksi") return [`${kerja ? kerja + ", " : ""}${siapa ? "diubah " + siapa : "diubah"}`, "#CFC5B1"];
  const dari = /· *preorder/.test(c.ket ?? "") ? "Pre-order" : /· *penjualan/.test(c.ket ?? "") ? "Penjualan" : "", isi = [dari, uang].filter(Boolean).join(" ");
  if (jenis === "Pesan") return [`Pesan ${isi}${siapa && siapa !== "Pemesan" ? `, dicatat ${siapa}` : ""}`, "#F2C230"];
  if (jenis === "Jual") return [`Beli ${uang}${siapa ? `, dicatat ${siapa}` : ""}`, "#F2C230"];
  if (jenis === "Lunas") return [`Bayar ${isi}${siapa ? `, dicentang ${siapa}` : ""}`, "#5BAF4E"];
  if (jenis === "Tagih") return [`Ditagih ${isi}${oleh}`, "#B98A4A"];
  return [`${JENIS_PANJANG[jenis] ?? jenis} ${isi}${oleh}`, ["Batal", "Batal Lunas", "HAPUS", "Sampah"].includes(jenis) ? t.error : "#CFC5B1"];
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
      <span className="kantin-struk"><span className="kantin-kertas">
        {tampil.map((c, i) => { const [a, b, uang] = baca(c); return <span key={c.id} className={i ? undefined : "kantin-cetak"}><span><b>{a}</b><em>{b}</em></span><span>{uang || jamMenit(c.waktu)}</span></span>; })}
        {!tampil.length && <span>{baris ? "Hari ini belum ada" : "…"}</span>}
      </span></span>
    </button>
  );
}

const SARING: { id: FilterCatatan; label: string }[] = [{ id: "semua", label: "Semua" }, { id: "pesanan", label: "Pesan" }, { id: "lunas", label: "Bayar" }, { id: "ubah", label: "Ubah" }, { id: "hapus", label: "Hapus" }, { id: "menu", label: "Menu" }];
const ORANG = ["Mama", "Papa", "Ching", "Pemesan"];
/** Daftar bawaan HP, transparan di atas ikon atau pil (tidak perlu popup di atas popup). */
const Daftar = ({ label, nilai, onPilih, isi }: { label: string; nilai: string; onPilih: (v: string) => void; isi: [string, string][] }) => (
  <select aria-label={label} value={nilai} onChange={(e) => onPilih(e.target.value)}>{isi.map(([v, a]) => <option key={v} value={v}>{a}</option>)}</select>
);

/** Popup Catatan: semua kejadian per hari, satu bar cari (kalender di dalamnya) + orang (lebar tetap) + rel jenis; yang sedang dipilih tampil sebagai pil dengan x, tanpa warna kuning. Isi = GARIS WAKTU: nama, lalu "Bayar Pre-order Rp27.000, dicentang Mama". Isi sebelum/sesudah = layar Catatan Perubahan (onLengkap). */
export function SemuaCatatan({ onClose, onLengkap }: { onClose: () => void; onLengkap: () => void }) {
  const [baris, setBaris] = useState<Catatan[]>([]), [status, setStatus] = useState("memuat"), [habis, setHabis] = useState(true);
  const [jenis, setJenis] = useState<FilterCatatan>("semua"), [pilihHari, setPilihHari] = useState(""), [orang, setOrang] = useState(""), [q, setQ] = useState("");
  const urutan = useRef(0);
  const muat = async (sebelumId?: number) => {
    const ini = ++urutan.current; setStatus("memuat"); if (!sebelumId) setBaris([]);
    const r = await fetchCatatan({ filter: jenis, q, sebelumId, hari: pilihHari || undefined, siapa: orang || undefined }).catch(() => null);
    if (ini !== urutan.current) return; // saringan sudah berganti
    if (r?.status !== "ok") { setStatus("galat"); return; }
    setBaris((x) => (sebelumId ? [...x, ...r.baris] : r.baris)); setHabis(r.habis); setStatus("ok");
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const id = setTimeout(() => void muat(), q ? 300 : 0); return () => clearTimeout(id); }, [jenis, pilihHari, orang, q]);
  const hari = [...new Set(baris.map((c) => hariWib(c.waktu)))];
  const daftarHari: [string, string][] = [["", "Semua hari"], ...Array.from({ length: 31 }, (_, n): [string, string] => { const h = hariWib(new Date(Date.now() - n * 86_400_000).toISOString()); return [h, n === 1 ? "Kemarin" : namaHari(h)]; })];
  const lagi = () => void muat(baris[baris.length - 1]?.id);
  return (
    <Lembar judul="Catatan" onClose={onClose}>
      <div className="kantin-semua" style={{ color: t.text2, minHeight: "62dvh" }}>
        <div className="flex items-center" style={{ gap: 8, color: t.text }}>
          <div className="kantin-cari">
            <Search size={18} color={t.text2} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama" aria-label="Cari nama" />
            {q && <button aria-label="Hapus pencarian" onClick={() => setQ("")}><X size={17} /></button>}
            <span className="kantin-kalender"><CalendarDays size={19} strokeWidth={1.8} /><Daftar label="Pilih hari" nilai={pilihHari} onPilih={setPilihHari} isi={daftarHari} /></span>
          </div>
          <span className="kantin-pilih" style={{ width: 104, justifyContent: "space-between" }}>Orang<ChevronDown size={15} strokeWidth={2.2} /><Daftar label="Pilih orang" nilai={orang} onPilih={setOrang} isi={[["", "Semua orang"], ...ORANG.map((o): [string, string] => [o, o])]} /></span>
        </div>
        <div style={{ margin: "8px -10px 0" }}><RailKategori<FilterCatatan> kecil pilihan={SARING} nilai={jenis} onPilih={setJenis} /></div>
        {(pilihHari || orang) && (
          <div className="flex" style={{ gap: 8, marginTop: 10, color: t.text }}>
            {pilihHari && <button className="kantin-pilih" aria-label="Hapus pilihan hari" onClick={() => setPilihHari("")}>{daftarHari.find(([v]) => v === pilihHari)?.[1]}<X size={15} strokeWidth={2.2} /></button>}
            {orang && <button className="kantin-pilih" aria-label="Hapus pilihan orang" onClick={() => setOrang("")}>{orang}<X size={15} strokeWidth={2.2} /></button>}
          </div>
        )}
        {hari.map((h) => <section key={h}><h3>{namaHari(h)}</h3>{baris.filter((c) => hariWib(c.waktu) === h).map((c) => { const [kalimat, warna] = cerita(c); return <div key={c.id}><i style={{ background: warna }} /><span><b>{baca(c)[0]}</b><time>{jamMenit(c.waktu)}</time></span><p>{TULIS[warna] ? <><strong style={{ color: TULIS[warna] }}>{kalimat.split(" ")[0]}</strong> {kalimat.split(" ").slice(1).join(" ")}</> : kalimat}</p></div>; })}</section>)}
        {status === "memuat" && <p style={{ padding: "16px 0" }}>Memuat…</p>}
        {status === "galat" && <p role="alert" style={{ padding: "16px 0", color: t.error }}>Gagal memuat. Periksa koneksi.</p>}
        {status === "ok" && !baris.length && <p style={{ padding: "16px 0" }}>Tidak ada catatan.</p>}
        {(status === "galat" || (status === "ok" && !habis)) && <button className="kantin-pilih" style={{ margin: "10px auto 0", color: t.text }} onClick={lagi}>{status === "galat" ? "Coba lagi" : "Lebih lama"}</button>}
        {status !== "memuat" && <button className="kantin-pilih" style={{ margin: "14px auto 0", background: "none" }} onClick={onLengkap}>Catatan lengkap</button>}
      </div>
    </Lembar>
  );
}
