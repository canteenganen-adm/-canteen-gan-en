/** Senyum sapaan: dua titik dan garis lengkung, seperti tanda di akhir tagihan WA pemilik (bukan emoji HP). */
export default function Senyum({ size = 22, style }: { size?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ flex: "none", ...style }}><circle cx="9" cy="6.6" r="1.15" fill="currentColor" /><circle cx="15" cy="6.6" r="1.15" fill="currentColor" /><path d="M5.4 11.2a6.6 6.6 0 0 0 13.2 0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
  );
}
