import { useEffect, useMemo, useRef, useState } from "react";
import { X, ChevronLeft, ChevronRight, Check, AlertTriangle, Calendar, Search, Copy, GripVertical } from "lucide-react";
import { salinTeks, BATAS_LINK_WA } from "../../lib/salin";
import IkonDitagih from "./IkonDitagih";
import KotakPesan from "./KotakPesan";
import { KapsulAnak, KartuTagihan } from "./KartuTagihan";
import { Lembar } from "./LembarKantin";
import { TINGGI_CARI, SUDUT, t, NAMA_DAFTAR, KET_DAFTAR } from "../../lib/theme";
import { tglBulan, rupiah } from "../../lib/format";
import { mondayOf, isAkhirPekan, namaHari, labelPekan, sudahDitagih } from "../../lib/pekan";
import type { Transaction } from "../../types";

/* ============================================================
   TAGIH SATU PER SATU — satu anak (atau kakak-adik satu nomor WA) per layar.
   Mama hanya mengulang satu gerakan: ketuk hijau → WhatsApp terbuka dengan
   pesan siap → kembali → anak berikutnya sudah menunggu.
   ============================================================ */

export type Tunggakan = { label: string; total: number };
/** kunci = id anak di antrean (dipakai untuk − / +); kosong di halaman sendiri dan di anak tambahan. */
export type GrupTagih = { customer: Transaction["customer"]; txs: Transaction[]; total: number; kunci?: string };

const opDate = (tx: Transaction) => tx.serviceDate || tx.createdAt.slice(0, 10);
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const tglPendek = (iso: string) => `${Number(iso.slice(8, 10))} ${BLN[Number(iso.slice(5, 7)) - 1]}`;
const waIntl = (wa?: string) => {
  const d = (wa || "").replace(/\D/g, "");
  return d.startsWith("0") ? "62" + d.slice(1) : d;
};

export default function TagihSatuSatu({
  pekan, antrean, byId, bangunPesan, onKirim, onUbahTanggal, onTutup,
}: {
  /** Senin tiap minggu yang ditagih (YYYY-MM-DD); lebih dari satu = minggu digabung jadi satu pesan per anak. */
  pekan: string[];
  /** Antrean dibekukan saat mulai: satu entri = satu pesan = satu atau lebih anak (daftar id transaksi per anak). */
  antrean: string[][][];
  byId: Map<string, Transaction>;
  bangunPesan: (gs: GrupTagih[], label: string, tunggakan?: Tunggakan[]) => string;
  onKirim: (ids: string[]) => void;
  onUbahTanggal: (tx: Transaction) => void;
  onTutup: () => void;
}) {
  const labels = [...pekan].sort().map(labelPekan);
  const label = labels.length > 3 ? `${labels[0]} ~ ${labels[labels.length - 1]}` : labels.length > 1 ? `${labels.slice(0, -1).join(", ")} dan ${labels[labels.length - 1]}` : labels[0];
  const [i, setI] = useState(0);
  const [terkirim, setTerkirim] = useState(0);
  /** Indeks entri yang sudah dikirim (segmen bar progres). */
  const [kirimIdx, setKirimIdx] = useState<number[]>([]);
  const [gagalSalin, setGagalSalin] = useState(false);
  const [lewat, setLewat] = useState(0);
  const [teks, setTeks] = useState<string | null>(null);
  const [tersalin, setTersalin] = useState(false);
  useEffect(() => { if (!tersalin) return; const id = setTimeout(() => setTersalin(false), 1800); return () => clearTimeout(id); }, [tersalin]);
  /** Daftar nama: pilih siapa yang ditagih lebih dulu (cari nama, ketuk untuk loncat ke anak itu). */
  const [daftar, setDaftar] = useState(false);
  const [cariNama, setCariNama] = useState("");
  const gulirRef = useRef<HTMLDivElement>(null);

  /* Isi tiap entri dibaca ULANG dari data terbaru: yang sudah lunas, dibatalkan,
     atau dipindah ke pekan lain (ganti tanggal) gugur dari layar ini. */
  const [terkirimIds, setTerkirimIds] = useState<Set<string>>(new Set());
  /** Anak yang dipisah dengan "−": dapat halaman SENDIRI tepat sesudah saudaranya (bukan di ujung antrean). */
  const [pisah, setPisah] = useState<Set<string>>(new Set());
  const dipisah = (g: GrupTagih) => !!g.kunci && pisah.has(g.kunci);
  const entri = useMemo(() => antrean.flatMap((anak) => {
    const grup = anak.map((ids) => ({ kunci: ids[0], txs: ids.map((id) => byId.get(id))
      .filter((x): x is Transaction => !!x && !x.paid && !x.cancelledAt && !terkirimIds.has(x.id) && pekan.includes(mondayOf(opDate(x))))
      .sort((a, b) => opDate(a).localeCompare(opDate(b)) || a.createdAt.localeCompare(b.createdAt)) }))
    .map(({ kunci, txs }) => {
      if (!txs.length) return { kunci, g: null };
      const baru = txs.reduce((m, x) => (x.createdAt >= m.createdAt ? x : m), txs[0]);
      return { kunci, g: { kunci, customer: baru.customer, txs, total: txs.reduce((s, x) => s + x.total, 0) } as GrupTagih };
    });
    const ada = grup.flatMap((x) => (x.g ? [x.g] : []));
    /* Halaman utama habis bila yang tersisa hanya anak yang dipisah; jumlah halaman tetap supaya urutan tidak bergeser saat ada yang terkirim. */
    const utama = ada.some((g) => !pisah.has(g.kunci!)) ? ada : [];
    return [utama, ...grup.filter((x) => pisah.has(x.kunci)).map((x) => (x.g ? [{ ...x.g, kunci: undefined }] : []))];
  }), [antrean, byId, pekan, terkirimIds, pisah]);

  const total = entri.length;
  const selesai = i >= total;
  const gs0 = useMemo(() => (selesai ? [] : entri[i]), [selesai, entri, i]);
  /** Saudara yang ditambahkan manual ("Tambah saudara") pada layar ini. */
  const [extras, setExtras] = useState<GrupTagih[]>([]);
  const gs = useMemo(() => [...gs0, ...extras], [gs0, extras]);
  const gsAktif = useMemo(() => gs.filter((g) => !(g.kunci && pisah.has(g.kunci))), [gs, pisah]);
  const [modeTambah, setModeTambah] = useState(false);
  /** Lembar "Tambah ke tagihan": saudara satu WA, utang lama, anak lain. */
  const [tambah, setTambah] = useState(false);
  const gantiAnak = (g: GrupTagih, gi: number) => {
    /* Anak tambahan = dilepas (halamannya sendiri masih ada di antrean); kakak-adik satu WA = pindah ke halaman berikutnya. */
    if (!g.kunci) { setExtras((a) => a.filter((e) => e !== g)); return; }
    const kunci = g.kunci, on = !dipisah(g), letak = i + 1 + gs0.slice(0, gi).filter(dipisah).length;
    setKirimIdx((a) => a.filter((n) => on || n !== letak).map((n) => (on ? (n >= letak ? n + 1 : n) : n > letak ? n - 1 : n)));
    setPisah((a) => { const n = new Set(a); if (on) n.add(kunci); else n.delete(kunci); return n; });
  };

  /* Entri yang isinya habis (sudah lunas/pindah pekan/terkirim) dilompati otomatis */
  useEffect(() => {
    if (!selesai && gs0.length === 0) setI((n) => n + 1);
  }, [selesai, gs0.length]);

  useEffect(() => { setTeks(null); setExtras([]); gulirRef.current?.scrollTo({ top: 0 }); }, [i]);

  /* TUNGGAKAN SEBELUMNYA (pemilik 4 Nov: "yang baru dan yang lama belum lunas, mau ditambahkan?"): transaksi anak yang sama, belum lunas, belum dibatalkan,
     dari minggu LAIN di luar yang sedang ditagih. Bawaan DISERTAKAN (tercentang; pemilik 4 Nov: yes); Mama mencabut centangnya bila tidak mau (per anak, hanya muncul bila ada). */
  const [sertakan, setSertakan] = useState(false);
  useEffect(() => { setSertakan(false); }, [i]);
  const norm = (n: string) => n.trim().replace(/\s+/g, " ").toLowerCase();
  const tunggakan: Tunggakan[] = useMemo(() => {
    if (!gsAktif.length) return [];
    const namaSet = new Set(gsAktif.map((g) => norm(g.customer.nama)));
    const perMinggu = new Map<string, number>();
    for (const x of byId.values()) {
      if (x.paid || x.cancelledAt || x.deletedAt || !namaSet.has(norm(x.customer.nama))) continue;
      const senin = mondayOf(opDate(x));
      /* 'Sebelumnya' = HANYA minggu yang lebih lama dari yang ditagih sekarang; minggu yang lebih baru (mis. November saat menagih sampai Okt) ditahan. */
      if (pekan.includes(senin) || senin > [...pekan].sort()[0]) continue;
      perMinggu.set(senin, (perMinggu.get(senin) ?? 0) + x.total);
    }
    return [...perMinggu].sort(([a], [b]) => a.localeCompare(b)).map(([senin, tot]) => ({ label: labelPekan(senin), total: tot }));
  }, [gsAktif, byId, pekan]);
  const totalTunggakan = tunggakan.reduce((n, x) => n + x.total, 0);
  /* Isi pesan ikut berubah saat anak/tunggakan dipilih, dilepas, digabung, atau dipisah (suntingan lama dibuang, jangan sampai jumlahnya salah). */
  useEffect(() => { setTeks(null); }, [sertakan, pisah, extras]);

  /* Pengaman "Mama langsung kirim-kirim" (pemilik 7 Nov): dua peringatan lembut di karcis, tidak memblokir.
     (1) pesanan kembar (tanggal, isi, total sama) dalam tagihan ini; (2) semua sudah ditagih minggu ini. */
  const kembarTx = useMemo(() => {
    const hasil: { tgl: string; jam: string[] }[] = [];
    for (const g of gsAktif) {
      const peta = new Map<string, Transaction[]>();
      for (const x of g.txs) {
        const k = [opDate(x), x.total, x.items.map((i) => `${i.name}|${i.variant ?? ""}|${i.qty}`).sort().join(";")].join("#");
        (peta.get(k) ?? peta.set(k, []).get(k)!).push(x);
      }
      for (const arr of peta.values()) if (arr.length > 1) hasil.push({ tgl: tglPendek(opDate(arr[0])), jam: arr.map((x) => new Date(x.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(".", ":")) });
    }
    return hasil;
  }, [gsAktif]);
  const sudahSemua = gsAktif.length > 0 && gsAktif.every((g) => g.txs.every((x) => sudahDitagih(x.billedAt)));
  const tglTagihTerakhir = sudahSemua ? gsAktif.flatMap((g) => g.txs.map((x) => x.billedAt || "")).sort().pop()! : "";

  const wa = gs.length ? waIntl((gsAktif[0] ?? gs[0]).customer.wa) : "";
  const pesan = teks ?? (gsAktif.length ? bangunPesan(gsAktif, label, sertakan && tunggakan.length ? tunggakan : undefined) : "");
  const ids = gsAktif.flatMap((g) => g.txs.map((x) => x.id));
  const maju = () => setI((n) => n + 1);
  /** ‹ = halaman sebelumnya yang masih ada isinya (yang sudah terkirim dilompati). */
  const mundurKe = entri.slice(0, i).findLastIndex((e) => e.length > 0);

  const panjang = pesan.length > BATAS_LINK_WA;
  /** Kirim WA: pesan SELALU disalin diam-diam; pendek = wa.me dengan teks; panjang = chat kosong, tinggal ditempel (caranya tertulis di KotakPesan). */
  const kirim = async () => {
    if (!wa || !gsAktif.length) return;
    const ok = await salinTeks(pesan);
    if (panjang && !ok) { setGagalSalin(true); return; }
    setGagalSalin(false);
    window.open(`https://wa.me/${wa}${!panjang ? `?text=${encodeURIComponent(pesan)}` : ""}`, "_blank");
    onKirim(ids);
    setTerkirimIds((a) => new Set([...a, ...ids]));
    setTerkirim((n) => n + 1);
    setKirimIdx((a) => [...a, i]);
    maju();
  };

  /** Isi lembar "Gabungkan Tagihan" (selain siswa utama). */
  const baris = [...gs.slice(1).map((g, n) => ({ k: g.kunci ?? g.txs[0].id, nama: g.customer.nama, ket: g.customer.kelas || g.customer.tingkat || "", rp: g.total, on: !dipisah(g), ganti: () => gantiAnak(g, n + 1) })),
    ...(tunggakan.length ? [{ k: "lama", nama: "Tagihan lama", ket: tunggakan.length > 2 ? `${tunggakan.length} minggu sebelumnya` : tunggakan.map((x) => x.label).join(", "), rp: totalTunggakan, on: sertakan, ganti: () => setSertakan((v) => !v) }] : [])];
  /** Centang / lepas semuanya sekaligus. Siswa tambahan dari halaman lain hanya ikut dilepas. */
  const semua = () => {
    const penuh = baris.every((b) => b.on), kunci = gs0.slice(1).flatMap((g) => (g.kunci ? [g.kunci] : [])), lama = gs0.slice(1).filter(dipisah).length, kini = penuh ? kunci.length : 0;
    setKirimIdx((a) => a.filter((n) => n <= i || n > i + lama).map((n) => (n > i ? n + kini - lama : n)));
    setPisah((a) => { const n = new Set(a); kunci.forEach((k) => (penuh ? n.add(k) : n.delete(k))); return n; });
    if (penuh) setExtras([]);
    if (tunggakan.length) setSertakan(!penuh);
  };

  const Pil = ({ k }: { k: string }) => (
    <span style={{ fontSize: 13, fontWeight: 700, border: "1.5px solid #A59B80", borderRadius: 999, padding: "1px 9px", lineHeight: 1.35, whiteSpace: "nowrap", verticalAlign: 3 }}>{k}</span>
  );

  return (
    <div role="dialog" aria-label="Tagih" style={{ position: "fixed", inset: 0, zIndex: 75, background: t.bg, color: t.text, display: "flex", flexDirection: "column" }}>
      <div style={{ maxWidth: 460, width: "100%", margin: "0 auto", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>

        {/* Atas (diam, tidak ikut tergulir): X kiri, "Tagih 0/50" tengah, Cari kanan, tanpa kotak; lalu "n dari N terkirim" dan bar segmen per anak */}
        <div className="flex items-center" style={{ padding: "calc(2px + env(safe-area-inset-top, 0px)) 12px 0", minHeight: 46, gap: 8 }}>
          <button onClick={onTutup} aria-label="Tutup" title="Tutup" className="flex items-center justify-center"
            style={{ flex: "none", width: 44, height: 44, marginLeft: -10, border: "none", background: "transparent", color: t.text, cursor: "pointer" }}>
            <X size={23} />
          </button>
          <div style={{ flex: 1, minWidth: 0, height: 44, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "2px 0" }}>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-.02em", lineHeight: 1.35 }}>Tagih{total > 0 && <span style={{ fontWeight: 500, color: t.text2, marginLeft: 8 }}>{terkirim}/{total}</span>}</div>
          </div>
          <button onClick={() => { setCariNama(""); setDaftar(true); }} aria-label="Cari siswa" title="Cari siswa" className="flex items-center justify-center"
            style={{ flex: "none", width: 44, height: 44, marginRight: -10, border: "none", background: "transparent", color: t.text, cursor: "pointer" }}>
            <Search size={22} />
          </button>
        </div>
        {total > 0 && (
          <div style={{ padding: "0 12px" }}>
            <BarGeret total={entri.length} i={i} selesai={selesai} kirimIdx={kirimIdx} onPilih={setI} />
          </div>
        )}

        {!selesai && gs.length > 0 && (
          <>
            <div ref={gulirRef} style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 12px 8px", display: "flex", flexDirection: "column" }}>
              {/* Seperti chat WA: nama + kelas + tanggal, kapsul − / +, jumlah, lalu gelembung pesan. */}
              <KartuTagihan
                anak={gsAktif.map((g) => ({ nama: g.customer.nama, kelas: g.customer.kelas || g.customer.tingkat || "-", total: g.total }))}
                hari={[...new Set(gsAktif.flatMap((g) => g.txs.map(opDate)))].sort()}
                total={gsAktif.reduce((n, g) => n + g.total, 0) + (sertakan ? totalTunggakan : 0)}
                kapsul={
                  /* SATU tombol saja (pemilik 29 Des: kapsul + Alice, + Tambah anak, dan baris Tagihan sebelumnya "overwhelm"); pilihannya ada di lembar. */
                  <KapsulAnak nama={totalTunggakan && !sertakan ? `Tagihan lama ${rupiah(totalTunggakan)}` : "Gabungkan"} label="Gabungkan tagihan" onClick={() => setTambah(true)} />}
                pesan={<KotakPesan key={i} teks={pesan} onUbah={setTeks} gagal={gagalSalin} />}>
                {gsAktif.flatMap((g) => g.txs.filter((x) => isAkhirPekan(opDate(x)))).map((x) => (
                  <div key={x.id} className="flex items-center gap-2"
                    style={{ margin: "0 12px 12px", padding: "8px 10px", background: t.warnFill, borderRadius: 12, color: t.warnText, fontSize: 14.5, fontWeight: 600 }}>
                    <AlertTriangle size={17} style={{ flex: "none" }} />
                    <span style={{ flex: 1, minWidth: 0 }}>{tglPendek(opDate(x))} itu {namaHari(opDate(x))}. Benar?</span>
                    <button onClick={() => onUbahTanggal(x)} className="flex items-center gap-1"
                      style={{ flex: "none", height: 44, padding: "0 12px", borderRadius: 10, border: "none", background: t.surface, color: t.warnText, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
                      <Calendar size={15} /> Ubah
                    </button>
                  </div>
                ))}
                {kembarTx.map((k, n) => (
                  <div key={n} className="flex items-center gap-2" style={{ margin: "0 12px 12px", padding: "8px 10px", background: t.warnFill, borderRadius: 12, color: t.warnText, fontSize: 14.5, fontWeight: 600 }}>
                    <AlertTriangle size={17} style={{ flex: "none" }} />
                    <span style={{ flex: 1, minWidth: 0 }}>{k.tgl}: ada {k.jam.length} pesanan sama ({k.jam.join(", ")}). Benar?</span>
                  </div>
                ))}
                {sudahSemua && (
                  <div className="flex items-center gap-2" style={{ borderTop: `1px solid ${t.border}`, padding: "13px 16px", color: t.text, fontSize: 14.5, fontWeight: 600 }}>
                    <span style={{ flex: "none", color: "#4A8FC4", display: "grid", placeItems: "center" }}><IkonDitagih size={17} strokeWidth={2.4} /></span>
                    <span style={{ flex: 1, minWidth: 0 }}>Sudah ditagih {tglBulan(tglTagihTerakhir, true)}</span>
                  </div>
                )}
              </KartuTagihan>
            </div>

            {/* Bawah, satu baris ramping 48: [‹] [Salin] [Kirim] [›]. Panah = pindah anak (tanpa tulisan). "Buka WA": pesan pendek terisi sendiri; panjang disalin dulu, tinggal ditempel. */}
            <div style={{ padding: "4px 12px calc(14px + env(safe-area-inset-bottom, 0px))", background: t.bg }}>
              <div className="flex items-center" style={{ gap: 10 }}>
                <button onClick={() => setI(mundurKe)} disabled={mundurKe < 0} aria-label="Kembali" title="Kembali" className="flex items-center justify-center"
                  style={{ flex: "none", width: 48, height: 48, borderRadius: 14, border: "none", background: t.divider, color: t.text, cursor: mundurKe < 0 ? "default" : "pointer", opacity: mundurKe < 0 ? 0.45 : 1 }}>
                  <ChevronLeft size={22} />
                </button>
                <button onClick={async () => { const ok = await salinTeks(pesan); setGagalSalin(!ok); if (ok) setTersalin(true); }} disabled={!gsAktif.length} aria-label={tersalin ? "Tersalin" : "Salin pesan"}
                  style={{ flex: "none", width: 82, height: 48, borderRadius: 14, border: "none", padding: 0, background: t.divider, color: tersalin ? t.successText : t.text, cursor: "pointer", opacity: gsAktif.length ? 1 : 0.45, fontFamily: "inherit", fontSize: 16, fontWeight: 700 }}>
                  {tersalin ? "Tersalin" : "Salin"}
                </button>
                {wa ? (
                  <button onClick={kirim} disabled={!gsAktif.length}
                    style={{ flex: 1, minWidth: 0, height: 48, borderRadius: 14, border: "none", padding: 0, whiteSpace: "nowrap", opacity: gsAktif.length ? 1 : 0.45, background: t.primary, color: t.onPrimary, fontWeight: 700, fontSize: 16, cursor: "pointer", fontFamily: "inherit" }}>
                    Buka WA
                  </button>
                ) : (
                  <div className="flex items-center justify-center" style={{ flex: 1, minWidth: 0, height: 48, fontSize: 14, fontWeight: 700, color: t.error, textAlign: "center" }}>Belum ada WA</div>
                )}
                <button onClick={() => { setLewat((n) => n + gsAktif.length); maju(); }} aria-label="Lewati" title="Lewati" className="flex items-center justify-center"
                  style={{ flex: "none", width: 48, height: 48, borderRadius: 14, border: "none", background: t.divider, color: t.text, cursor: "pointer" }}>
                  <ChevronRight size={22} />
                </button>
              </div>
            </div>
          </>
        )}

        {tambah && (
          <Lembar judul="Gabungkan Tagihan" sub={baris.length > 1 ? <>
            <span>{baris.filter((b) => b.on).length} dari {baris.length} dipilih</span>
            <button onClick={semua} style={{ minHeight: 44, padding: 0, border: "none", background: "transparent", color: t.text, fontSize: 14, fontWeight: 600, fontFamily: "inherit", cursor: "pointer" }}>{baris.every((b) => b.on) ? "Lepas semua" : "Centang semua"}</button>
          </> : undefined} z={90} onClose={() => setTambah(false)}>
            <div style={{ margin: "0 20px", background: t.surface, borderRadius: SUDUT.kartu, padding: "4px 16px" }}>
              {baris.map((b) => (
                <button key={b.k} role="checkbox" aria-checked={b.on} onClick={b.ganti} className="flex items-center"
                  style={{ width: "100%", minHeight: 62, gap: 14, padding: "9px 0", border: "none", borderBottom: `1px solid ${t.divider}`, background: "transparent", color: t.text, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
                  <span aria-hidden style={{ flex: "none", width: 26, height: 26, boxSizing: "border-box", borderRadius: 13, display: "grid", placeItems: "center", border: `2px solid ${b.on ? t.success : t.borderStrong}`, background: b.on ? t.success : "transparent", color: t.surface }}>{b.on && <Check size={15} strokeWidth={3.5} />}</span>
                  <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", ...NAMA_DAFTAR }}>{b.nama}</span><span style={{ display: "block", ...KET_DAFTAR, color: t.text2 }}>{b.ket}</span></span>
                  <span style={{ flex: "none", fontSize: 15, fontWeight: 600 }}>{rupiah(b.rp)}</span>
                </button>
              ))}
              <button onClick={() => { setTambah(false); setCariNama(""); setModeTambah(true); setDaftar(true); }} className="flex items-center justify-between"
                style={{ width: "100%", minHeight: 56, padding: 0, border: "none", background: "transparent", color: t.text, fontFamily: "inherit", ...NAMA_DAFTAR, cursor: "pointer" }}>Siswa lain<ChevronRight size={20} color={t.text2} /></button>
            </div>
          </Lembar>
        )}

        {daftar && (
          <div style={{ position: "absolute", inset: 0, zIndex: 5, background: t.bg, display: "flex", flexDirection: "column" }}>
            <div style={{ maxWidth: 460, width: "100%", margin: "0 auto", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
              {/* Susunan, ukuran, dan jarak SAMA dengan daftar Utang (pemilik 29 Des; judul "Siapa dulu?" dan "Pilih anak" ditolak): satu baris satu anak */}
              <div className="flex items-center justify-between" style={{ padding: "10px 20px 8px", minHeight: 52 }}>
                <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-.02em", lineHeight: 1.35 }}>{modeTambah ? "Siswa Lain" : "Daftar Tagihan"}</div>
                <button onClick={() => { setDaftar(false); setModeTambah(false); }} aria-label="Tutup daftar" className="flex items-center justify-center"
                  style={{ width: 44, height: 44, marginRight: -12, border: "none", background: "transparent", color: t.text, cursor: "pointer" }}>
                  <X size={23} />
                </button>
              </div>
              <div style={{ flex: 1, minHeight: 0, margin: "0 10px", background: t.surface, borderRadius: "22px 22px 0 0", display: "flex", flexDirection: "column" }}>
              <div className="flex items-center gap-2" style={{ flex: "none", margin: "16px 10px 6px", background: t.bg, borderRadius: 12, padding: "0 12px", height: TINGGI_CARI }}>
                <Search size={18} color={t.text2} style={{ flex: "none" }} />
                <input value={cariNama} onChange={(e) => setCariNama(e.target.value)} placeholder="Cari nama…"
                  style={{ border: "none", outline: "none", background: "transparent", fontSize: 16, width: "100%", minWidth: 0, color: t.text, fontFamily: "inherit" }} />
              </div>
              <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 10px 24px" }}>
                {entri.flatMap((e, idx) => e.filter((g) => !dipisah(g)).map((g) => ({ g, idx }))).filter(({ g }) => {
                  const q = cariNama.trim().toLowerCase();
                  return !(modeTambah && gs.some((h) => h.txs[0].id === g.txs[0].id)) && (!q || `${g.customer.nama} ${g.customer.kelas || ""}`.toLowerCase().includes(q));
                }).map(({ g, idx }, n) => (
                  <button key={g.txs[0].id} onClick={() => { if (modeTambah) { setExtras((a) => [...a, { ...g, kunci: undefined }]); setModeTambah(false); } else setI(idx); setDaftar(false); }} className="flex items-center justify-between"
                    style={{ width: "100%", minHeight: 68, padding: "8px 2px", gap: 10, background: "transparent", border: "none", borderTop: n ? `1px solid ${t.divider}` : "none", textAlign: "left", cursor: "pointer", fontFamily: "inherit", color: t.text }}>
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <span style={{ display: "block", ...NAMA_DAFTAR, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{g.customer.nama}</span>
                      <span className="flex items-center" style={{ ...KET_DAFTAR, color: t.text2, gap: 6, marginTop: 1 }}>{g.customer.kelas || g.customer.tingkat || "-"}
                        {g.txs.every((x) => sudahDitagih(x.billedAt)) && <span aria-label="Sudah ditagih" style={{ display: "grid", placeItems: "center", color: "#4A8FC4" }}><IkonDitagih size={16} strokeWidth={2.4} /></span>}</span>
                    </span>
                    <span style={{ flex: "none", fontSize: 15, fontWeight: 600 }}>{rupiah(g.total)}</span>
                  </button>
                ))}
              </div>
              </div>
            </div>
          </div>
        )}

        {selesai && (
          <div style={{ flex: 1, padding: "10px 20px 24px", display: "flex", flexDirection: "column" }}>
            <div style={{ background: t.successBg, borderRadius: 18, padding: "36px 16px", textAlign: "center" }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", background: t.success, color: "#fff", display: "grid", placeItems: "center", margin: "0 auto 12px" }}><Check size={30} strokeWidth={3} /></div>
              <div style={{ fontSize: 26, fontWeight: 800, color: t.successText }}>Selesai</div>
              <div style={{ fontSize: 16, color: t.text2, marginTop: 6, fontWeight: 500 }}>
                {terkirim > 0 ? `${terkirim} anak sudah ditagih.` : "Belum ada yang ditagih."}
                {lewat > 0 ? ` ${lewat} dilewati, masih Belum Ditagih.` : ""}
              </div>
            </div>
            <button onClick={onTutup}
              style={{ marginTop: 16, width: "100%", height: 54, borderRadius: 14, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 600, fontSize: 17, cursor: "pointer" }}>
              Kembali ke daftar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}


/** Bar antrean di atas: satu garis kecil per anak. Bisa DIGERET kiri-kanan (atau diketuk) untuk loncat ke anak mana saja, sesuka Mama. */
function BarGeret({ total, i, selesai, kirimIdx, onPilih }: { total: number; i: number; selesai: boolean; kirimIdx: number[]; onPilih: (n: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tarik, setTarik] = useState(false);
  const pilih = (x: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || !total) return;
    const n = Math.max(0, Math.min(total - 1, Math.floor(((x - r.left) / r.width) * total)));
    if (n !== i) onPilih(n);
  };
  return (
    <div ref={ref} role="slider" aria-label="Geret untuk pindah anak" aria-valuemin={1} aria-valuemax={total} aria-valuenow={Math.min(i + 1, total)}
      style={{ marginTop: 0, height: 28, display: "flex", alignItems: "center", gap: 4, touchAction: "none", cursor: "grab", userSelect: "none" }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setTarik(true); pilih(e.clientX); }}
      onPointerMove={(e) => { if (tarik) pilih(e.clientX); }}
      onPointerUp={() => setTarik(false)} onPointerCancel={() => setTarik(false)}>
      {total > 40 ? (
        /* Banyak anak: satu garis putus-putus utuh (segmen kecil menghilang), penanda gelap = anak yang sedang tampil, goresan tipis = sudah terkirim */
        <div style={{ position: "relative", flex: 1, height: 22 }}>
          <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: 8, height: 6, backgroundImage: `repeating-linear-gradient(to right, ${t.border} 0, ${t.border} 8px, transparent 8px, transparent 13px)` }} />
          {kirimIdx.map((n) => <span key={n} aria-hidden="true" style={{ position: "absolute", top: 8, height: 6, left: `${(n / total) * 100}%`, width: `max(3px, ${100 / total}%)`, background: t.garisKelompok }} />)}
          {!selesai && <span aria-hidden="true" style={{ position: "absolute", top: tarik ? 6 : 7, height: tarik ? 10 : 8, width: tarik ? 28 : 22, borderRadius: 4, background: t.text, left: `calc((100% - ${tarik ? 28 : 22}px) * ${total > 1 ? i / (total - 1) : 0})`, transition: "width .12s, height .12s" }} />}
        </div>
      ) : Array.from({ length: total }, (_, n) => {
        const kini = n === i && !selesai;
        return <span key={n} style={{ flex: 1, height: tarik ? 10 : 6, borderRadius: 3, background: kirimIdx.includes(n) ? t.garisKelompok : kini ? t.text : t.border, transition: "height .12s" }} />;
      })}
    </div>
  );
}
