import { supabase } from "./supabase";
import { WAJIB_LOGIN, sesiTersimpan } from "./auth";
import type { Transaction } from "../types";

/* ANTREAN PERUBAHAN (pemilik 22 Des, "gaya Instagram"): centang dikemas, Lunas, ditagih, batal yang dibuat saat sinyal putus
   disimpan di HP lalu dikirim sendiri begitu tersambung, berurutan; yang terakhir terkirim menang. Hanya perubahan sederhana ini. */
export type PatchAntre = Pick<Partial<Transaction>, "paid" | "paidAt" | "packed" | "packedAt" | "billedAt" | "cancelledAt">;
type Tunda = { kunci: string; ids: string[]; patch: PatchAntre };

const KUNCI = "ganen_antrean_v1";
let ingatan: Tunda[] | null = null;
const baca = (): Tunda[] => {
  if (ingatan) return ingatan;
  try { ingatan = JSON.parse(localStorage.getItem(KUNCI) || "[]") as Tunda[]; } catch { ingatan = []; }
  return ingatan;
};
const pendengar = new Set<() => void>();
const tulis = (a: Tunda[]) => {
  ingatan = a;
  try { localStorage.setItem(KUNCI, JSON.stringify(a)); } catch { /* penyimpanan penuh: antrean tetap di ingatan */ }
  pendengar.forEach((f) => f());
};
export const jumlahAntrean = () => baca().length;
export const pantauAntrean = (f: () => void) => { pendengar.add(f); return () => { pendengar.delete(f); }; };

/** Data dari server ditimpa dulu dengan perubahan yang belum terkirim, supaya centang tidak "balik lagi" di layar. */
export function terapkanAntrean(txs: Transaction[]): Transaction[] {
  const a = baca();
  if (!a.length) return txs;
  const per = new Map<string, PatchAntre>();
  for (const x of a) for (const id of x.ids) per.set(id, { ...per.get(id), ...x.patch });
  return txs.map((tx) => (per.has(tx.id) ? { ...tx, ...per.get(tx.id) } : tx));
}

const KOLOM: Record<keyof PatchAntre, string> = { paid: "paid", paidAt: "paid_at", packed: "packed", packedAt: "packed_at", billedAt: "billed_at", cancelledAt: "cancelled_at" };

/** "nanti" = koneksi/sesi bermasalah, coba lagi; "tolak" = server menerima permintaan tetapi tidak menyimpannya. */
async function kirim(ids: string[], patch: PatchAntre): Promise<"ok" | "nanti" | "tolak"> {
  if (!navigator.onLine) return "nanti";
  if (WAJIB_LOGIN && sesiTersimpan()) {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return "nanti";
  }
  const row: Record<string, unknown> = {};
  for (const k of Object.keys(patch) as (keyof PatchAntre)[]) if (patch[k] !== undefined) row[KOLOM[k]] = patch[k];
  for (let i = 0; i < ids.length; i += 100) {
    const potong = ids.slice(i, i + 100);
    let r = await supabase.from("transaksi").update(row).in("id", potong).select("id");
    if (r.error && "paid_at" in row && /paid_at/.test(r.error.message)) {
      delete row.paid_at;
      r = await supabase.from("transaksi").update(row).in("id", potong).select("id");
    }
    if (r.error) {
      const sementara = !r.status || r.status >= 500 || r.status === 401 || r.status === 408 || r.status === 429 || /fetch|load failed|network|timeout|abort/i.test(r.error.message);
      return sementara ? "nanti" : "tolak";
    }
    if (!r.data?.length) return "tolak";
  }
  return "ok";
}

let jalan: Promise<number> | null = null;
/** Kirim antrean berurutan. Hasil = jumlah yang DITOLAK server (dibuang dari antrean; pemakai diberi tahu). */
export function kirimAntrean(): Promise<number> {
  if (jalan) return jalan;
  jalan = (async () => {
    let ditolak = 0;
    for (;;) {
      const kepala = baca()[0];
      if (!kepala) break;
      let hasil: "ok" | "nanti" | "tolak";
      try { hasil = await kirim(kepala.ids, kepala.patch); } catch { hasil = "nanti"; }
      if (hasil === "nanti") break;
      if (hasil === "tolak") ditolak++;
      tulis(baca().filter((x) => x.kunci !== kepala.kunci));
    }
    return ditolak;
  })().finally(() => { jalan = null; });
  return jalan;
}

/** Simpan perubahan: langsung kirim bila bisa, kalau tidak masuk antrean. Selalu lewat antrean supaya urutannya terjaga. */
export function ubahTransaksi(ids: string[], patch: PatchAntre): Promise<number> {
  if (!ids.length) return Promise.resolve(0);
  tulis([...baca(), { kunci: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, ids, patch }]);
  /* Bila pengiriman sedang jalan, ia membaca antrean terbaru di tiap putaran sehingga entri ini ikut terkirim. */
  return kirimAntrean();
}
