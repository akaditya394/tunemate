/* eslint-disable @next/next/no-img-element */

/**
 * The light in the room: covers blown up and thrown right out of focus behind the top of a page, fading into it. The person's
 * or page's own glow sits underneath, so a black cover still gives some light.
 * Two sets of covers light it from either side, so a match is lit by both people and blends where they meet.
 * Drawn tiny and scaled up, which keeps the blur cheap on phones. Put it first inside a `stock` header.
 */
export function Light({ left, right }: { left?: string | null; right?: string | null }) {
  if (!left && !right) return null;
  const both = !!left && !!right && left !== right;
  const side = (url: string, mask?: string) => (
    <img
      src={url}
      alt=""
      loading="eager"
      referrerPolicy="no-referrer"
      className="absolute left-0 top-0 h-[12.500%] w-[12.500%] origin-top-left scale-[8] object-cover blur-[9px] saturate-[1.7]"
      style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
    />
  );
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 animate-fade-in overflow-hidden [mask-image:linear-gradient(180deg,#000_35%,transparent)]">
      <div className="absolute inset-0 opacity-[0.42] dark:opacity-[0.86]">
        {both ? (
          <>
            {side(left!, "linear-gradient(90deg, #000 30%, transparent 78%)")}
            {side(right!, "linear-gradient(270deg, #000 30%, transparent 78%)")}
          </>
        ) : (
          side((left ?? right)!)
        )}
      </div>
      {/* Holds text contrast whatever the cover is. */}
      <div className="absolute inset-0 bg-paper/50" />
    </div>
  );
}
