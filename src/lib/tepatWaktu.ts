import { wibClock } from "./format";
import type { Kemas } from "./canteenApi";
import type { PickupSchedule } from "../types";

/* Tepat waktu mengemas: SATU aturan untuk tab Pre-order (jam merah) dan Rincian di tab Kantin. */

/** Jam ambil (HH:MM) untuk satu waktu ambil dan tingkat. Guru/Karyawan hanya dicek kalau jamnya diisi sendiri. */
export function jamAmbil(jadwal: PickupSchedule[], ambil: string, tingkat: string): string | null {
  const s = jadwal.find((x) => x.name === ambil);
  if (!s) return null;
  return (tingkat === "Guru/Karyawan" ? s.byTingkat?.[tingkat] : s.byTingkat?.[tingkat] || s.defaultTime) || null;
}

/** Dikemas lewat jam ambil pada tanggal layanannya. Dikemas sehari sebelumnya = tidak telat. */
export function telatDikemas(packedAt: string, tanggal: string, jam: string): boolean {
  const hari = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(packedAt));
  return hari === tanggal ? wibClock(packedAt) > jam : hari > tanggal;
}

/** [tepat waktu, semua]. Hanya pesanan yang sudah dicentang dan punya jam ambil. */
export function hitungTepat(xs: Kemas[], jadwal: PickupSchedule[], ambilBawaan: string): [number, number] {
  const telat = xs.flatMap((x) => { const jam = jamAmbil(jadwal, x.ambil || ambilBawaan, x.tingkat); return jam ? [telatDikemas(x.packedAt, x.tanggal, jam)] : []; });
  return [telat.filter((x) => !x).length, telat.length];
}
