import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import { kodeHp, namaUntukHeader } from "./siapa";

/* Siapa yang sedang membuka kasir (pemilik 29 Des: "live lihat siapa yang online"). Supabase Realtime Presence: TIDAK menulis ke database, hilang sendiri saat aplikasi ditutup.
   Yang dikirim hanya nama panggilan dan nama tab, tidak ada data pesanan. Hanya dipakai di halaman kasir. */
export interface Aktif { nama: string; tab: string }

/** Orang LAIN yang sedang aktif (nama yang sama dengan HP ini tidak ikut; satu nama sekali saja). */
export function useAktif(tab: string): Aktif[] {
  const [orang, setOrang] = useState<Aktif[]>([]);
  const tabRef = useRef(tab), lapor = useRef<() => void>(() => { /* belum tersambung */ });
  tabRef.current = tab;
  useEffect(() => {
    const kunci = kodeHp() || Math.random().toString(36).slice(2, 8);
    const ch = supabase.channel("kasir-aktif", { config: { presence: { key: kunci } } });
    let siap = false;
    lapor.current = () => {
      if (!siap) return;
      const nama = namaUntukHeader();
      void (document.hidden || !nama ? ch.untrack() : ch.track({ nama, tab: tabRef.current })).catch(() => { /* tanda online boleh gagal */ });
    };
    ch.on("presence", { event: "sync" }, () => {
      const saya = namaUntukHeader(), m = new Map<string, Aktif>();
      for (const daftar of Object.values(ch.presenceState<Aktif>())) {
        const x = daftar[daftar.length - 1];
        if (x && typeof x.nama === "string" && x.nama && x.nama !== saya) m.set(x.nama, { nama: x.nama.slice(0, 30), tab: String(x.tab ?? "") });
      }
      setOrang([...m.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id")));
    }).subscribe((s) => { siap = s === "SUBSCRIBED"; if (siap) lapor.current(); else setOrang([]); });
    const ganti = () => lapor.current();
    document.addEventListener("visibilitychange", ganti);
    return () => { siap = false; document.removeEventListener("visibilitychange", ganti); void supabase.removeChannel(ch); };
  }, []);
  useEffect(() => { lapor.current(); }, [tab]);
  return orang;
}
