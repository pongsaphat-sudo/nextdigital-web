import type { ReactNode } from "react";

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = "left",
  className = "",
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  align?: "left" | "center";
  className?: string;
}) {
  const alignCls = align === "center" ? "text-center mx-auto" : "text-left";
  return (
    <div className={`max-w-2xl ${alignCls} ${className}`}>
      {eyebrow && (
        <p className="text-brand text-xs font-semibold uppercase tracking-[0.18em] mb-3">
          {eyebrow}
        </p>
      )}
      <h2 className="text-ink text-3xl md:text-4xl font-bold leading-tight tracking-tight">
        {title}
      </h2>
      {intro && (
        <p className="text-muted text-base md:text-lg mt-4 leading-relaxed">
          {intro}
        </p>
      )}
    </div>
  );
}

export function Section({
  children,
  className = "",
  muted = false,
  id,
}: {
  children: ReactNode;
  className?: string;
  muted?: boolean;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`py-16 md:py-24 ${muted ? "bg-section" : "bg-white"} ${className}`}
    >
      <div className="container-page">{children}</div>
    </section>
  );
}
