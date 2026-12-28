import { tglBulan, rupiah } from "./format";
import type { Catatan } from "./catatan";

/* Menerjemahkan satu baris tabel `catatan` ke bahasa sehari-hari. */
const p2 = (n: number) => String(n).padStart(2, "0");

const LABEL: Record<string, string> = {
  paid: "Lunas", paid_at: "Jam lunas", billed_at: "Ditagih", cancelled_at: "Dibatalkan", deleted_at: "Tong Sampah",
  service_date: "Tanggal layanan", customer: "Pembeli", items: "Isi pesanan", total: "Total", source: "Sumber",
  tanggal: "Tanggal", baris: "Jumlah baris", aktif_preorder: "Aktif Pre-order", stok: "Stok", name: "Nama", price: "Harga",
  variants: "Ukuran", category: "Kategori", channels: "Tampil di", kategori_ortu: "Kelompok ortu",
};
const tampil = (v: unknown): string => {
  if (Array.isArray(v) && v.every((x) => typeof x === "string")) return v.length === 0 ? "kosong" : v.join(", ");
  if (v === null || v === undefined) return "kosong";
  if (typeof v === "boolean") return v ? "ya" : "tidak";
  if (typeof v === "number") return v >= 1000 ? rupiah(v) : String(v);
  if (typeof v === "string") return v.length > 40 ? v.slice(0, 40) + "…" : v;
  return JSON.stringify(v).slice(0, 60);
};

/** [jenis singkat, keterangan tambahan] */
export function ringkas(c: Catatan): [string, string] {
  const s = c.sesudah ?? {};
  const b = c.sebelum ?? {};
  if (c.tabel === "login") return [c.aksi === "keluar" ? "Keluar" : "Masuk", ""];
  if (c.tabel === "menu_harian") return c.aksi === "hapus" ? ["Timpa", ""] : ["Simpan", ""];
  if (c.tabel === "menu_stok") return ["Stok", c.aksi === "ubah" ? `${tampil(b.stok)} → ${tampil(s.stok)}` : c.aksi === "tambah" ? `diisi ${tampil(s.stok)}` : "dihapus"];
  if (c.tabel === "app_state") return ["Atur", Object.keys(s).map((k) => LABEL[k] ?? k).join(", ")];
  if (c.tabel === "kelas") return ["Kelas", c.aksi];
  if (c.tabel === "menu_tetap") return ["Tetap", c.aksi === "hapus" ? "dilepas" : "ditandai"];
  if (c.tabel === "menu") {
    if (c.aksi === "tambah") return ["Menu+", ""];
    if (c.aksi === "hapus") return ["HAPUS", "menu"];
    if ("price" in s) return ["Harga", `${tampil(b.price)} → ${tampil(s.price)}`];
    if ("variants" in s) return ["Ukuran", "harga/ukuran diubah"];
    if ("name" in s) return ["Nama", `${tampil(b.name)} → ${tampil(s.name)}`];
    return ["Menu", Object.keys(s).map((k) => LABEL[k] ?? k).join(", ")];
  }
  // transaksi
  if (c.aksi === "tambah") return [s.source === "preorder" ? "Pesan" : "Jual", ""];
  if (c.aksi === "hapus") return ["HAPUS", "permanen"];
  if ("paid" in s) return s.paid ? ["Lunas", ""] : ["Batal Lunas", ""];
  if ("cancelled_at" in s) return s.cancelled_at ? ["Batal", ""] : ["Pulih", ""];
  if ("deleted_at" in s) return s.deleted_at ? ["Sampah", ""] : ["Pulih", ""];
  if ("billed_at" in s) return ["Tagih", ""];
  if ("service_date" in s) return ["Tanggal", `${tampil(b.service_date)} → ${tampil(s.service_date)}`];
  if ("customer" in s) return ["Pembeli", "data diubah"];
  if ("items" in s) return ["Isi", "pesanan diubah"];
  return ["Ubah", Object.keys(s).map((k) => LABEL[k] ?? k).join(", ")];
}

export const jamMenit = (iso: string) => { const d = new Date(new Date(iso).getTime() + 7 * 3_600_000); return `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`; };
export const jamDetik = (iso: string) => { const d = new Date(new Date(iso).getTime() + 7 * 3_600_000); return `${tglBulan(iso)} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}`; };
export const JENIS_PANJANG: Record<string, string> = {
  Pesan: "Pesanan masuk", Jual: "Penjualan dicatat", HAPUS: "Dihapus permanen", "Batal Lunas": "Lunas dibatalkan", Batal: "Dibatalkan",
  Sampah: "Ke Tong Sampah", Pulih: "Dipulihkan", Tagih: "Ditagih", Tanggal: "Tanggal diubah", Pembeli: "Data pembeli diubah",
  Isi: "Isi pesanan diubah", Harga: "Harga diubah", Ukuran: "Ukuran diubah", Nama: "Nama diubah", "Menu+": "Menu baru",
  Masuk: "Masuk aplikasi", Keluar: "Keluar aplikasi",
  Simpan: "Menu disimpan", Timpa: "Menu ditimpa", Stok: "Stok", Atur: "Pengaturan diubah", Kelas: "Kelas", Tetap: "Menu Tetap", Menu: "Menu diubah", Ubah: "Diubah", Lunas: "Lunas",
};

const PENTING = ["customer", "items", "total", "service_date", "name", "price", "category", "tanggal", "baris", "aktif_preorder"];
const orang = (v: unknown) => { const c = v as { nama?: string; kelas?: string } | null; return [c?.nama, c?.kelas].filter(Boolean).join(" "); };
const isiPesanan = (v: unknown) => (Array.isArray(v) ? (v as { name: string; variant?: string | null; qty: number }[]).map((i) => `${i.name}${i.variant ? ` ${i.variant}` : ""} ×${i.qty}`).join(", ") : "");
const baca1 = (k: string, v: unknown): string => {
  if (v && k === "customer") return orang(v) || "tanpa nama";
  if (v && k === "items") return isiPesanan(v) || "kosong";
  if (typeof v === "string" && /_at$/.test(k)) return `${jamDetik(v)}`;
  return tampil(v);
};
/** Isi lengkap satu catatan: [apa, dulu, sekarang]. Dulu kosong = tidak ada nilai lama yang perlu ditunjukkan. */
export function isiCatatan(c: Catatan): [string, string, string][] {
  if (c.aksi === "ubah" && c.sesudah) return Object.keys(c.sesudah).filter((k) => k !== "paid").map((k) => [LABEL[k] ?? k, baca1(k, c.sebelum?.[k]), baca1(k, c.sesudah?.[k])]);
  const isi = c.aksi === "hapus" ? c.sebelum : c.tabel === "menu_harian" ? c.sesudah : null;
  return isi ? Object.entries(isi).filter(([k]) => PENTING.includes(k)).map(([k, v]) => [LABEL[k] ?? k, "", baca1(k, v)]) : [];
}
