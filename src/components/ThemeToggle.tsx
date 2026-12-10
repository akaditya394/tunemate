"use client";

/**
 * Day / night switch. The choice is saved in localStorage ("tm-theme"); with no saved choice the
 * site follows the system setting (see THEME_SCRIPT in app/layout.tsx, which runs before paint).
 * Icons and labels swap with `dark:` classes, so nothing depends on React state and there's no
 * hydration flicker.
 */
export function ThemeToggle({ withLabel = false, className = "" }: { withLabel?: boolean; className?: string }) {
  function toggle() {
    const root = document.documentElement;
    const next = root.classList.contains("dark") ? "light" : "dark";
    try {
      localStorage.setItem("tm-theme", next);
    } catch {
      /* private mode: still switch for this page */
    }
    const apply = () => {
      root.classList.toggle("dark", next === "dark");
      document.querySelector('meta[name="theme-color"]:not([media])')?.setAttribute("content", next === "dark" ? "#000000" : "#f2ece0");
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (!reduce && doc.startViewTransition) {
      doc.startViewTransition(apply);
    } else if (!reduce) {
      root.classList.add("theme-switching");
      apply();
      window.setTimeout(() => root.classList.remove("theme-switching"), 400);
    } else {
      apply();
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`group inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted hover:text-ink ${className}`}
    >
      <span className="relative grid h-8 w-8 place-items-center rounded-full border-[1.5px] border-ink bg-paper-light text-ink transition-transform duration-300 ease-out group-hover:-rotate-12 group-active:scale-90">
        {/* Sun (shown in dark mode: "go to day") */}
        <svg viewBox="0 0 24 24" className="hidden h-4 w-4 dark:block" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
        {/* Moon (shown in light mode: "go to night") */}
        <svg viewBox="0 0 24 24" className="h-4 w-4 dark:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        </svg>
      </span>
      <span className={withLabel ? "" : "sr-only"}>
        <span className="dark:hidden">Night mode</span>
        <span className="hidden dark:inline">Day mode</span>
      </span>
    </button>
  );
}
