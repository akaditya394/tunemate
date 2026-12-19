/** Page heading: a small caption, the title, and an optional sentence. */
export function PageHeader({
  kicker,
  title,
  standfirst,
  children,
}: {
  kicker: string;
  title: React.ReactNode;
  standfirst?: React.ReactNode;
  scribble?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="relative">
      <p className="kicker">{kicker}</p>
      <h1 className="headline mt-3 text-[40px] sm:text-[52px]">{title}</h1>
      {standfirst && <p className="mt-3 max-w-xl text-lg leading-snug text-ink-soft sm:text-xl">{standfirst}</p>}
      {children}
    </header>
  );
}
