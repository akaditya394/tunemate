import { CoverArt } from "./Art";

/** A record with grooves and the artwork as its centre label. Spins slowly when `spinning` (paused for reduced motion). */
export function Vinyl({ art, seed, spinning = false, className = "" }: { art: string | null | undefined; seed: string; spinning?: boolean; className?: string }) {
  return (
    <div
      aria-hidden
      className={`relative aspect-square rounded-full bg-vinyl shadow-art ${spinning ? "animate-spin-record" : ""} ${className}`}
      style={{
        backgroundImage:
          "repeating-radial-gradient(circle at 50% 50%, rgb(255 255 255 / 0.05) 0 1px, transparent 1px 4px), radial-gradient(circle at 30% 25%, rgb(255 255 255 / 0.12), transparent 45%)",
      }}
    >
      <div className="absolute inset-[33%] overflow-hidden rounded-full ring-1 ring-black/40">
        <CoverArt url={art} seed={seed} className="h-full w-full" />
      </div>
      <div className="absolute inset-[48%] rounded-full bg-paper" />
    </div>
  );
}
