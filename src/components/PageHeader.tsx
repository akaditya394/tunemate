/** Page masthead: red kicker, poster headline, an italic standfirst and an optional margin scribble. */
export function PageHeader({
  kicker,
  title,
  standfirst,
  scribble,
  children,
}: {
  kicker: string;
  title: React.ReactNode;
  standfirst?: React.ReactNode;
  scribble?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="relative border-b-[1.5px] border-ink pb-6">
      <p className="kicker">{kicker}</p>
      <h1 className="headline mt-3 text-[52px] leading-[0.88] sm:text-[72px] lg:text-[80px]">{title}</h1>
      {standfirst && <p className="mt-3 max-w-xl font-serif text-lg italic leading-snug text-ink-soft sm:text-xl">{standfirst}</p>}
      {scribble && (
        <span className="absolute right-0 top-1 hidden rotate-[4deg] font-hand text-[22px] font-bold leading-tight text-riso-blue sm:block">
          {scribble}
        </span>
      )}
      {children}
    </header>
  );
}
