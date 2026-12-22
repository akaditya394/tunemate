/** Section heading with an optional caption or control beside it. */
export function SectionHead({ title, caption, id, size = "md", children, className = "" }: { title: React.ReactNode; caption?: React.ReactNode; id?: string; size?: "sm" | "md" | "lg"; children?: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-8 gap-y-2 ${className}`}>
      <div className="min-w-0">
        <h2 id={id} className={size === "sm" ? "headline text-[21px]" : "display text-[38px] sm:text-[47px]"}>
          {title}
        </h2>
        {caption && <p className="eyebrow mt-1 max-w-[60ch]">{caption}</p>}
      </div>
      {children}
    </div>
  );
}
