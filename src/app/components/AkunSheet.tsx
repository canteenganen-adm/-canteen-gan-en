import { TombolTutup } from "./KepalaSub";
import FotoProfil from "./FotoProfil";
import { SUDUT, t } from "../../lib/theme";
import { keluar } from "../../lib/auth";
import { namaUntukHeader } from "../../lib/siapa";

/* Lembar akun (hanya bila login diwajibkan): "Masuk sebagai {nama}" + tombol Keluar. Keluar → halaman masuk. */
export default function AkunSheet({ onClose }: { onClose: () => void }) {
  const pergi = async () => { await keluar(); window.location.reload(); };
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 120, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(47,42,36,.45)" }} />
      <div role="dialog" aria-label="Akun" style={{ position: "relative", background: t.bg, borderTopLeftRadius: SUDUT.lembar, borderTopRightRadius: SUDUT.lembar, maxWidth: 460, width: "100%", margin: "0 auto", padding: "20px 20px 28px", boxShadow: "0 -10px 40px rgba(47,42,36,.18)" }}>
        <div className="flex items-start justify-between" style={{ marginBottom: 14 }}>
          <FotoProfil nama={namaUntukHeader()} ukuran={64} />
          <TombolTutup onClick={onClose} />
        </div>
        <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 6 }}>Masuk sebagai {namaUntukHeader() || "—"}</div>
        <div style={{ fontSize: 14.5, color: t.text2, marginBottom: 18 }}>Nama ini tercatat di Catatan Perubahan.</div>
        <button onClick={pergi}
          style={{ width: "100%", height: 54, borderRadius: SUDUT.tombol, border: "none", background: t.errorBg, color: t.error, fontWeight: 800, fontSize: 16, cursor: "pointer", fontFamily: "inherit" }}>
          Keluar
        </button>
      </div>
    </div>
  );
}
