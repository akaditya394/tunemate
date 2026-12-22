import { SongRow } from "./community/SongCard";

/** Songs as short columns you scroll sideways: four to a column, so a lot fit in a little height. */
export function SongColumns({ songs }: { songs: { title: string; artist: string; art_url: string | null; url: string | null }[] }) {
  const cols = Array.from({ length: Math.ceil(songs.length / 4) }, (_, i) => songs.slice(i * 4, i * 4 + 4));
  return (
    <>
      {cols.map((c, i) => (
        <li key={i} className={`${cols.length === 1 ? "w-full" : "w-[82vw] max-w-[400px]"} md:w-[400px]`}>
          <ul>
            {c.map((s) => (
              <li key={s.title + s.artist + s.art_url}>
                <SongRow song={s} />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </>
  );
}
