import { useEffect, useRef, useState } from "react";
import { rupiah } from "../../lib/format";
import { t } from "../../lib/theme";
import { bacaNamaCatatan } from "../../lib/siapa";
import { fetchCatatanTerbaru, type Catatan } from "../../lib/catatan";
import { JENIS_PANJANG, WARNA, jamMenit, ringkas } from "../screens/CatatanPerubahan";
import { OAT } from "./KantinAtas";

/* Catatan HIDUP di tab Kantin (pemilik 28 Des: "live log yang terakhir, dia bergerak dan di-updating terus", gerak seperti widget iPhone):
   lima kejadian terakhir berganti sendiri; kejadian baru langsung maju ke depan. Ketuk = buka Catatan. Hanya MEMBACA, dan berhenti saat layar tidak terlihat. */
const JEDA_GANTI = 4000, JEDA_MUAT = 12000;
const hari = (iso: string) => new Date(new Date(iso).getTime() + 7 * 3_600_000).toISOString().slice(0, 10);

export default function CatatanHidup({ onBuka }: { onBuka: () => void }) {
  const [baris, setBaris] = useState<Catatan[] | null>(null);
  const [i, setI] = useState(0);
  const teratas = useRef<number | null>(null);

  useEffect(() => {
    let batal = false;
    const muat = async () => {
      if (document.hidden) return;
      const d = await fetchCatatanTerbaru().catch(() => null);
      if (batal || !d) { if (!batal) setBaris((x) => x ?? []); return; } // gagal: biarkan yang lama
      if (d[0]?.id !== teratas.current) { teratas.current = d[0]?.id ?? null; setI(0); }
      setBaris(d);
    };
    void muat();
    const id = setInterval(muat, JEDA_MUAT);
    document.addEventListener("visibilitychange", muat);
    return () => { batal = true; clearInterval(id); document.removeEventListener("visibilitychange", muat); };
  }, []);
  const n = baris?.length ?? 0;
  useEffect(() => {
    if (n < 2) return;
    const id = setTimeout(() => { if (!document.hidden) setI((x) => (x + 1) % n); }, JEDA_GANTI);
    return () => clearTimeout(id);
  }, [i, n, baris]);

  return (
    <button onClick={onBuka} aria-label="Catatan" className="flex items-stretch"
      style={{ width: "100%", height: 98, border: "none", borderRadius: 20, background: OAT, color: t.text, fontFamily: "inherit", textAlign: "left", cursor: "pointer", padding: "13px 12px 13px 16px", gap: 10 }}>
      <style>{`@keyframes catatan-masuk{from{transform:translateY(70px) scale(.86);opacity:0}}@keyframes catatan-keluar{to{transform:translateY(-70px) scale(.86);opacity:0}}@keyframes catatan-denyut{50%{opacity:.25}}@media (prefers-reduced-motion:reduce){[data-catatan]{animation-duration:.01s!important}}`}</style>
      <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <span className="flex items-center" style={{ gap: 7, fontSize: 13, fontWeight: 500, color: t.text2, lineHeight: 1.35 }}>
          <span data-catatan aria-hidden style={{ width: 7, height: 7, borderRadius: 4, background: t.success, animation: "catatan-denyut 2s infinite" }} />Catatan
        </span>
        <span style={{ position: "relative", flex: 1, overflow: "hidden", marginTop: 5 }}>
          {!n ? <span style={{ fontSize: 14.5, color: t.text2 }}>{baris ? "Belum ada catatan" : "…"}</span>
            : baris!.map((c, k) => {
              const lalu = n > 1 && k === (i - 1 + n) % n;
              if (k !== i && !lalu) return null;
              return <Isi key={`${c.id}-${k === i ? "in" : "out"}`} c={c} keluar={k !== i} />;
            })}
        </span>
      </span>
      {n > 1 && (
        <span aria-hidden style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 5 }}>
          {baris!.map((c, k) => <span key={c.id} style={{ width: 5, height: k === i ? 13 : 5, borderRadius: 3, background: k === i ? t.text2 : "#CFC5B1", transition: "height .35s, background .35s" }} />)}
        </span>
      )}
    </button>
  );
}

function Isi({ c, keluar }: { c: Catatan; keluar: boolean }) {
  const [jenis, tambahan, nada] = ringkas(c);
  const bagian = (c.ket ?? "").split(" · "), rp = (c.ket ?? "").match(/Rp(\d+)/);
  const judul = (bagian[0] && !/^Rp\d/.test(bagian[0]) ? bagian[0].trim() : "") || JENIS_PANJANG[jenis] || jenis;
  const siapa = bacaNamaCatatan(c.siapa);
  const waktu = hari(c.waktu) === hari(new Date().toISOString()) ? jamMenit(c.waktu) : `${Number(hari(c.waktu).slice(8))}/${Number(hari(c.waktu).slice(5, 7))}`;
  const potong: React.CSSProperties = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };
  return (
    <span data-catatan aria-hidden={keluar || undefined}
      style={{ position: "absolute", inset: 0, display: "block", animation: `${keluar ? "catatan-keluar" : "catatan-masuk"} .55s cubic-bezier(.3,.9,.3,1) both` }}>
      <span className="flex" style={{ gap: 10, alignItems: "baseline" }}>
        <span style={{ ...potong, flex: 1, minWidth: 0, fontSize: 15.5, fontWeight: 700, lineHeight: 1.35 }}>{judul}</span>
        <span style={{ flex: "none", fontSize: 13, color: t.text2 }}>{waktu}</span>
      </span>
      <span className="flex" style={{ gap: 10, alignItems: "baseline", fontSize: 13.5, lineHeight: 1.45 }}>
        <span style={{ ...potong, flex: 1, minWidth: 0 }}><b style={{ fontWeight: 600, color: WARNA[nada] }}>{JENIS_PANJANG[jenis] ?? jenis}</b>{rp ? ` ${rupiah(Number(rp[1]))}` : tambahan ? ` ${tambahan}` : ""}</span>
        {siapa && <span style={{ flex: "none", fontSize: 13, color: t.text2 }}>{siapa}</span>}
      </span>
    </span>
  );
}
