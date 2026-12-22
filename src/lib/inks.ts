import type { CSSProperties } from "react";
import type { Glow } from "@tunemate/core/tokens/stage";

export { tapeGlow } from "@tunemate/core/tokens/stage";

/** Sets the light of a block; use with the `stock` class. */
export const glowVars = (g: Glow): CSSProperties => ({ "--glow": g.join(" ") }) as CSSProperties;
