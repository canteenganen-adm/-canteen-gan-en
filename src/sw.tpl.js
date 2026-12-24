/* Service worker HP KASIR: halaman tetap bisa DIBUKA tanpa sinyal. Daftar berkas diisi saat build (vite.config).
   Halaman = jaringan dulu (versi baru langsung terpakai), salinan hanya bila jaringan gagal. Data Supabase TIDAK pernah disimpan di sini. */
const VERSI = "ganen-__VERSI__";
const HURUF = "ganen-huruf";
const DAFTAR = __DAFTAR__;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(DAFTAR)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith("ganen-") && k !== VERSI && k !== HURUF).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const halaman = async (req) => {
  const salinan = () => caches.match("/index.html", { cacheName: VERSI });
  try {
    const res = await Promise.race([fetch(req), new Promise((_, gagal) => setTimeout(() => gagal(new Error("lambat")), 4000))]);
    if (res.status >= 500) return (await salinan()) || res;
    return res;
  } catch (err) {
    const c = await salinan();
    if (c) return c;
    throw err;
  }
};

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(HURUF).then(async (c) => {
      const ada = await c.match(req);
      if (ada) return ada;
      const res = await fetch(req);
      c.put(req, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    if (/\.html$|^\/(panduan|qr)/.test(url.pathname)) return;
    e.respondWith(halaman(req));
    return;
  }
  e.respondWith(caches.match(req, { ignoreVary: true }).then((ada) => ada || fetch(req)));
});
