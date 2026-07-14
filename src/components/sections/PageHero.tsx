import type { ReactNode } from "react";

export function PageHero({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative bg-section border-b border-light-gray overflow-hidden">
      {/* subtle brand accent */}
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-brand/5 blur-3xl" />
      <div className="container-page relative py-16 md:py-24">
        <div className="max-w-3xl animate-fade-up">
          <p className="text-brand text-xs font-semibold uppercase tracking-[0.18em] mb-3">
            {eyebrow}
          </p>
          <h1 className="text-ink text-4xl md:text-5xl font-bold leading-[1.1] tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-muted text-lg mt-5 leading-relaxed">{subtitle}</p>
          )}
          {children && <div className="mt-8">{children}</div>}
        </div>
      </div>
    </section>
  );
}
