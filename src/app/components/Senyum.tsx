/** Senyum sapaan = "ᵕ̈" (permintaan pemilik 2 Jan): mulut kecil bulat, dua titik rapat di atasnya. Digambar supaya sama di semua HP; bukan emoji. */
export default function Senyum({ size = 22, style }: { size?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ flex: "none", ...style }}><circle cx="9.3" cy="7" r="1.35" fill="currentColor" /><circle cx="14.7" cy="7" r="1.35" fill="currentColor" /><path d="M7.4 11.4v.9a4.6 4.6 0 0 0 9.2 0v-.9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
  );
}
