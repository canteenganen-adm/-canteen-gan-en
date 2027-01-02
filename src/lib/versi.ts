import { jumlahAntrean } from "./antrean";

/* VERSI TERBARU OTOMATIS, HP kasir (pemilik 2 Jan: "ga ke update mulu"): aplikasi yang dibiarkan terbuka tetap memakai versi lama. Saat dilihat lagi sesudah ditinggal 10 menit atau lebih,
   halaman depan (±1 KB) dibaca; bila berkas programnya berbeda, aplikasi dimuat ulang. TIDAK dimuat ulang bila ada lembar/popup terbuka, isian yang terisi, keranjang, atau perubahan yang belum terkirim. */
const DITINGGAL = 10 * 60_000, KUNCI = "ganen_versi_dicoba";
const berkas = (html: string) => html.match(/assets\/index-[\w-]+\.js/)?.[0];

export function pantauVersi(sibuk: () => boolean) {
  const kini = berkas(document.documentElement.outerHTML);
  let pergi = 0;
  const layarPenuh = () => document.elementsFromPoint(window.innerWidth / 2, window.innerHeight / 2).some((e) => getComputedStyle(e).position === "fixed"); // mis. Cetak, Daftar Pesanan
  const adaKerjaan = () => sibuk() || layarPenuh() || !!jumlahAntrean() || !!document.querySelector("[role=dialog]") || [...document.querySelectorAll<HTMLInputElement>("input[type=text], input:not([type]), textarea")].some((e) => e === document.activeElement || !!e.value);
  const cek = async () => {
    if (document.visibilityState !== "visible") { pergi = Date.now(); return; }
    if (!kini || !pergi || Date.now() - pergi < DITINGGAL || !navigator.onLine) return;
    try {
      const r = await fetch("/", { cache: "no-store" }), baru = r.ok ? berkas(await r.text()) : undefined;
      if (!baru || baru === kini || adaKerjaan() || sessionStorage.getItem(KUNCI) === baru) return;
      sessionStorage.setItem(KUNCI, baru); // sekali saja per versi, tidak berputar-putar
      window.location.reload();
    } catch { /* coba lagi lain kali */ }
  };
  document.addEventListener("visibilitychange", cek);
  return () => document.removeEventListener("visibilitychange", cek);
}
