import { useEffect, useMemo, useRef, useState } from "react";
import { X, ChevronLeft, ChevronRight, Check, AlertTriangle, Calendar, Search, Copy, GripVertical } from "lucide-react";
import { salinTeks, BATAS_LINK_WA } from "../../lib/salin";
import IkonDitagih from "./IkonDitagih";
import { t, STRUK_MONO } from "../../lib/theme";
import { tglBulan, rupiah } from "../../lib/format";
import { mondayOf, isAkhirPekan, namaHari, labelPekan, sudahDitagih } from "../../lib/pekan";
import type { Transaction } from "../../types";

/* ============================================================
   TAGIH SATU PER SATU — satu anak (atau kakak-adik satu nomor WA) per layar.
   Mama hanya mengulang satu gerakan: ketuk hijau → WhatsApp terbuka dengan
   pesan siap → kembali → anak berikutnya sudah menunggu.
   ============================================================ */

export type Tunggakan = { label: string; total: number };
export type GrupTagih = { customer: Transaction["customer"]; txs: Transaction[]; total: number };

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
  /* Judul = tanggal ditagih (hari ini), bukan periode minggu. */
  const judul = `Tagih ${new Date().getDate()} ${["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][new Date().getMonth()]}`;
  const [i, setI] = useState(0);
  const [terkirim, setTerkirim] = useState(0);
  /** Indeks entri yang sudah dikirim (segmen bar progres). */
  const [kirimIdx, setKirimIdx] = useState<number[]>([]);
  const [toastSalin, setToastSalin] = useState(false);
  useEffect(() => { if (!toastSalin) return; const id = setTimeout(() => setToastSalin(false), 2600); return () => clearTimeout(id); }, [toastSalin]);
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
  const [susulan, setSusulan] = useState<GrupTagih[][]>([]);
  const entri0 = useMemo(() => antrean.map((anak) => anak
    .map((ids) => ids.map((id) => byId.get(id))
      .filter((x): x is Transaction => !!x && !x.paid && !x.cancelledAt && !terkirimIds.has(x.id) && pekan.includes(mondayOf(opDate(x))))
      .sort((a, b) => opDate(a).localeCompare(opDate(b)) || a.createdAt.localeCompare(b.createdAt)))
    .filter((txs) => txs.length > 0)
    .map((txs) => {
      const baru = txs.reduce((m, x) => (x.createdAt >= m.createdAt ? x : m), txs[0]);
      return { customer: baru.customer, txs, total: txs.reduce((s, x) => s + x.total, 0) } as GrupTagih;
    })), [antrean, byId, pekan, terkirimIds]);
  const entri = useMemo(() => [...entri0, ...susulan], [entri0, susulan]);

  const total = entri.length;
  const selesai = i >= total;
  const gs0 = useMemo(() => (selesai ? [] : entri[i]), [selesai, entri, i]);
  /** Saudara yang ditambahkan manual ("Tambah saudara") pada layar ini; anak yang tidak dicentang tidak ikut pesan. */
  const [extras, setExtras] = useState<GrupTagih[]>([]);
  const [tidak, setTidak] = useState<Set<number>>(new Set());
  const gs = useMemo(() => [...gs0, ...extras], [gs0, extras]);
  const gsAktif = useMemo(() => gs.filter((_, n) => !tidak.has(n)), [gs, tidak]);
  const [modeTambah, setModeTambah] = useState(false);

  /* Entri yang isinya habis (sudah lunas/pindah pekan/terkirim) dilompati otomatis */
  useEffect(() => {
    if (!selesai && gs0.length === 0) setI((n) => n + 1);
  }, [selesai, gs0.length]);

  useEffect(() => { setTeks(null); setExtras([]); setTidak(new Set()); gulirRef.current?.scrollTo({ top: 0 }); }, [i]);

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
  useEffect(() => { setTeks(null); }, [sertakan, tidak, extras]);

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

  const panjang = pesan.length > BATAS_LINK_WA;
  /** Kirim WA: pesan SELALU disalin diam-diam; pendek = wa.me dengan teks, panjang = chat kosong (tinggal tempel). */
  const kirim = async () => {
    if (!wa || !gsAktif.length) return;
    const ok = await salinTeks(pesan);
    if (panjang) {
      if (!ok) return;
      window.open(`https://wa.me/${wa}`, "_blank");
      setToastSalin(true);
    } else {
      window.open(`https://wa.me/${wa}?text=${encodeURIComponent(pesan)}`, "_blank");
    }
    onKirim(ids);
    setTerkirimIds((a) => new Set([...a, ...ids]));
    const tinggal = gs.filter((_, n) => tidak.has(n));
    if (tinggal.length) setSusulan((a) => [...a, ...tinggal.map((g) => [g])]);
    setTerkirim((n) => n + 1);
    setKirimIdx((a) => [...a, i]);
    maju();
  };

  const Pil = ({ k }: { k: string }) => (
    <span style={{ fontSize: 13, fontWeight: 700, border: "1.5px solid #A59B80", borderRadius: 999, padding: "1px 9px", lineHeight: 1.35, whiteSpace: "nowrap", verticalAlign: 3 }}>{k}</span>
  );

  return (
    <div role="dialog" aria-label={`Tagih ${judul}`} style={{ position: "fixed", inset: 0, zIndex: 75, background: t.bg, color: t.text, display: "flex", flexDirection: "column" }}>
      <div style={{ maxWidth: 460, width: "100%", margin: "0 auto", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>

        {/* Atas: X kiri, judul tengah, Cari kanan; lalu "n dari N terkirim" dan bar segmen per anak */}
        <div className="flex items-center" style={{ padding: "10px 20px 0", minHeight: 56, gap: 8 }}>
          <button onClick={onTutup} aria-label="Tutup" title="Tutup" className="flex items-center justify-center"
            style={{ flex: "none", width: 44, height: 44, borderRadius: 12, border: "none", background: t.divider, color: t.text, cursor: "pointer" }}>
            <X size={20} />
          </button>
          <div style={{ flex: 1, minWidth: 0, height: 44, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", textAlign: "center", padding: "2px 0" }}>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-.02em", lineHeight: 1.1 }}>{judul}</div>
            {total > 0 && <div style={{ fontSize: 13, color: t.text2, fontWeight: 500, lineHeight: 1 }}>{terkirim}/{total}</div>}
          </div>
          <button onClick={() => { setCariNama(""); setDaftar(true); }} aria-label="Cari anak" title="Cari anak" className="flex items-center justify-center"
            style={{ flex: "none", width: 44, height: 44, borderRadius: 12, border: "none", background: t.divider, color: t.text, cursor: "pointer" }}>
            <Search size={20} />
          </button>
        </div>
        {total > 0 && (
          <div style={{ padding: "0 20px 0" }}>
            <BarGeret total={entri.length} i={i} selesai={selesai} kirimIdx={kirimIdx} onPilih={setI} />
          </div>
        )}

        {!selesai && gs.length > 0 && (
          <>
            <div ref={gulirRef} style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 20px 16px" }}>
              {/* Karcis: satu blok per anak dengan kotak centang (kotak hitam-hangat); yang tidak dicentang redup dan tidak ikut pesan */}
              <div style={{ background: t.surface, borderRadius: 20, overflow: "hidden", position: "relative" }}>
                <div style={{ background: t.divider, padding: "16px 16px 14px" }}>
                  {gs.map((g, gi) => {
                    const on = !tidak.has(gi);
                    return (
                      <div key={gi} className="flex items-center" style={{ marginTop: gi ? 14 : 0, gap: 8 }}>
                        <div style={{ flex: 1, minWidth: 0, opacity: on ? 1 : 0.5 }}>
                          <div>
                            <span style={{ fontSize: 18, fontWeight: 700 }}>{g.customer.nama}</span>{" "}
                            <span style={{ fontSize: 18, fontWeight: 500, color: t.text2, marginLeft: 3 }}>{g.customer.kelas || g.customer.tingkat || "-"}</span>
                          </div>
                          {/* Satu jumlah saja yang besar: sendiri = jumlah anak; bersaudara = Total di bawah. */}
                          <div style={gs.length > 1 ? { fontSize: 16, fontWeight: 500, color: t.text2, marginTop: 1 } : { fontSize: 26, fontWeight: 800, letterSpacing: "-.02em", marginTop: 2 }}>{rupiah(g.total)}</div>
                        </div>
                        {gs.length > 1 && (
                          <button onClick={() => setTidak((a) => { const n = new Set(a); if (n.has(gi)) n.delete(gi); else n.add(gi); return n; })} role="checkbox" aria-checked={on} aria-label={`Tagih ${g.customer.nama}`}
                            style={{ flex: "none", width: 48, height: 48, border: "none", background: "transparent", cursor: "pointer", display: "grid", placeItems: "center" }}>
                            <Titik on={on} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                <Jahitan />
                {(() => {
                  const dasar = gsAktif.reduce((n, g) => n + g.total, 0);
                  const tgl = (() => { const dd = [...new Set(gsAktif.flatMap((g) => g.txs.map(opDate)))].sort(); return dd.length > 3 ? `${dd.length} hari` : dd.map(tglPendek).join(", "); })();
                  const adaTung = tunggakan.length > 0;
                  return (
                    <>
                      <div className="flex items-baseline justify-between" style={{ padding: adaTung ? "14px 16px 6px" : "14px 16px", gap: 10 }}>
                        <span style={{ fontSize: 14.5, color: t.text2 }}>{tgl}</span>
                        {(adaTung || gs.length > 1) && <span style={{ fontSize: adaTung ? 14.5 : 24, fontWeight: adaTung ? 600 : 800, letterSpacing: "-.02em", flex: "none", color: adaTung ? t.text2 : t.text }}>{rupiah(dasar)}</span>}
                      </div>
                      {adaTung && (
                        <>
                          <button onClick={() => setSertakan((v) => !v)} role="checkbox" aria-checked={sertakan} className="flex items-center"
                            style={{ gap: 12, width: "100%", minHeight: 44, padding: "0 16px", border: "none", background: "transparent", cursor: "pointer", fontFamily: "inherit", textAlign: "left", color: t.text2 }}>
                            <Titik on={sertakan} />
                            <span style={{ flex: 1, minWidth: 0, fontSize: 13.5, lineHeight: 1.3 }}>Tagihan sebelumnya</span>
                            <span style={{ flex: "none", fontSize: 14.5, fontWeight: 600 }}>{rupiah(totalTunggakan)}</span>
                          </button>
                          <div aria-hidden="true" style={{ borderTop: `2px dashed ${t.border}`, margin: "6px 16px 0" }} />
                          <div className="flex items-baseline justify-between" style={{ padding: "12px 16px 16px" }}>
                            <span style={{ fontSize: 14.5, fontWeight: 600, color: t.text2 }}>Total</span>
                            <span style={{ fontSize: 19, fontWeight: 800 }}>{rupiah(dasar + (sertakan ? totalTunggakan : 0))}</span>
                          </div>
                        </>
                      )}
                    </>
                  );
                })()}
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
              </div>
              {/* Kapsul: Gabung = kuning pucat, Pisah = netral. Gelembung di bawahnya selalu tampil (= yang dikirim, bisa diubah). */}
              <div className="flex items-center" style={{ marginTop: 6, gap: 8 }}>
                <button onClick={() => { setCariNama(""); setModeTambah(true); setDaftar(true); }} aria-label="Gabung dengan anak lain"
                  style={{ minHeight: 44, padding: 0, border: "none", background: "transparent", fontFamily: "inherit", cursor: "pointer" }}>
                  <span style={{ display: "block", padding: "7px 14px", borderRadius: 12, background: t.primaryLight, color: t.text, fontSize: 14.5, fontWeight: 700, lineHeight: 1.35 }}>Gabung</span>
                </button>
                {extras.length > 0 && (
                  <button onClick={() => { setExtras([]); setTidak((a) => new Set([...a].filter((n) => n < gs0.length))); }} aria-label={`Pisahkan ${extras.map((g) => g.customer.nama).join(", ")}`}
                    style={{ minWidth: 0, minHeight: 44, padding: 0, border: "none", background: "transparent", fontFamily: "inherit", cursor: "pointer" }}>
                    <span style={{ display: "block", padding: "7px 14px", borderRadius: 12, background: t.divider, color: t.text, fontSize: 14.5, fontWeight: 700, lineHeight: 1.35 }}>Pisah {extras.map((g) => g.customer.nama.trim().split(" ")[0]).join(", ")}</span>
                  </button>
                )}
              </div>
              <div style={{ background: t.successBg, borderRadius: "14px 4px 14px 14px", padding: "10px 12px 8px" }}>
                <textarea key={i} value={pesan} onChange={(e) => setTeks(e.target.value)} rows={10} aria-label="Isi pesan"
                  style={{ width: "100%", fontSize: 16, color: t.text, background: "transparent", border: "none", padding: 0, outline: "none", fontFamily: "inherit", resize: "vertical", lineHeight: 1.5, boxSizing: "border-box" }} />
                <div className="flex items-center justify-end" style={{ gap: 4, fontSize: 11.5, color: t.text2 }}>
                  {new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(".", ":")}
                  <span style={{ color: t.ditagih, display: "grid", placeItems: "center" }}><IkonDitagih size={16} strokeWidth={2.4} /></span>
                </div>
              </div>
            </div>

            {toastSalin && (
              <div style={{ position: "absolute", left: 20, right: 20, bottom: 130, display: "flex", justifyContent: "center", zIndex: 6 }}>
                <div style={{ background: t.toast, color: t.surface, borderRadius: 14, padding: "12px 16px", fontSize: 14.5, fontWeight: 500, boxShadow: "0 6px 22px rgba(60,48,20,.18)" }}>Pesan tersalin — tempel di WhatsApp</div>
              </div>
            )}

            {/* Bawah: [Kembali] [Salin] [Kirim] [Lewati] satu baris. Pesan panjang: Kirim menyalin dulu, tinggal ditempel. */}
            <div style={{ padding: "10px 20px calc(32px + env(safe-area-inset-bottom, 0px))", background: t.bg }}>
              <div className="flex items-stretch" style={{ gap: 8 }}>
                <button onClick={() => setI((n) => Math.max(0, n - 1))} disabled={i === 0} aria-label="Kembali"
                  style={{ flex: "none", width: 66, height: 60, borderRadius: 14, border: "none", background: t.divider, color: t.text, cursor: i === 0 ? "default" : "pointer", opacity: i === 0 ? 0.45 : 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, fontFamily: "inherit", fontSize: 11.5, fontWeight: 600 }}>
                  <ChevronLeft size={20} />Kembali
                </button>
                <button onClick={async () => { if (await salinTeks(pesan)) setTersalin(true); }} disabled={!gsAktif.length} aria-label={tersalin ? "Tersalin" : "Salin pesan"}
                  style={{ flex: "none", width: 66, height: 60, borderRadius: 14, border: "none", background: t.divider, color: tersalin ? t.successText : t.text, cursor: "pointer", opacity: gsAktif.length ? 1 : 0.45, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, fontFamily: "inherit", fontSize: 11.5, fontWeight: 600 }}>
                  {tersalin ? <Check size={20} /> : <Copy size={19} />}{tersalin ? "Tersalin" : "Salin"}
                </button>
                {wa ? (
                  <button onClick={kirim} disabled={!gsAktif.length} className="flex flex-col items-center justify-center"
                    style={{ flex: 1, minWidth: 0, height: 60, borderRadius: 14, border: "none", opacity: gsAktif.length ? 1 : 0.45, background: t.primary, color: t.onPrimary, fontWeight: 800, fontSize: 16, cursor: "pointer", fontFamily: "inherit" }}>
                    {sudahSemua ? "Kirim ulang" : "Kirim"}
                    {panjang && <span style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.35 }}>lalu tempel di WA</span>}
                  </button>
                ) : (
                  <div className="flex items-center justify-center" style={{ flex: 1, minWidth: 0, height: 60, fontSize: 14, fontWeight: 700, color: t.error, textAlign: "center" }}>Belum ada WA</div>
                )}
                <button onClick={() => { setLewat((n) => n + gs.length); maju(); }} aria-label="Lewati"
                  style={{ flex: "none", width: 66, height: 60, borderRadius: 14, border: "none", background: t.divider, color: t.text, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, fontFamily: "inherit", fontSize: 11.5, fontWeight: 600 }}>
                  <ChevronRight size={20} />Lewati
                </button>
              </div>
            </div>
          </>
        )}

        {daftar && (
          <div style={{ position: "absolute", inset: 0, zIndex: 5, background: t.bg, display: "flex", flexDirection: "column" }}>
            <div style={{ maxWidth: 460, width: "100%", margin: "0 auto", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
              <div className="flex items-center justify-between" style={{ padding: "20px 20px 8px", minHeight: 70 }}>
                <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: "-.02em" }}>{modeTambah ? "Gabung dengan siapa?" : "Siapa dulu?"}</div>
                <button onClick={() => { setDaftar(false); setModeTambah(false); }} aria-label="Tutup daftar" className="flex items-center gap-1"
                  style={{ height: 44, padding: "0 14px", borderRadius: 12, border: `1.5px solid ${t.border}`, background: t.surface, color: t.text2, fontSize: 15, fontWeight: 700, cursor: "pointer" }}>
                  <X size={17} /> Tutup
                </button>
              </div>
              <div className="flex items-center gap-2" style={{ margin: "0 20px 8px", background: t.surface, border: `1.5px solid ${t.border}`, borderRadius: 12, padding: "0 12px", height: 44 }}>
                <Search size={18} color={t.text2} style={{ flex: "none" }} />
                <input value={cariNama} onChange={(e) => setCariNama(e.target.value)} placeholder="Cari nama…"
                  style={{ border: "none", outline: "none", background: "transparent", fontSize: 16, width: "100%", minWidth: 0, color: t.text, fontFamily: "inherit" }} />
              </div>
              <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 20px 24px" }}>
                {entri.map((gsx, idx) => ({ gsx, idx })).filter(({ gsx }) => {
                  const q = cariNama.trim().toLowerCase();
                  return gsx.length > 0 && !(modeTambah && (gsx === gs0 || gsx.some((g) => extras.includes(g)))) && (!q || gsx.some((g) => `${g.customer.nama} ${g.customer.kelas || ""}`.toLowerCase().includes(q)));
                }).map(({ gsx, idx }) => {
                  const sudah = gsx.every((g) => g.txs.every((x) => sudahDitagih(x.billedAt)));
                  return (
                    <button key={idx} onClick={() => { if (modeTambah) { setExtras((a) => [...a, ...gsx]); setModeTambah(false); } else setI(idx); setDaftar(false); }} className="flex items-center justify-between"
                      style={{ width: "100%", minHeight: 58, padding: "6px 2px", gap: 10, background: "transparent", border: "none", borderBottom: `1px solid ${t.divider}`, textAlign: "left", cursor: "pointer", fontFamily: "inherit", color: t.text }}>
                      <span style={{ minWidth: 0, lineHeight: 1.35 }}>
                        <span style={{ display: "block", fontSize: 16.5, fontWeight: 600 }}>{gsx.map((g) => g.customer.nama).join(" + ")}</span>
                        <span style={{ display: "block", fontSize: 13, color: t.text2, fontFamily: STRUK_MONO }}>{gsx[0].customer.kelas || gsx[0].customer.tingkat || "-"}</span>
                      </span>
                      <span className="flex items-center gap-2" style={{ flex: "none" }}>
                        <span style={{ fontSize: 16, fontWeight: 600 }}>{rupiah(gsx.reduce((s, g) => s + g.total, 0))}</span>
                        {sudah && <span aria-label="Sudah ditagih" style={{ display: "grid", placeItems: "center", color: t.ditagih }}><IkonDitagih size={18} strokeWidth={2.4} /></span>}
                      </span>
                    </button>
                  );
                })}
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

/** Titik pilih: terang (kuning) = ikut ditagih, gelap = tidak dipilih. */
function Titik({ on }: { on: boolean }) {
  return <span aria-hidden="true" style={{ width: 26, height: 26, borderRadius: "50%", flex: "none", boxSizing: "border-box", background: on ? t.primary : t.garisKelompok }} />;
}

/** Jahitan karcis: hiasan saja (putus-putus, warna garis biasa, coakan di tepi). */
function Jahitan() {
  return (
    <div style={{ position: "relative", height: 2, margin: "0" }}>
      <div aria-hidden="true" style={{ position: "absolute", left: 14, right: 14, top: 0, height: 2, backgroundImage: `repeating-linear-gradient(to right, ${t.border} 0, ${t.border} 7px, transparent 7px, transparent 12px)` }} />
      <span aria-hidden="true" style={{ position: "absolute", left: -9, top: -8, width: 18, height: 18, borderRadius: "50%", background: t.bg }} />
      <span aria-hidden="true" style={{ position: "absolute", right: -9, top: -8, width: 18, height: 18, borderRadius: "50%", background: t.bg }} />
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
