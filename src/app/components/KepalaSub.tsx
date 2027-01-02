import { ArrowLeft, X } from "lucide-react";
import { t } from "../../lib/theme";

/** Kepala layar anak (Kantin → …): panah kembali POLOS tanpa bingkai/latar + judul 22/800, sama untuk semua layar. */
export default function KepalaSub({ judul, onBack, sub }: { judul: string; onBack: () => void; sub?: string }) {
  return (
    <div data-hal={sub ? `${judul} isi` : judul} className="flex items-center" style={{ gap: 4, padding: "10px 20px 8px 9px", minHeight: 62, boxSizing: "border-box" }}>
      <button onClick={onBack} aria-label="Kembali"
        style={{ width: 44, height: 44, border: "none", background: "transparent", color: t.text, cursor: "pointer", display: "grid", placeItems: "center", flex: "none", padding: 0 }}>
        <ArrowLeft size={23} />
      </button>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-.02em", lineHeight: 1.35 }}>{judul}</div>
        {sub && <div style={{ fontSize: 14, fontWeight: 500, color: t.text2 }}>{sub}</div>}
      </div>
    </div>
  );
}

/** X penutup popup: polos, tanpa bingkai/latar, sentuhan 44px; tepi ikonnya sejajar isi popup. */
export function TombolTutup({ onClick, label = "Tutup" }: { onClick: () => void; label?: string }) {
  return (
    <button onClick={onClick} aria-label={label}
      style={{ width: 44, height: 44, margin: "-6px -11px -6px 0", border: "none", background: "transparent", color: t.text2, cursor: "pointer", display: "grid", placeItems: "center", flex: "none", padding: 0 }}>
      <X size={22} />
    </button>
  );
}
