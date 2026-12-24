import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./app/App.tsx";
import "./styles/index.css";

/* HP kasir saja: simpan halaman supaya bisa dibuka tanpa sinyal (halaman orang tua tidak disentuh). */
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  let kasir = window.location.pathname.toLowerCase().startsWith("/dapur-gan-en");
  try { kasir = kasir || localStorage.getItem("ganen_kasir") === "1"; } catch { /* penyimpanan diblokir */ }
  if (kasir) window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => { /* tanpa mode offline */ }); });
}

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
