import type { Ornament } from "@/types";
type P = { className?: string; style?: React.CSSProperties };
/** Original line motifs loosely informed by Khmer kbach: pointed flame leaves, lotus buds, mirrored scrolls. */
const bud = "M0 -22C7 -13 9 -6 0 4C-9 -6 -7 -13 0 -22Z";
const petal = (r: number, s = 1) => <path d={bud} transform={`rotate(${r} 0 4) scale(${s})`} />;
export function Divider({ kind, className, style }: P & { kind: Ornament }) {
  if (kind === "none") return <div aria-hidden className={className} style={style}><div className="mx-auto h-px w-16 bg-current opacity-60" /></div>;
  return (
    <svg aria-hidden viewBox="-120 -28 240 40" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="1.1">
      {kind === "kbach" && <>{petal(0)}{petal(-38, .8)}{petal(38, .8)}{petal(-72, .6)}{petal(72, .6)}
        {[1, -1].map((s) => <g key={s} transform={`scale(${s} 1)`}><path d="M18 4C30 -12 46 -8 42 1C39 7 31 3 35 -2M42 1C52 8 68 -9 80 -2C86 2 80 8 76 3M80 -2H116" /><path d="M56 -2C58 -12 66 -14 70 -16C68 -10 66 -4 56 -2Z" /></g>)}</>}
      {kind === "lotus" && <>{petal(0)}{petal(-30, .9)}{petal(30, .9)}{petal(-62, .75)}{petal(62, .75)}<path d="M-22 6Q0 13 22 6M30 4H110M-30 4H-110" /><circle cx="116" cy="4" r="2" /><circle cx="-116" cy="4" r="2" /></>}
      {kind === "floral" && <>{[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="0" cy="-15" rx="4.5" ry="8" transform={`rotate(${r} 0 -6)`} />)}<circle cy="-6" r="2.5" />
        {[1, -1].map((s) => <g key={s} transform={`scale(${s} 1)`}><path d="M18 0C45 10 70 -14 108 -4" /><path d="M42 3q6-10 14-8q-4 10-14 8ZM70 -4q4 11 14 9q-3-10-14-9Z" /></g>)}</>}
      {kind === "line" && <><path d="M-100 -4H-12M12 -4H100" /><path d="M0 -11L7 -4L0 3L-7 -4Z" /></>}
    </svg>
  );
}
export function Corner({ kind, className }: P & { kind: Ornament }) {
  if (kind === "none" || kind === "line") return null;
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1">
      {kind === "floral" || kind === "lotus" ? (
        <><path d="M0 92C12 52 40 24 94 4" />{[[16, 56, -40], [30, 38, 30], [50, 24, -20], [70, 13, 45], [8, 74, 20]].map(([x, y, r], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}><path d={bud} transform="scale(.7)" /><path d={bud} transform="rotate(-48 0 4) scale(.5)" /><path d={bud} transform="rotate(48 0 4) scale(.5)" /></g>)}</>
      ) : (
        <><path d="M4 96V4H96M10 82V10H82" /><path d="M10 40C28 40 40 28 40 10M10 28C20 28 28 20 28 10C28 24 20 32 14 26" /><path d="M18 18C40 22 48 42 52 56C38 50 22 40 18 18ZM40 40L56 56" /><path d="M10 54C20 52 24 60 18 64M54 10C52 20 60 24 64 18" /></>
      )}
    </svg>
  );
}
