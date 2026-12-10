import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * packages/core is compiled into both the Next.js web app and the React Native app, so it may only
 * import other core files (relatively) and type-only Supabase types. Anything else would break one
 * platform: Next/React DOM, the web app's "@/..." alias, Node built-ins, or React Native modules.
 */
const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return sources(p);
    return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
  });
}

describe("core package boundary", () => {
  it("imports only relative core files and type-only Supabase types", () => {
    const offenders: string[] = [];
    for (const file of sources(ROOT)) {
      const src = fs.readFileSync(file, "utf8");
      for (const m of src.matchAll(/^\s*(import|export)\s+(type\s+)?[^"']*?from\s+["']([^"']+)["']/gm)) {
        const [, , typeOnly, spec] = m;
        if (spec.startsWith(".")) continue;
        if (typeOnly && spec === "@supabase/supabase-js") continue;
        offenders.push(`${path.relative(ROOT, file)} -> ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
