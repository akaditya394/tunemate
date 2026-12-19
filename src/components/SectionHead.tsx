/** Section heading with an optional caption. (`no` is accepted but no longer drawn.) */
export function SectionHead({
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
  const text = size === "lg" ? "text-[34px] sm:text-[42px]" : size === "sm" ? "text-[22px]" : "text-[28px] sm:text-[32px]";
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-2 ${className}`}>
      <div className="min-w-0">
        <h2 id={id} className={`headline ${text}`}>
          {title}
        </h2>
      </div>
      {caption && <p className="eyebrow max-w-sm pb-1 sm:text-right">{caption}</p>}
      {children}
    </div>
  );
}
