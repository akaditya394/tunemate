/**
 * Editorial section heading: a red section number, a poster headline, an optional caption on the right
 * and a rule underneath. Replaces the hand-rolled `h2.headline border-b` pattern on every page.
 */
export function SectionHead({
  no,
  title,
  caption,
  id,
  size = "md",
  children,
  className = "",
}: {
  no?: string;
  title: React.ReactNode;
  caption?: React.ReactNode;
  id?: string;
  size?: "sm" | "md" | "lg";
  children?: React.ReactNode;
  className?: string;
}) {
  const text = size === "lg" ? "text-[44px] sm:text-[56px]" : size === "sm" ? "text-3xl" : "text-[36px] sm:text-[42px]";
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b-[1.5px] border-ink pb-2.5 ${className}`}>
      <div className="min-w-0">
        {no && <p className="section-no mb-1">{no}</p>}
        <h2 id={id} className={`headline ${text}`}>
          {title}
        </h2>
      </div>
      {caption && <p className="eyebrow max-w-sm pb-1 sm:text-right">{caption}</p>}
      {children}
    </div>
  );
}
