import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { setNamaSesi } from "./siapa";

/* LOGIN KASIR (pemilik 4 Nov): halaman kosong dengan kolom NAMA dan KATA SANDI (tanpa email di layar). Di balik layar tiap nama = satu akun
   Supabase Auth dengan email palsu `<nama>@kantin.gan-en.app` (tidak pernah dikirimi email; akun dibuat pemilik di dashboard dengan Auto Confirm).
   Sesi disimpan di browser dan diperbarui otomatis: muat ulang / tutup-buka TIDAK meminta kata sandi lagi.
   DIRILIS BERTAHAP: login hanya diwajibkan bila variabel Vercel VITE_WAJIB_LOGIN=1 (bawaan: mati → perilaku lama tidak berubah). */

export const WAJIB_LOGIN = import.meta.env.VITE_WAJIB_LOGIN === "1";
const DOMAIN = "kantin.gan-en.app";

export const emailDariNama = (nama: string) => `${nama.trim().toLowerCase().replace(/[^a-z0-9]+/g, "")}@${DOMAIN}`;

const namaDari = (s: Session | null): string | null => {
  if (!s) return null;
  const meta = (s.user.user_metadata as { nama?: string } | undefined)?.nama;
  if (meta) return meta;
  const lokal = (s.user.email ?? "").split("@")[0];
  return lokal ? lokal.charAt(0).toUpperCase() + lokal.slice(1) : null;
};

/** Jenis perangkat + peramban, mis. "Laptop Windows · Chrome" — ikut tercatat di Catatan saat masuk/keluar. */
const ringkasPerangkat = (): string => {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  const alat = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "HP Android" : /Windows/.test(ua) ? "Laptop Windows" : /Mac/.test(ua) ? "Mac" : "Perangkat";
  const peramban = /Edg\//.test(ua) ? "Edge" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Firefox/.test(ua) ? "Firefox" : /Safari/.test(ua) ? "Safari" : "";
  return peramban ? `${alat} · ${peramban}` : alat;
};

/** Catat masuk/keluar di Catatan (migration_19). Gagal/belum ada fungsinya = diam saja, tidak boleh mengganggu login. */
const catatMasuk = async (aksi: "masuk" | "keluar") => {
  try { await supabase.rpc("catat_masuk", { p_aksi: aksi, p_info: ringkasPerangkat() }); } catch { /* abaikan */ }
};

/* KELUAR BERSAMA SEKALI (pemilik 28 Des: "per hari Kamis semua logout", bukan login berkala): mulai Kamis 31 Des 2026 15.00 WIB tiap HP kasir diminta masuk lagi SATU kali.
   Ditunda bila server tidak terjangkau (kalau tidak, Mama tidak bisa masuk lagi) atau ada perubahan belum terkirim (diperiksa pemanggil, App.tsx).
   Mengulang di lain waktu = ganti tanggal DAN nama kunci. Hanya sesi di HP itu yang dicabut (scope local), supaya HP yang sudah masuk lagi tidak ikut keluar. */
const KELUAR_SEMUA = Date.parse("2026-12-31T15:00:00+07:00"), KUNCI_KELUAR = "ganen_keluar_2026_12_31";
const tandaiKeluar = (v: "baru" | "sudah") => { try { localStorage.setItem(KUNCI_KELUAR, v); return true; } catch { return false; } };
const bacaKeluar = () => { try { return localStorage.getItem(KUNCI_KELUAR); } catch { return "sudah"; } };
export const baruDikeluarkan = () => bacaKeluar() === "baru";
let sedangKeluar = false;
export async function keluarBersama() {
  if (sedangKeluar || Date.now() < KELUAR_SEMUA || bacaKeluar() || !navigator.onLine) return;
  sedangKeluar = true;
  try {
    const { data, error } = await supabase.auth.getUser(); // memastikan server terjangkau
    if (error || !data.user || !tandaiKeluar("baru")) return;
    await supabase.auth.signOut({ scope: "local" });
    setNamaSesi("");
  } catch { /* coba lagi saat aplikasi dibuka berikutnya */ } finally { sedangKeluar = false; }
}

export async function masuk(nama: string, sandi: string): Promise<{ ok: true } | { ok: false; pesan: string }> {
  if (nama.trim().length < 2 || sandi.length < 1) return { ok: false, pesan: "Isi nama dan PIN." };
  try {
    const { error } = await supabase.auth.signInWithPassword({ email: emailDariNama(nama), password: sandi });
    if (error) {
      if (/invalid login|credentials/i.test(error.message)) return { ok: false, pesan: "Nama atau PIN salah." };
      return { ok: false, pesan: "Gagal masuk. Periksa internet lalu coba lagi." };
    }
    if (Date.now() >= KELUAR_SEMUA) tandaiKeluar("sudah");
    await catatMasuk("masuk");
    return { ok: true };
  } catch {
    return { ok: false, pesan: "Gagal masuk. Periksa internet lalu coba lagi." };
  }
}

export async function keluar() {
  await catatMasuk("keluar"); // sebelum sesi dicabut (butuh login untuk mencatat)
  try { await supabase.auth.signOut(); } catch { /* tetap lanjut: sesi lokal dibersihkan di bawah */ }
  setNamaSesi("");
  try { localStorage.removeItem("ganen_snap_v1"); } catch { /* abaikan */ } // salinan offline tidak tertinggal setelah keluar
}

/** Sesi yang tersimpan di HP. Dipakai saat tidak ada sinyal: token kedaluwarsa tidak boleh melempar Mama ke layar masuk
 * (Supabase menghapus sendiri simpanan ini bila keluar atau sesinya memang tidak sah). */
export const sesiTersimpan = (): Session | null => {
  try {
    const k = Object.keys(localStorage).find((x) => /^sb-.*-auth-token$/.test(x));
    return k ? (JSON.parse(localStorage.getItem(k) || "null") as Session | null) : null;
  } catch { return null; }
};

/** Status sesi: `siap` = pembacaan awal selesai; `nama` = nama pengguna bila sudah masuk. */
export function useSesi() {
  const [s, setS] = useState<{ siap: boolean; nama: string | null }>({ siap: false, nama: null });
  useEffect(() => {
    let hidup = true;
    const pakai = (sesi: Session | null) => {
      const n = namaDari(sesi ?? sesiTersimpan());
      setNamaSesi(n ?? "");
      if (hidup) setS({ siap: true, nama: n });
    };
    if (!navigator.onLine && sesiTersimpan()) pakai(null);
    supabase.auth.getSession().then(({ data }) => pakai(data.session)).catch(() => pakai(null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sesi) => pakai(sesi));
    return () => { hidup = false; sub.subscription.unsubscribe(); };
  }, []);
  return s;
}
