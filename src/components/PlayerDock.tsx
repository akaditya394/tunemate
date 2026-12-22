"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { player } from "@/lib/player";
import { PlayIcon } from "./PlayButton";

interface YTPlayer {
  loadVideoById(id: string): void;
  playVideo(): void;
  pauseVideo(): void;
  destroy(): void;
}
interface YTApi {
  Player: new (el: HTMLElement, o: object) => YTPlayer;
}
declare global {
  interface Window {
    YT?: YTApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let api: Promise<YTApi> | null = null;
/** YouTube's own player script, fetched the first time somebody presses play. */
function loadApi(): Promise<YTApi> {
  api ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => {
      api = null;
      reject(new Error("player"));
    };
    document.head.append(s);
  });
  return api;
}

/** The song that's on, in YouTube's visible player, docked in a corner and following you from page to page. */
export function PlayerDock() {
  const { queue, index, playing } = useSyncExternalStore(player.subscribe, player.get, player.empty);
  const song = queue[index];
  const id = song?.id;
  const open = !!song;
  const box = useRef<HTMLDivElement>(null);
  const yt = useRef<YTPlayer | null>(null);
  const ready = useRef(false);
  const loaded = useRef<string | null>(null);
  // Between songs YouTube reports the old one as paused; that isn't the listener pressing pause.
  const changing = useRef(false);
  const [problem, setProblem] = useState<string | null>(null);
  const inChat = usePathname().startsWith("/chat/");

  // One player for as long as the dock is open.
  useEffect(() => {
    if (!open) return;
    let alive = true;
    const el = document.createElement("div");
    box.current!.replaceChildren(el);
    loadApi()
      .then((YT) => {
        if (!alive) return;
        const first = player.get().queue[player.get().index]?.id;
        loaded.current = first ?? null;
        yt.current = new YT.Player(el, {
          width: "100%",
          height: "100%",
          videoId: first,
          playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
          events: {
            onReady: () => {
              ready.current = true;
              const want = player.get().queue[player.get().index]?.id;
              if (want && want !== loaded.current) {
                changing.current = true;
                yt.current?.loadVideoById((loaded.current = want));
              }
            },
            onStateChange: (e: { data: number }) => {
              if (e.data === 1) {
                changing.current = false;
                player.setPlaying(true);
              }
              if (e.data === 2 && !changing.current) player.setPlaying(false);
              if (e.data === 0) {
                if (player.get().index < player.get().queue.length - 1) player.step(1);
                else player.setPlaying(false);
              }
            },
            onError: () => {
              changing.current = false;
              setProblem("YouTube doesn't let this one play on other sites.");
              player.setPlaying(false);
            },
          },
        });
      })
      .catch(() => alive && setProblem("The player couldn't load. Check your connection and try again."));
    return () => {
      alive = false;
      ready.current = false;
      yt.current?.destroy();
      yt.current = null;
    };
  }, [open]);

  useEffect(() => {
    setProblem(null);
    if (id && ready.current && loaded.current !== id) {
      changing.current = true;
      yt.current?.loadVideoById((loaded.current = id));
    }
  }, [id]);

  useEffect(() => {
    if (!ready.current) return;
    if (playing) yt.current?.playVideo();
    else yt.current?.pauseVideo();
  }, [playing]);

  if (!song) return null;
  return (
    <>
    {/* Room to scroll the end of the page clear of the player on phones. */}
    {!inChat && <div aria-hidden className="h-[290px] md:hidden" />}
    <section
      aria-label="Now playing"
      className={`fixed inset-x-0 z-40 animate-fade-up border-ink bg-paper-light shadow-lift md:inset-x-auto md:bottom-5 md:right-5 md:top-auto md:w-[372px] md:overflow-hidden md:rounded-card md:border ${inChat ? "top-[var(--bar)] border-b" : "bottom-[calc(58px+env(safe-area-inset-bottom))] border-t"}`}
    >
      <div ref={box} className="aspect-video max-h-[230px] min-h-[204px] w-full bg-black [&>iframe]:h-full [&>iframe]:w-full" />
      <div className="flex items-center gap-1 py-2 pl-4 pr-2">
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="truncate text-[15px] font-bold leading-snug">{song.title}</p>
          <p className={`text-[14px] leading-snug text-ink-muted ${problem ? "" : "truncate"}`}>
            {problem ? (
              <>
                {problem}{" "}
                <a href={`https://www.youtube.com/watch?v=${song.id}`} target="_blank" rel="noopener noreferrer" className="link text-ink">
                  Open it there
                </a>
              </>
            ) : (
              song.artist
            )}
          </p>
        </div>
        {queue.length > 1 && (
          <button type="button" className="icon-btn" aria-label="Previous song" disabled={index === 0} onClick={() => player.step(-1)}>
            <Skip back />
          </button>
        )}
        <button type="button" className="icon-btn" aria-label={playing ? "Pause" : "Play"} onClick={() => player.setPlaying(!playing)}>
          {playing ? (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
              <path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" />
            </svg>
          ) : (
            <PlayIcon className="h-6 w-6" />
          )}
        </button>
        {queue.length > 1 && (
          <button type="button" className="icon-btn" aria-label="Next song" disabled={index === queue.length - 1} onClick={() => player.step(1)}>
            <Skip />
          </button>
        )}
        <button type="button" className="icon-btn" aria-label="Close player" onClick={() => player.close()}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </section>
    </>
  );
}

function Skip({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 ${back ? "rotate-180" : ""}`} fill="currentColor" aria-hidden>
      <path d="M5 5v14l10-7zM16.500 5H19v14h-2.500z" />
    </svg>
  );
}
