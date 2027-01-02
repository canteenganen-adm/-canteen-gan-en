/* Foto profil (pemilik 2 Jan: "papa mama punya fp sendiri, pas login belum tahu siapa pakai opsi D"): Mama dan Papa = panda masing-masing (garis cokelat di kuning krem);
   nama lain atau belum diketahui = siluet panda polos abu. Di halaman masuk ikut nama yang sedang diketik. */
export default function FotoProfil({ nama, ukuran = 76 }: { nama?: string | null; ukuran?: number }) {
  const n = (nama ?? "").trim().toLowerCase();
  const src = n === "mama" || n === "papa" ? `/brand/fp-${n}.webp` : "/brand/fp-anonim.svg";
  return <img src={src} alt="" width={ukuran} height={ukuran} loading="eager" decoding="async" style={{ display: "block", width: ukuran, height: ukuran, borderRadius: 999, flex: "none" }} />;
}
