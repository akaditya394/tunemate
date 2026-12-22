import type { CSSProperties } from "react";
import type { MixtapeTheme } from "@tunemate/core/community/shared";
import { AMBER, CLAY, EMBER, MOSS, ROSE, SEA, type Glow } from "@tunemate/core/tokens/stage";

/** Sets the light of a block; use with the `stock` class. */
export const glowVars = (g: Glow): CSSProperties => ({ "--glow": g.join(" ") }) as CSSProperties;

const TAPE: Record<MixtapeTheme, Glow> = { reminds_me_of_you: ROSE, two_am: SEA, define_me: AMBER, underrated: MOSS, long_drive: EMBER, life_movie: CLAY };

/** Every mixtape theme has its own light. */
export const tapeGlow = (theme: string): Glow => TAPE[theme as MixtapeTheme] ?? ROSE;
