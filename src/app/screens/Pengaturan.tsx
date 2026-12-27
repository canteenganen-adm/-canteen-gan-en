import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Store, Printer, MessageCircle, Info, X, Check, Plus, Trash2, Pencil,
  Search, Ellipsis, ChevronRight, ChevronDown, ChevronUp, Clock, GraduationCap, Landmark,
  Link2, Copy, Share2, BookOpen, ChartColumn, History, UserRound, Utensils, ShoppingCart,
} from "lucide-react";
import CatatanPerubahan from "./CatatanPerubahan";
import PilihNama from "../components/PilihNama";
import { namaUntukHeader } from "../../lib/siapa";
import { WAJIB_LOGIN } from "../../lib/auth";
import KepalaSub, { TombolTutup } from "../components/KepalaSub";
import RailKategori from "../components/RailKategori";
import AkunSheet from "../components/AkunSheet";
import { t, NAV_HEIGHT, BAR_BAWAH } from "../../lib/theme";
import { fetchMasukBulan } from "../../lib/canteenApi";
import CadanganBulanLalu from "../components/CadanganBulanLalu";
import { uid, rupiah, serviceDateLabel } from "../../lib/format";
import { BERITA_KUNCI, rakitBerita, uraiBerita } from "../../lib/waTemplate";
import { TINGKAT_LIST, NO_KELAS_TINGKAT } from "../../lib/constants";
import KesehatanBaris from "../components/KesehatanBaris";
import LembarCetakPO, { type GrupCetak } from "../components/LembarCetakPO";

/** Contoh pesanan untuk Tes Cetak (bukan data asli): cukup untuk memeriksa kertas, huruf, dan batas tepi printer. */
const CONTOH_CETAK: GrupCetak[] = [
  { nama: "Contoh Anak A", tingkat: "SD", kelas: "3B", ambil: "Istirahat 1", allPacked: false, jumlahPesanan: 1, kode: ["PO-TES001"], items: [{ name: "nasi goreng", variant: "M", price: 12000, qty: 1 }, { name: "es teh", variant: null, price: 3000, qty: 2, note: "kurang manis" }] },
  { nama: "Contoh Anak B", tingkat: "TK", kelas: "TK B", ambil: "Pulang Sekolah", allPacked: false, jumlahPesanan: 1, kode: ["PO-TES002"], items: [{ name: "mie ayam", variant: null, price: 10000, qty: 1 }] },
  { nama: "Contoh Anak C", tingkat: "SMP", kelas: "8A", ambil: "Istirahat 2", allPacked: false, jumlahPesanan: 1, kode: ["PO-TES003"], items: [{ name: "bakso", variant: "L", price: 15000, qty: 1 }, { name: "es jeruk", variant: null, price: 5000, qty: 1 }] },
];
import type { CanteenSettings, Kelas, MenuItem, Transaction, TransactionCustomer, PickupSchedule } from "../../types";

/* ============================================================
   PENGATURAN — Canteen Gan En  (tab Kantin: profil, Laporan, ubin pengaturan, Catatan, Pengguna)
   HANYA config jarang berubah — Nama Kantin, Printer, WhatsApp,
   Daftar Kelas (per Tingkat), Edit Pesanan, Backup, Tentang.
   ============================================================ */

const KELAS_TINGKAT = TINGKAT_LIST.filter((tg) => tg !== NO_KELAS_TINGKAT);
const MIN_WA = 10;
const BULAN_PANJANG = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const BLN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const fmtDate = (iso: string) => { const d = new Date(iso); return `${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}`; };
const sisaHari = (deletedAt: string) => Math.max(0, Math.ceil(30 - (Date.now() - new Date(deletedAt).getTime()) / 86400000));

export default function Pengaturan({
  settings,
  onChange,
  kelasList,
  onAddKelas,
  onPatchKelas,
  onRemoveKelas,
  onClose: _onClose,
  onOpenLaporan,
  transactions,
  menus,
  pickupPresets,
  onSetPickupPresets,
  pickupSchedules,
  onSetPickupSchedules,
  onEditCustomer,
  trashTransactions,
  onLoadTrash,
  onRestoreFromTrash,
  onHardDeleteFromTrash,
  poLink,
  serviceDate,
  preorderOpen,
}: {
  settings: CanteenSettings;
  onChange: (patch: Partial<CanteenSettings>) => void;
  kelasList: Kelas[];
  onAddKelas: (k: Kelas) => void;
  onPatchKelas: (id: string, fields: Partial<Kelas>) => void;
  onRemoveKelas: (id: string) => void;
  onClose?: () => void;
  onOpenLaporan: () => void;
  transactions: Transaction[];
  menus: MenuItem[];
  pickupPresets: string[];
  onSetPickupPresets: (presets: string[]) => void;
  pickupSchedules: PickupSchedule[];
  onSetPickupSchedules: (schedules: PickupSchedule[]) => void;
  onEditCustomer: (id: string, customer: TransactionCustomer, waktuAmbil?: string) => void;
  trashTransactions: Transaction[];
  onLoadTrash: () => void;
  onRestoreFromTrash: (id: string) => void;
  onHardDeleteFromTrash: (id: string) => void;
  poLink: string;
  serviceDate: string;
  preorderOpen: boolean;
}) {
  const [toast, setToast] = useState<string | null>(null);
  const [profilOpen, setProfilOpen] = useState(false);
  const [printerOpen, setPrinterOpen] = useState(false);
  const [tesCetak, setTesCetak] = useState(false);
  const [tagihanOpen, setTagihanOpen] = useState(false);
  const [panduanOpen, setPanduanOpen] = useState(false);
  /* Ringkasan kartu Laporan: bulan ini (Lunas) + bulan lalu untuk persen naik/turun */
  const [ringkas, setRingkas] = useState<{ masuk: number; po: number; pj: number; prev: number } | null>(null);
  useEffect(() => {
    const n = new Date(Date.now() + 7 * 3_600_000);
    const y = n.getUTCFullYear(), m = n.getUTCMonth();
    const py = m === 0 ? y - 1 : y, pm = m === 0 ? 11 : m - 1;
    Promise.all([fetchMasukBulan(y, m), fetchMasukBulan(py, pm, n.getUTCDate())])
      .then(([a, b]) => setRingkas({ masuk: a.masuk, po: a.po, pj: a.pj, prev: b.masuk }))
      .catch(() => {});
  }, []);

  // --- Daftar Kelas state ---
  const [tingkatFilter, setTingkatFilter] = useState(KELAS_TINGKAT[0]);
  const [newNama, setNewNama] = useState("");
  const [editingKelasId, setEditingKelasId] = useState<string | null>(null);
  const [editKelasNama, setEditKelasNama] = useState("");

  // --- Waktu Ambil state ---
  const [waktuAmbilOpen, setWaktuAmbilOpen] = useState(false);
  const [expandedSchedules, setExpandedSchedules] = useState<Set<string>>(new Set());
  const [daftarKelasOpen, setDaftarKelasOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [catatanOpen, setCatatanOpen] = useState(false);
  const [gantiNama, setGantiNama] = useState(false);
  const [akunOpen, setAkunOpen] = useState(false);
  const [, segarNama] = useState(0);
  const [sampahBuka, setSampahBuka] = useState<string | null>(null);
  const [hardDeleteConfirmId, setHardDeleteConfirmId] = useState<string | null>(null);
  // Bagikan Link Pemesanan — dipindah dari PO Admin (dipakai jarang)
  const [linkOpen, setLinkOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const handleCopyLink = () => {
    navigator.clipboard.writeText(poLink).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const handleShareLinkWA = () => {
    const text = encodeURIComponent(
      preorderOpen
        ? `Halo Papa/Mama,\n\nPre-order Kantin Gan En untuk ${serviceDateLabel(serviceDate)} telah dibuka.\n\nSilakan melakukan pemesanan melalui tautan berikut:\n${poLink}\n\nGan En`
        : "Pre-order untuk tanggal ini sudah ditutup."
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };
  const [newPreset, setNewPreset] = useState("");
  const [editingPresetIdx, setEditingPresetIdx] = useState<number | null>(null);
  const [editPresetVal, setEditPresetVal] = useState("");

  const addPreset = () => {
    const val = newPreset.trim();
    if (!val) return;
    if (pickupPresets.some((p) => p.toLowerCase() === val.toLowerCase())) { setToast("Waktu ambil sudah ada."); return; }
    onSetPickupPresets([...pickupPresets, val]);
    setNewPreset("");
  };
  const removePreset = (idx: number) => {
    if (pickupPresets.length <= 1) { setToast("Minimal 1 waktu ambil harus ada."); return; }
    const removedName = pickupPresets[idx];
    onSetPickupPresets(pickupPresets.filter((_, i) => i !== idx));
    onSetPickupSchedules(pickupSchedules.filter(s => s.name !== removedName));
  };
  const startPresetEdit = (idx: number) => { setEditingPresetIdx(idx); setEditPresetVal(pickupPresets[idx]); };
  const savePresetEdit = () => {
    const val = editPresetVal.trim();
    if (!val || editingPresetIdx === null) { setEditingPresetIdx(null); return; }
    if (pickupPresets.some((p, i) => i !== editingPresetIdx && p.toLowerCase() === val.toLowerCase())) {
      setToast("Waktu ambil sudah ada."); return;
    }
    const oldName = pickupPresets[editingPresetIdx];
    const next = [...pickupPresets];
    next[editingPresetIdx] = val;
    onSetPickupPresets(next);
    onSetPickupSchedules(pickupSchedules.map(s => s.name === oldName ? { ...s, name: val } : s));
    setEditingPresetIdx(null);
  };

  // --- Schedule helpers ---
  const scheduleFor = (name: string): PickupSchedule =>
    pickupSchedules.find(s => s.name === name) || { name, byTingkat: {} };
  const setDefaultTime = (presetName: string, time: string) => {
    const cur = scheduleFor(presetName);
    const filtered = pickupSchedules.filter(s => s.name !== presetName);
    onSetPickupSchedules([...filtered, { ...cur, defaultTime: time || undefined }]);
  };
  const setTingkatTime = (presetName: string, tingkat: string, time: string) => {
    const cur = scheduleFor(presetName);
    const byTingkat = { ...(cur.byTingkat || {}) };
    if (time) byTingkat[tingkat] = time;
    else delete byTingkat[tingkat];
    const filtered = pickupSchedules.filter(s => s.name !== presetName);
    onSetPickupSchedules([...filtered, { ...cur, byTingkat }]);
  };
  const toggleScheduleExpand = (name: string) => {
    setExpandedSchedules(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name); else next.add(name);
      return next;
    });
  };

  // --- Edit Pesanan state ---
  const [editPesananOpen, setEditPesananOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [eNama, setENama] = useState("");
  const [eTingkat, setETingkat] = useState("");
  const [eKelas, setEKelas] = useState("");
  const [eWa, setEWa] = useState("");
  const [eAmbil, setEAmbil] = useState("");
  const [eTried, setETried] = useState(false);
  const [showKelasSheet, setShowKelasSheet] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (editPesananOpen && !editingTx) searchRef.current?.focus();
  }, [editPesananOpen, editingTx]);

  // Daftar Kelas helpers
  const kelasForTingkat = kelasList.filter((k) => k.tingkat === tingkatFilter);
  const addKelas = () => {
    const nama = newNama.trim();
    if (!nama) return;
    onAddKelas({ id: uid(), tingkat: tingkatFilter, nama });
    setNewNama("");
  };
  const startKelasEdit = (k: Kelas) => { setEditingKelasId(k.id); setEditKelasNama(k.nama); };
  const saveKelasEdit = () => {
    if (editingKelasId && editKelasNama.trim()) onPatchKelas(editingKelasId, { nama: editKelasNama.trim() });
    setEditingKelasId(null);
  };

  // Edit Pesanan search
  const searchResults = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) return [];
    return [...transactions]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((tx) => {
        const nama = tx.customer.nama.toLowerCase();
        const wa = (tx.customer.wa || "").toLowerCase();
        return nama.includes(q) || wa.includes(q);
      });
  }, [transactions, searchQ]);

  // Edit Pesanan form
  const eWaDigits = eWa.replace(/\D/g, "");
  const eKelasNeeded = eTingkat !== "" && eTingkat !== NO_KELAS_TINGKAT;
  const eKelasOptions = kelasList.filter((k) => k.tingkat === eTingkat);
  const needsAmbil = editingTx?.source === "preorder";
  const eInvalid =
    eNama.trim().length < 2 ||
    !eTingkat ||
    (eKelasNeeded && !eKelas) ||
    eWaDigits.length < MIN_WA ||
    (needsAmbil && !eAmbil);

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setENama(tx.customer.nama);
    setETingkat(tx.customer.tingkat || "");
    setEKelas(tx.customer.kelas || "");
    setEWa(tx.customer.wa || "");
    setEAmbil(tx.waktuAmbil || "");
    setETried(false);
    setShowKelasSheet(false);
  };

  const saveEdit = () => {
    if (eInvalid) { setETried(true); return; }
    const customer: TransactionCustomer = {
      nama: eNama.trim(),
      tingkat: eTingkat,
      kelas: eKelasNeeded ? eKelas : "",
      wa: eWaDigits,
    };
    onEditCustomer(editingTx!.id, customer, needsAmbil ? eAmbil : undefined);
    setToast(`Pesanan ${eNama.trim()} berhasil diperbarui.`);
    setEditingTx(null);
  };

  /* ===== VIEW: Edit Form ===== */
  if (editPesananOpen && editingTx) {
    return (
      <div style={{ background: t.bg, color: t.text, minHeight: "100%" }}>
        <div style={{ maxWidth: 460, margin: "0 auto", padding: "0 0 60px" }}>
          <KepalaSub judul="Edit Pesanan" sub={editingTx.orderNo || editingTx.id.slice(0, 8).toUpperCase()} onBack={() => setEditingTx(null)} />

          <div style={{ padding: "0 20px" }}>
            {/* Nama */}
            <EField label="Nama" req err={eTried && eNama.trim().length < 2}>
              <input value={eNama} onChange={(e) => setENama(e.target.value)}
                placeholder="Nama lengkap" style={eInp(eTried && eNama.trim().length < 2)} />
            </EField>

            {/* Tingkat */}
            <EField label="Tingkat" req err={eTried && !eTingkat}>
              <div className="flex gap-2" style={{ flexWrap: "wrap" }}>
                {TINGKAT_LIST.map((tg) => {
                  const on = tg === eTingkat;
                  return (
                    <button key={tg} onClick={() => { setETingkat(tg); setEKelas(""); }}
                      style={{ height: 44, padding: "0 14px", borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: "pointer",
                        border: `1.5px solid ${on ? t.primaryLine : t.border}`, background: on ? t.primary : t.surface, color: on ? t.onPrimary : t.text2 }}>
                      {tg}
                    </button>
                  );
                })}
              </div>
            </EField>

            {/* Kelas */}
            {eKelasNeeded && (
              <EField label="Kelas" req err={eTried && !eKelas}>
                <button onClick={() => setShowKelasSheet(true)}
                  className="flex items-center justify-between"
                  style={{ ...eInp(eTried && !eKelas), cursor: "pointer", textAlign: "left" }}>
                  <span style={{ color: eKelas ? t.text : t.textDis }}>{eKelas || "Pilih kelas…"}</span>
                  <ChevronRight size={18} color={t.text2} />
                </button>
              </EField>
            )}

            {/* WhatsApp */}
            <EField label="Nomor WhatsApp" req err={eTried && eWaDigits.length < MIN_WA}>
              <input value={eWa} onChange={(e) => setEWa(e.target.value.replace(/\D/g, ""))}
                placeholder="08…" inputMode="numeric"
                style={eInp(eTried && eWaDigits.length < MIN_WA)} />
            </EField>

            {/* Waktu Ambil — hanya Pre-order */}
            {needsAmbil && (
              <EField label="Waktu Ambil" req err={eTried && !eAmbil}>
                <div className="flex gap-2" style={{ flexWrap: "wrap" }}>
                  {pickupPresets.map((p) => {
                    const on = p === eAmbil;
                    return (
                      <button key={p} onClick={() => setEAmbil(p)}
                        className="flex items-center gap-1"
                        style={{ height: 46, padding: "0 14px", borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: "pointer",
                          border: `1.5px solid ${on ? t.primaryLine : t.border}`, background: on ? t.primaryLight : t.surface, color: on ? t.amberText : t.text2 }}>
                        <Clock size={14} /> {p}
                      </button>
                    );
                  })}
                </div>
              </EField>
            )}

            <button onClick={saveEdit}
              style={{ width: "100%", height: 54, borderRadius: 14, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 800, fontSize: 16, cursor: "pointer", marginTop: 8 }}>
              Simpan Perubahan
            </button>
          </div>
        </div>

        {/* Kelas bottom sheet */}
        {showKelasSheet && (
          <div style={{ position: "fixed", inset: 0, zIndex: 80, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
            <div onClick={() => setShowKelasSheet(false)} style={{ position: "absolute", inset: 0, background: "rgba(47,42,36,.35)" }} />
            <div style={{ position: "relative", background: t.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxWidth: 460, width: "100%", margin: "0 auto", maxHeight: "70vh", overflowY: "auto", padding: 20 }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-.01em" }}>Pilih Kelas · {eTingkat}</div>
                <TombolTutup onClick={() => setShowKelasSheet(false)} />
              </div>
              {eKelasOptions.length === 0 ? (
                <div style={{ color: t.text2, fontSize: 14, padding: "8px 0" }}>Belum ada kelas untuk {eTingkat}.</div>
              ) : eKelasOptions.map((k) => {
                const on = k.nama === eKelas;
                return (
                  <button key={k.id} onClick={() => { setEKelas(k.nama); setShowKelasSheet(false); }}
                    className="flex items-center justify-between"
                    style={{ width: "100%", height: 52, marginBottom: 4, borderRadius: 14, border: "none", background: on ? t.primaryLight : "transparent", padding: "0 16px", cursor: "pointer" }}>
                    <span style={{ fontSize: 15.5, fontWeight: 700, color: on ? t.amberText : t.text }}>{k.nama}</span>
                    {on && <Check size={18} color={t.amberText} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {toast && <Toast msg={toast} />}
      </div>
    );
  }

  /* ===== VIEW: Waktu Ambil ===== */
  if (waktuAmbilOpen) {
    return (
      <div style={{ background: t.bg, color: t.text, minHeight: "100%" }}>
        <div style={{ maxWidth: 460, margin: "0 auto", padding: "0 0 60px" }}>
          <KepalaSub judul="Waktu Ambil" onBack={() => { setWaktuAmbilOpen(false); setEditingPresetIdx(null); setNewPreset(""); }} />

          <div style={{ padding: "0 20px" }}>
            <button onClick={() => { setWaktuAmbilOpen(false); setEditingPresetIdx(null); setNewPreset(""); setDaftarKelasOpen(true); }}
              className="flex items-center gap-3"
              style={{ width: "100%", minHeight: 56, padding: "0 16px", marginBottom: 12, borderRadius: 18, border: "none", background: t.surface, cursor: "pointer", fontFamily: "inherit", color: t.text }}>
              <GraduationCap size={20} color={t.amberText} />
              <span style={{ flex: 1, textAlign: "left", fontSize: 16, fontWeight: 600 }}>Daftar Kelas</span>
              <ChevronRight size={18} color={t.text2} />
            </button>

            {pickupPresets.map((p, idx) => {
              const sched = scheduleFor(p);
              const isExpanded = expandedSchedules.has(p);
              return (
                <div key={idx} style={{ background: t.surface, borderRadius: 18, marginBottom: 12, overflow: "hidden" }}>
                  {/* SATU baris: nama · jam (ketuk untuk mengisi) · panah buka rincian per tingkat */}
                  <div className="flex items-center gap-2" style={{ padding: "0 8px 0 14px", height: 56 }}>
                    {editingPresetIdx === idx ? (
                      <>
                        <input value={editPresetVal} onChange={(e) => setEditPresetVal(e.target.value)} autoFocus
                          onKeyDown={(e) => e.key === "Enter" && savePresetEdit()}
                          style={{ ...inp, flex: 1, height: 42 }} />
                        <button onClick={savePresetEdit} style={iconBtn(t.successBg, t.successText)}>
                          <Check size={16} />
                        </button>
                      </>
                    ) : (
                      <>
                        <Clock size={15} color={t.amberText} style={{ flex: "none" }} />
                        <span style={{ fontSize: 16, fontWeight: 600, flex: 1, minWidth: 0 }}>{p}</span>
                        <input type="time" value={sched.defaultTime || ""} aria-label={`Jam ${p}`}
                          onChange={(e) => setDefaultTime(p, e.target.value)}
                          style={{ border: "none", borderRadius: 8, padding: "7px 8px", fontSize: 16, fontWeight: 500, color: sched.defaultTime ? t.text : t.textDis, background: t.surfaceSoft, fontFamily: "inherit" }} />
                        <button onClick={() => toggleScheduleExpand(p)} aria-label="Atur per tingkat" aria-expanded={isExpanded}
                          style={{ width: 44, height: 44, flex: "none", border: "none", background: "transparent", color: t.text2, cursor: "pointer", display: "grid", placeItems: "center" }}>
                          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </button>
                      </>
                    )}
                  </div>

                  {/* Rincian: jam per tingkat + ubah nama / hapus (jarang dipakai, jadi tersembunyi sampai dibuka) */}
                  {isExpanded && (
                    <div style={{ borderTop: `1px solid ${t.divider}` }}>
                      {TINGKAT_LIST.map((tingkat, ti) => {
                        const tingkatTime = sched.byTingkat?.[tingkat] || "";
                        const isGK = tingkat === "Guru/Karyawan";
                        return (
                          <div key={tingkat} className="flex items-center gap-3"
                            style={{ padding: "9px 14px", borderBottom: ti < TINGKAT_LIST.length - 1 ? `1px solid ${t.divider}` : undefined }}>
                            <span style={{ flex: 1, fontSize: 15, fontWeight: 500, color: t.text }}>{tingkat}</span>
                            <span style={{ fontSize: 14, color: t.text2 }}>
                              {!tingkatTime && !isGK && sched.defaultTime ? sched.defaultTime : ""}
                              {!tingkatTime && isGK ? "Tidak dicek" : ""}
                            </span>
                            <input type="time" value={tingkatTime}
                              onChange={(e) => setTingkatTime(p, tingkat, e.target.value)}
                              style={{ border: "none", borderRadius: 8, padding: "7px 8px", fontSize: 16, fontWeight: 500, color: tingkatTime ? t.text : t.textDis, background: t.bg, fontFamily: "inherit" }} />
                          </div>
                        );
                      })}
                      <div className="flex" style={{ borderTop: `1px solid ${t.divider}`, padding: "4px 8px" }}>
                        <button onClick={() => startPresetEdit(idx)} className="flex items-center justify-center gap-1.5"
                          style={{ flex: 1, minHeight: 48, border: "none", background: "transparent", color: t.text2, fontFamily: "inherit", fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}>
                          <Pencil size={15} /> Ubah nama
                        </button>
                        <button onClick={() => removePreset(idx)} className="flex items-center justify-center gap-1.5"
                          title={pickupPresets.length <= 1 ? "Minimal 1 waktu ambil" : "Hapus"}
                          style={{ flex: 1, minHeight: 48, border: "none", background: "transparent", color: t.error, fontFamily: "inherit", fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}>
                          <Trash2 size={15} /> Hapus
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex items-center gap-2" style={{ marginTop: 4 }}>
              <input value={newPreset} onChange={(e) => setNewPreset(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addPreset()}
                placeholder="Tambah waktu ambil baru…"
                style={{ ...inp, flex: 1, height: 48 }} />
              <button onClick={addPreset} style={iconBtn(t.primary, t.onPrimary)}><Plus size={17} /></button>
            </div>
          </div>
        </div>
        {toast && <Toast msg={toast} />}
      </div>
    );
  }

  /* ===== VIEW: Cari Pesanan ===== */
  if (editPesananOpen) {
    return (
      <div style={{ background: t.bg, color: t.text, minHeight: "100%" }}>
        <div style={{ maxWidth: 460, margin: "0 auto", padding: "0 0 60px" }}>
          {/* Sticky header */}
          <div style={{ paddingBottom: 12, position: "sticky", top: 0, background: t.bg, zIndex: 5 }}>
            <KepalaSub judul="Edit Pesanan" onBack={() => setEditPesananOpen(false)} />
            <div className="flex items-center gap-2"
              style={{ background: t.surface, borderRadius: 14, padding: "0 14px", height: 48, margin: "0 20px" }}>
              <Search size={18} color={t.text2} />
              <input ref={searchRef} value={searchQ} onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Cari nama atau nomor WA…"
                style={{ border: "none", outline: "none", background: "transparent", fontSize: 15.5, width: "100%", color: t.text, fontFamily: "inherit" }} />
              {searchQ && (
                <X size={17} color={t.text2} style={{ cursor: "pointer" }} onClick={() => setSearchQ("")} />
              )}
            </div>
          </div>

          <div style={{ padding: "0 20px" }}>
            {!searchQ.trim() && (
              <div style={{ textAlign: "center", color: t.text2, fontSize: 14.5, padding: "48px 10px" }}>
                Cari dulu nama atau nomor WA-nya.
              </div>
            )}
            {searchQ.trim() && searchResults.length === 0 && (
              <div style={{ textAlign: "center", color: t.text2, fontSize: 14.5, padding: "48px 10px" }}>
                Tidak ada pesanan yang cocok.
              </div>
            )}
            {searchResults.map((tx) => {
              const isCancelled = !!tx.cancelledAt;
              const statusLabel = isCancelled ? "Dibatalkan" : tx.paid ? "Lunas" : "Belum Dibayar";
              const statusColor = isCancelled ? t.text2 : tx.paid ? t.successText : t.amberText;
              const statusBg = isCancelled ? t.surfaceSoft : tx.paid ? t.successBg : t.primaryLight;
              const kelasParts = [tx.customer.tingkat, tx.customer.kelas].filter(Boolean).join(" · ");
              return (
                <button key={tx.id} onClick={() => openEditTx(tx)}
                  style={{ width: "100%", background: t.surface, border: "none", borderRadius: 18, padding: "14px 16px", marginBottom: 10, cursor: "pointer", textAlign: "left" }}>
                  <div className="flex items-start justify-between gap-2">
                    <div style={{ fontSize: 16, fontWeight: 700, color: t.text }}>{tx.customer.nama}</div>
                    <span style={{ fontSize: 12, fontWeight: 700, padding: "3px 9px", borderRadius: 999, background: statusBg, color: statusColor, whiteSpace: "nowrap", flex: "none" }}>
                      {statusLabel}
                    </span>
                  </div>
                  {kelasParts && (
                    <div style={{ fontSize: 13.5, color: t.text2, marginTop: 4 }}>
                      {kelasParts}
                      {tx.customer.wa && <span> · {tx.customer.wa}</span>}
                    </div>
                  )}
                  <div style={{ fontSize: 14, color: t.text2, marginTop: 3 }}>
                    {tx.source === "preorder" ? "Pre-order" : "Penjualan"} · {tx.label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        {toast && <Toast msg={toast} />}
      </div>
    );
  }

  /* ===== VIEW: Daftar Kelas ===== */
  if (daftarKelasOpen) {
    return (
      <div style={{ background: t.bg, color: t.text, minHeight: "100%" }}>
        <div style={{ maxWidth: 460, margin: "0 auto", padding: "0 0 60px" }}>
          <KepalaSub judul="Daftar Kelas" onBack={() => { setDaftarKelasOpen(false); setEditingKelasId(null); setNewNama(""); }} />

          <div style={{ padding: "0 20px" }}>
            <div style={{ margin: "-4px -10px 10px" }}>
              <RailKategori kecil pilihan={KELAS_TINGKAT.map((x) => ({ id: x, label: x }))} nilai={tingkatFilter} onPilih={setTingkatFilter} />
            </div>

            {kelasForTingkat.length === 0 && (
              <div style={{ fontSize: 15, color: t.text2, padding: "8px 0" }}>Belum ada kelas untuk {tingkatFilter}.</div>
            )}
            <div style={{ background: t.surface, borderRadius: 18, padding: "0 6px 0 18px", marginBottom: 12 }}>
            {kelasForTingkat.map((k, i) => (
              <div key={k.id} className="flex items-center gap-2" style={{ minHeight: 56, borderTop: i ? `1px solid ${t.divider}` : "none" }}>
                {editingKelasId === k.id ? (
                  <>
                    <input value={editKelasNama} onChange={(e) => setEditKelasNama(e.target.value)} autoFocus
                      onKeyDown={(e) => e.key === "Enter" && saveKelasEdit()}
                      style={{ ...inp, flex: 1, height: 48 }} />
                    <button onClick={saveKelasEdit} style={iconBtn(t.successBg, t.successText)}>
                      <Check size={16} />
                    </button>
                  </>
                ) : (
                  <>
                    <div className="flex items-center" style={{ flex: 1, fontSize: 16, fontWeight: 600 }}>
                      {k.nama}
                    </div>
                    <button onClick={() => startKelasEdit(k)} aria-label={`Ubah ${k.nama}`} style={ikonPolos(t.text2)}><Pencil size={19} /></button>
                    <button onClick={() => onRemoveKelas(k.id)} aria-label={`Hapus ${k.nama}`} style={ikonPolos(t.error)}><Trash2 size={19} /></button>
                  </>
                )}
              </div>
            ))}
            </div>

            <div className="flex items-center gap-2" style={{ marginTop: 4 }}>
              <input value={newNama} onChange={(e) => setNewNama(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addKelas()}
                placeholder={`Kelas baru untuk ${tingkatFilter}…`}
                style={{ ...inp, flex: 1, height: 48 }} />
              <button onClick={addKelas} style={iconBtn(t.primary, t.onPrimary)}><Plus size={17} /></button>
            </div>
          </div>
        </div>
        {toast && <Toast msg={toast} />}
      </div>
    );
  }

  /* ===== VIEW: Catatan Perubahan ===== */
  if (catatanOpen) return <CatatanPerubahan onBack={() => setCatatanOpen(false)} />;

  /* ===== VIEW: Tong Sampah ===== */
  if (trashOpen) {
    return (
      <div style={{ background: t.bg, color: t.text, minHeight: "100%" }}>
        <div style={{ maxWidth: 460, margin: "0 auto", padding: "0 0 60px" }}>
          <KepalaSub judul="Tong Sampah" onBack={() => setTrashOpen(false)} />

          <div style={{ padding: "0 20px" }}>
            {trashTransactions.length > 0 && <div style={{ fontSize: 14.5, fontWeight: 500, color: t.text2, margin: "0 0 12px 4px" }}>Hilang sendiri setelah 30 hari</div>}

            {trashTransactions.length === 0 ? (
              <div style={{ textAlign: "center", padding: "56px 20px" }}>
                <div style={{ width: 56, height: 56, borderRadius: 14, background: t.surfaceSoft, color: t.text2, display: "grid", placeItems: "center", margin: "0 auto 12px" }}>
                  <Trash2 size={26} />
                </div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>Tong sampah kosong</div>
              </div>
            ) : (
              <div style={{ background: t.surface, borderRadius: 18, padding: "0 6px 0 18px" }}>
                {/* Pulihkan = tombol utama; "Hapus permanen" baru terlihat setelah ⋯ supaya tidak salah ketuk (pemilik 27 Des: "masih desain lama"). */}
                {trashTransactions.map((tx, i) => {
                  const sisa = tx.deletedAt ? sisaHari(tx.deletedAt) : 30;
                  const kelas = tx.customer.kelas || tx.customer.tingkat;
                  const buka = sampahBuka === tx.id;
                  return (
                    <div key={tx.id} style={{ borderTop: i ? `1px solid ${t.divider}` : "none" }}>
                      <div className="flex items-center" style={{ minHeight: 68, gap: 4 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="flex items-baseline" style={{ gap: 6, lineHeight: 1.35 }}>
                            <span style={{ fontSize: 16, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tx.customer.nama || "Tanpa nama"}</span>
                            {kelas && <span style={{ fontSize: 14, fontWeight: 500, color: t.text2, flex: "none" }}>{kelas}</span>}
                          </div>
                          <div style={{ fontSize: 14, fontWeight: 500, color: t.text2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {rupiah(tx.total)}{tx.serviceDate && ` · ${fmtDate(tx.serviceDate).replace(/ \d{4}$/, "")}`}
                          </div>
                          {sisa <= 7 && <div style={{ fontSize: 14, fontWeight: 600, color: t.error }}>{sisa > 0 ? `Hilang ${sisa} hari lagi` : "Hilang hari ini"}</div>}
                        </div>
                        <button onClick={() => onRestoreFromTrash(tx.id)}
                          style={{ flex: "none", height: 40, padding: "0 14px", borderRadius: 12, border: "none", background: t.primaryLight, color: t.text, fontWeight: 700, fontSize: 14.5, cursor: "pointer", fontFamily: "inherit" }}>
                          Pulihkan
                        </button>
                        <button onClick={() => setSampahBuka(buka ? null : tx.id)} aria-label={`Pilihan lain ${tx.customer.nama}`} aria-expanded={buka} style={ikonPolos(t.text2)}><Ellipsis size={21} /></button>
                      </div>
                      {buka && (
                        <button onClick={() => setHardDeleteConfirmId(tx.id)}
                          style={{ display: "block", minHeight: 44, padding: 0, marginBottom: 6, border: "none", background: "transparent", color: t.error, fontWeight: 600, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
                          Hapus permanen
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Konfirmasi hapus permanen */}
        {hardDeleteConfirmId && (
          <div style={{ position: "fixed", inset: 0, zIndex: 80, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
            <div onClick={() => setHardDeleteConfirmId(null)} style={{ position: "absolute", inset: 0, background: "rgba(47,42,36,.35)" }} />
            <div style={{ position: "relative", background: t.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxWidth: 460, width: "100%", margin: "0 auto", padding: 24 }}>
              <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-.01em", marginBottom: 6 }}>Hapus permanen?</div>
              <div style={{ fontSize: 15, color: t.text2 }}>Data ini tidak bisa dikembalikan.</div>
              <div className="flex gap-2" style={{ marginTop: 20 }}>
                <button onClick={() => setHardDeleteConfirmId(null)}
                  style={{ flex: 1, height: 52, borderRadius: 14, border: "none", background: t.divider, color: t.text, fontWeight: 700, fontSize: 16, cursor: "pointer" }}>
                  Batal
                </button>
                <button onClick={() => { onHardDeleteFromTrash(hardDeleteConfirmId); setHardDeleteConfirmId(null); }}
                  style={{ flex: 1, height: 52, borderRadius: 14, border: "none", background: t.error, color: "#fff", fontWeight: 700, fontSize: 16, cursor: "pointer" }}>
                  Hapus
                </button>
              </div>
            </div>
          </div>
        )}

        {toast && <Toast msg={toast} />}
      </div>
    );
  }

  /* ===== VIEW: Tagihan (kalimat pembuka/penutup WA + rekening) ===== */
  if (tagihanOpen) {
    return (
      <div style={{ background: t.bg, color: t.text, minHeight: "100%" }}>
        <div style={{ maxWidth: 460, margin: "0 auto", padding: "0 0 60px" }}>
          <KepalaSub judul="Tagihan" onBack={() => setTagihanOpen(false)} />
          <div style={{ padding: "0 20px" }}>
            {/* Satu kertas pesan (pemilik 1 Nov, pilihan P2): semua bagian diketik langsung di tempat; rincian & total diisi otomatis. */}
            <div>
              <div style={{ background: t.surface, borderRadius: 22, padding: "20px 20px 4px" }}>
                <BagianWa label="Pembuka" first>
                  <AutoTa value={settings.waOpening} onChange={(v) => onChange({ waOpening: v })} />
                </BagianWa>
                <div className="flex items-center gap-2.5" style={{ fontSize: 13.5, color: t.text2, fontStyle: "italic", margin: "2px 0" }}>
                  <span style={{ flex: 1, borderTop: `1.5px dashed ${t.border}` }} />rincian pesanan dan total<span style={{ flex: 1, borderTop: `1.5px dashed ${t.border}` }} />
                </div>
                <BagianWa label="Cara Bayar">
                  <AutoTa value={settings.waClosing} onChange={(v) => onChange({ waClosing: v })} />
                </BagianWa>
                <BagianWa label="Rekening">
                  <div className="flex gap-2.5">
                    <div style={{ width: 92 }}>
                      <div style={fLabel}>Bank</div>
                      <input value={settings.namaBank} onChange={(e) => onChange({ namaBank: e.target.value })} placeholder="BCA" style={{ ...inp, height: 48 }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={fLabel}>Nomor Rekening</div>
                      <input value={settings.noRekening} onChange={(e) => onChange({ noRekening: e.target.value })} placeholder="7347028990" inputMode="numeric" style={{ ...inp, height: 48 }} />
                    </div>
                  </div>
                  <div style={{ ...fLabel, marginTop: 12 }}>Atas Nama</div>
                  <input value={settings.namaRekening} onChange={(e) => onChange({ namaRekening: e.target.value })} placeholder="Nama pemilik rekening" style={{ ...inp, height: 48 }} />
                </BagianWa>
                <BagianWa label="Berita Transfer">
                  {(() => {
                    const b = uraiBerita(settings.waTransfer);
                    const ubah = (p: Partial<typeof b>) => onChange({ waTransfer: rakitBerita({ ...b, ...p }) });
                    return (
                      <>
                        <AutoTa value={b.judul} onChange={(v) => ubah({ judul: v.split("\n").join(" ") })} />
                        <div className="flex flex-wrap gap-2" style={{ margin: "8px 0 10px" }}>
                          {BERITA_KUNCI.map((k) => {
                            const on = b.kunci.includes(k.kunci);
                            return (
                              <button key={k.kunci} onClick={() => ubah({ kunci: BERITA_KUNCI.filter((x) => (x.kunci === k.kunci ? !on : b.kunci.includes(x.kunci))).map((x) => x.kunci) })}
                                aria-pressed={on} className="flex items-center gap-1.5"
                                style={{ height: 48, padding: "0 13px", borderRadius: 999, fontFamily: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer",
                                  background: on ? t.primaryLight : "transparent", border: `1.5px solid ${on ? t.primaryLine : t.border}`, color: on ? t.text : t.text2 }}>
                                {on && <Check size={16} strokeWidth={3} />}{k.label}
                              </button>
                            );
                          })}
                        </div>
                        <AutoTa value={b.bukti} onChange={(v) => ubah({ bukti: v })} />
                      </>
                    );
                  })()}
                </BagianWa>
                <BagianWa label="Penutup">
                  <AutoTa value={settings.waAkhir} onChange={(v) => onChange({ waAkhir: v })} placeholder="Gan En" />
                </BagianWa>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ===== VIEW: Panduan (panduan-kantin.html apa adanya, di dalam bingkai) ===== */
  if (panduanOpen) {
    return (
      <div style={{ background: t.bg, height: `calc(100dvh - ${NAV_HEIGHT}px)`, display: "flex", flexDirection: "column" }}>
          <KepalaSub judul="Panduan" onBack={() => setPanduanOpen(false)} />
        <iframe title="Panduan Kantin" src="/panduan-kantin.html" style={{ flex: 1, minHeight: 0, width: "100%", border: "none", background: t.bg }} />
      </div>
    );
  }

  /* ===== VIEW: Kantin (halaman utama — profil, Laporan, kartu pengaturan) ===== */
  const bulanIni = (() => { const n = new Date(Date.now() + 7 * 3_600_000); return `${BULAN_PANJANG[n.getUTCMonth()]} ${n.getUTCFullYear()}`; })();
  const hariIni = new Date(Date.now() + 7 * 3_600_000).getUTCDate();
  const bulanLaluPendek = BLN[(new Date(Date.now() + 7 * 3_600_000).getUTCMonth() + 11) % 12];
  const persen = ringkas && ringkas.prev > 0 ? Math.round(((ringkas.masuk - ringkas.prev) / ringkas.prev) * 100) : null;
  const totalSumber = ringkas ? ringkas.po + ringkas.pj : 0;
  return (
    <div style={{ background: t.bg, color: t.text, minHeight: "100%" }}>
      <div style={{ maxWidth: 460, margin: "0 auto", padding: "0 0 60px" }}>

        <div className="flex items-center justify-between gap-3" style={{ padding: "10px 20px 14px", minHeight: 44 + 22 }}>
          {/* Nama kantin = judul halaman (tidak ada lagi tulisan "Kantin" + blok profil yang mengulang nama) */}
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-.02em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{settings.namaKantin || "Kantin"}</div>
            <div style={{ fontSize: 14, color: t.text2, marginTop: 2 }}>{settings.whatsapp || "Nomor WhatsApp"}</div>
          </div>
          <button onClick={() => setProfilOpen(true)} aria-label="Ubah nama dan nomor WhatsApp"
            style={{ width: 44, height: 44, border: "none", background: "transparent", cursor: "pointer", display: "grid", placeItems: "center", flex: "none", color: "#A59B80" }}>
            <Pencil size={19} />
          </button>
        </div>

        <div style={{ padding: "0 20px" }}>
          {/* Laporan: DUA BLOK berdampingan (pemilik 4 Nov: susunan "nomor 2" tanpa gaya karcis): kiri kuning pucat = Masuk + grafik mini 7 hari
              (hari ini gelap), kanan krem = Pre-order dan Penjualan berikon. Seluruhnya satu tombol: ketuk = layar Laporan. */}
          <button onClick={onOpenLaporan} aria-label="Buka Laporan" className="flex"
            style={{ gap: 10, width: "100%", padding: 0, border: "none", background: "transparent", cursor: "pointer", fontFamily: "inherit", textAlign: "left", color: t.text, alignItems: "stretch" }}>
            <div style={{ flex: "0 0 56%", minWidth: 0, background: t.primaryLight, borderRadius: 18, padding: "14px 16px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: ".08em", color: t.text2 }}>LUNAS · {BLN[new Date(Date.now() + 7 * 3_600_000).getUTCMonth()].toUpperCase()}</div>
              <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-.03em", margin: "4px 0 0", lineHeight: 1.1, whiteSpace: "nowrap" }}>{ringkas ? rpRingkas(ringkas.masuk) : "…"}</div>
            </div>
            <div style={{ flex: 1, minWidth: 0, background: t.surface, boxShadow: "0 1px 3px rgba(60,48,20,.08)", borderRadius: 18, padding: "14px 12px 14px 14px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 12, position: "relative" }}>
              <SumberRingkas Ic={Utensils} warna={t.primaryLight} ikon={t.amberText} label="Pre-order" nilai={ringkas ? rpRingkas(ringkas.po) : "…"} />
              <SumberRingkas Ic={ShoppingCart} warna={t.successBg} ikon={t.successText} label="Penjualan" nilai={ringkas ? rpRingkas(ringkas.pj) : "…"} />
              <span style={{ position: "absolute", right: 8, top: 10, color: t.text2, display: "grid", placeItems: "center" }}><ChevronRight size={16} /></span>
            </div>
          </button>

          {/* Perhatian: pengingat Excel + Kesehatan dalam SATU kartu, baris sejajar */}
          <style>{`.baris-perhatian > * + * { border-top: 1px solid ${t.divider}; } .daftar-kantin > * + * { border-top: 1px solid ${t.divider}; }`}</style>
          <div className="baris-perhatian" style={{ boxShadow: "0 1px 3px rgba(60,48,20,.08)", background: t.surface, borderRadius: 18, padding: "0 12px", marginTop: 12 }}>
            <CadanganBulanLalu />
            <KesehatanBaris transactions={transactions} menus={menus} />
          </div>

          {/* Daftar menu: satu kartu, baris setinggi sama, ikon sejajar */}
          <div className="daftar-kantin" style={{ boxShadow: "0 1px 3px rgba(60,48,20,.08)", background: t.surface, borderRadius: 18, overflow: "hidden", marginTop: 12 }}>
            <BarisMenu Ic={Pencil} label="Edit Pesanan" onClick={() => { setEditPesananOpen(true); setSearchQ(""); setEditingTx(null); }} />
            <BarisMenu Ic={Trash2} label="Tong Sampah" badge={trashTransactions.length} onClick={() => { setTrashOpen(true); onLoadTrash(); }} />
            <BarisMenu Ic={History} label="Catatan" onClick={() => setCatatanOpen(true)} />
            <BarisMenu Ic={Clock} label="Waktu Ambil" onClick={() => { setWaktuAmbilOpen(true); setEditingPresetIdx(null); setNewPreset(""); }} />
            <BarisMenu Ic={MessageCircle} label="Tagihan" onClick={() => setTagihanOpen(true)} />
            <BarisMenu Ic={Printer} label="Printer" onClick={() => setPrinterOpen(true)} />
            <BarisMenu Ic={BookOpen} label="Panduan" onClick={() => setPanduanOpen(true)} />
            <BarisMenu Ic={UserRound} label={WAJIB_LOGIN ? `Akun · ${namaUntukHeader() || "—"}` : `Pengguna · ${namaUntukHeader() || "belum dipilih"}`} onClick={() => (WAJIB_LOGIN ? setAkunOpen(true) : setGantiNama(true))} />
          </div>
        </div>
      </div>
      {akunOpen && <AkunSheet onClose={() => setAkunOpen(false)} />}
      {gantiNama && <PilihNama bisaTutup onDone={() => { setGantiNama(false); segarNama((n) => n + 1); }} />}

      {/* Sheet Profil: nama kantin + nomor WhatsApp (tersimpan otomatis) */}
      {profilOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 80, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
          <div onClick={() => setProfilOpen(false)} style={{ position: "absolute", inset: 0, background: "rgba(47,42,36,.35)" }} />
          <div style={{ position: "relative", background: t.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxWidth: 460, width: "100%", margin: "0 auto", padding: 20, boxShadow: "0 -10px 40px rgba(47,42,36,.18)" }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-.01em" }}>Profil Kantin</div>
              <TombolTutup onClick={() => setProfilOpen(false)} />
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: t.text2, marginBottom: 6 }}>Nama Kantin</div>
            <input value={settings.namaKantin} onChange={(e) => onChange({ namaKantin: e.target.value })} style={{ ...inp, marginBottom: 14 }} />
            <div style={{ fontSize: 13, fontWeight: 700, color: t.text2, marginBottom: 6 }}>Nomor WhatsApp</div>
            <input value={settings.whatsapp} onChange={(e) => onChange({ whatsapp: e.target.value.replace(/\D/g, "") })} placeholder="08…" inputMode="numeric" style={{ ...inp, marginBottom: 18 }} />
            <button onClick={() => setProfilOpen(false)}
              style={{ width: "100%", height: 52, borderRadius: 14, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 800, fontSize: 15.5, cursor: "pointer" }}>
              Selesai
            </button>
          </div>
        </div>
      )}

      {/* Sheet Printer */}
      {printerOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 80, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
          <div onClick={() => setPrinterOpen(false)} style={{ position: "absolute", inset: 0, background: "rgba(47,42,36,.35)" }} />
          <div style={{ position: "relative", background: t.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxWidth: 460, width: "100%", margin: "0 auto", padding: 20, boxShadow: "0 -10px 40px rgba(47,42,36,.18)" }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-.01em" }}>Printer</div>
              <TombolTutup onClick={() => setPrinterOpen(false)} />
            </div>
            <div style={{ fontSize: 15, color: t.text2, marginBottom: 14, lineHeight: 1.45 }}>
              Cek printer sebelum dipakai. Contoh pesanan dicetak lewat menu Cetak HP, jadi tidak ada data asli yang ikut.
            </div>
            <button onClick={() => { setPrinterOpen(false); setTesCetak(true); }}
              style={{ width: "100%", height: 52, borderRadius: 14, border: "none", background: t.primary, color: t.onPrimary, fontWeight: 800, fontSize: 15.5, cursor: "pointer", fontFamily: "inherit" }}>
              Tes Cetak
            </button>
          </div>
        </div>
      )}

      {tesCetak && <LembarCetakPO tanggal="TES CETAK" kunci="tes" grup={CONTOH_CETAK} onClose={() => setTesCetak(false)} />}

      {toast && <Toast msg={toast} />}
    </div>
  );
}

/* Menu Kantin: ubin yang MENGISI kolom (tepi kiri-kanan sejajar kartu Laporan di atasnya), isi kuning pucat + sudut 20 sama dengan kartu besar; ikon di atas, nama di bawah, lencana angka opsional. */
/** Satu sumber di blok kanan: ikon dalam kotak lembut, label kecil di atas jumlah. */
function SumberRingkas({ Ic, label, nilai, warna, ikon }: { Ic: React.ComponentType<{ size?: number }>; label: string; nilai: string; warna: string; ikon: string }) {
  return (
    <div className="flex items-center gap-2" style={{ minWidth: 0 }}>
      <span style={{ width: 34, height: 34, borderRadius: 11, background: warna, display: "grid", placeItems: "center", flex: "none", color: ikon }}><Ic size={18} /></span>
      <span style={{ minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 11.5, color: t.text2, fontWeight: 600 }}>{label}</span>
        <span style={{ display: "block", fontSize: 15.5, fontWeight: 700, letterSpacing: "-.02em", whiteSpace: "nowrap" }}>{nilai}</span>
      </span>
    </div>
  );
}

/** Satu baris daftar menu Kantin: ikon (24px) · nama · lencana merah bila ada isi · panah. Tinggi sama untuk semua baris. */
function BarisMenu({ Ic, label, onClick, badge }: { Ic: React.ComponentType<{ size?: number }>; label: string; onClick: () => void; badge?: number }) {
  return (
    <button onClick={onClick} aria-label={label + (badge ? `, ${badge} isi` : "")} className="flex items-center gap-3"
      style={{ width: "100%", minHeight: 56, padding: "0 14px", border: "none", background: "transparent", cursor: "pointer", fontFamily: "inherit", textAlign: "left", color: t.text }}>
      <span style={{ width: 24, display: "grid", placeItems: "center", flex: "none" }}><Ic size={20} /></span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 600 }}>{label}</span>
      {!!badge && <span style={{ minWidth: 22, height: 22, padding: "0 6px", boxSizing: "border-box", borderRadius: 999, background: t.error, color: "#fff", fontSize: 12.5, fontWeight: 800, display: "grid", placeItems: "center" }}>{badge}</span>}
      <ChevronRight size={17} color={t.text2} />
    </button>
  );
}

/** Rupiah ringkas untuk kartu Laporan: Rp29,8 jt / Rp950 rb. */
const rpRingkas = (n: number) => n >= 1_000_000 ? `Rp${(n / 1_000_000).toFixed(1).replace(".", ",")} jt` : n >= 1000 ? `Rp${Math.round(n / 1000)} rb` : `Rp${n}`;

/* ---- styles ---- */
const ic: React.CSSProperties = {
  width: 42, height: 42, borderRadius: 11, background: t.primaryLight, color: t.amberText,
  display: "grid", placeItems: "center", flex: "none",
};
const inp: React.CSSProperties = {
  width: "100%", height: 46, fontSize: 16, color: t.text, background: t.surface,
  border: `1.5px solid ${t.border}`, borderRadius: 10, padding: "0 12px", outline: "none", fontFamily: "inherit",
};
const tarea: React.CSSProperties = {
  width: "100%", fontSize: 14.5, lineHeight: 1.65, color: t.text, background: t.surface,
  border: `1.5px solid ${t.border}`, borderRadius: 10, padding: "10px 12px", outline: "none", fontFamily: "inherit", resize: "vertical",
};
const eInp = (err: boolean): React.CSSProperties => ({
  width: "100%", height: 52, fontSize: 16, color: t.text, background: t.surface,
  border: `1.5px solid ${err ? t.error : t.border}`, borderRadius: 12, padding: "0 14px", outline: "none", fontFamily: "inherit",
  display: "flex", alignItems: "center",
});
const rowBtn: React.CSSProperties = {
  width: "100%", padding: "14px 16px", background: "transparent", border: "none", cursor: "pointer", color: t.text,
};
const ikonPolos = (color: string): React.CSSProperties => ({
  width: 44, height: 44, border: "none", background: "transparent", color, cursor: "pointer", display: "grid", placeItems: "center", flex: "none", padding: 0,
});
const iconBtn = (bg: string, color: string): React.CSSProperties => ({
  width: 42, height: 42, borderRadius: 10, border: "none", background: bg, color,
  cursor: "pointer", display: "grid", placeItems: "center", flex: "none",
});

/* ---- sub-components ---- */
const fLabel: React.CSSProperties = { fontSize: 13, fontWeight: 800, color: t.text2, margin: "0 0 6px" };

/** Satu bagian di kertas pesan Tagihan: judul kecil + isi, dipisah garis tipis. */
function BagianWa({ label, first, children }: { label: string; first?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ padding: first ? "0 0 16px" : "16px 0", borderTop: first ? "none" : `1px solid ${t.divider}` }}>
      <div style={{ fontSize: 14.5, fontWeight: 600, color: t.text2, marginBottom: 6 }}>{label}</div>
      {children}
    </div>
  );
}

/** Kolom ketik tanpa bingkai yang tingginya mengikuti isi (diketik langsung di kertas). */
function AutoTa({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [fokus, setFokus] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea ref={ref} rows={1} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
      onFocus={() => setFokus(true)} onBlur={() => setFokus(false)}
      style={{
        display: "block", width: "100%", border: "none", outline: "none", resize: "none", overflow: "hidden", fontFamily: "inherit",
        fontSize: 16.5, lineHeight: 1.6, color: t.text, padding: 0, borderRadius: 8,
        background: fokus ? t.surfaceSoft : "transparent", boxShadow: fokus ? `0 0 0 6px ${t.surfaceSoft}` : "none",
      }} />
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  const kids = Array.isArray(children) ? children : [children];
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: t.text2, margin: "0 4px 8px" }}>{label}</div>
      <div style={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: 16, overflow: "hidden", boxShadow: "0 1px 2px rgba(47,42,36,.04)" }}>
        {kids.map((c, i) => (
          <div key={i} style={i > 0 ? { borderTop: `1px solid ${t.divider}` } : undefined}>{c}</div>
        ))}
      </div>
    </div>
  );
}

function FieldRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3" style={{ padding: "12px 16px" }}>
      <span style={ic}>{icon}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: t.text2, marginBottom: 6 }}>{label}</div>
        {children}
      </div>
    </div>
  );
}

function EField({ label, children, req, err }: { label: string; children: React.ReactNode; req?: boolean; err?: boolean }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
        {label}{req && <span style={{ color: t.error }}> *</span>}
      </div>
      {children}
      {err && <div style={{ fontSize: 12.5, color: t.error, marginTop: 6 }}>Wajib diisi.</div>}
    </div>
  );
}

function Toast({ msg }: { msg: string }) {
  return (
    <div style={{ position: "fixed", left: 20, right: 20, bottom: 24, display: "flex", justifyContent: "center", zIndex: 90 }}>
      <div className="flex items-center gap-2" style={{ maxWidth: 380, width: "100%", ...BAR_BAWAH, padding: "14px 20px", fontSize: 14.5, fontWeight: 500 }}>
        <Check size={18} color={t.success} /> {msg}
      </div>
    </div>
  );
}
