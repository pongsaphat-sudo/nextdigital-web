import type { ComponentProps, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Icon } from "./Icon";

type Variant = "primary" | "secondary" | "ghost" | "line" | "dark";
type Size = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold rounded-full transition-all duration-200 focus-visible:outline-none disabled:opacity-60 disabled:pointer-events-none whitespace-nowrap";

const sizes: Record<Size, string> = {
  md: "h-11 px-6 text-sm",
  lg: "h-[52px] px-8 text-[15px]",
};

const variants: Record<Variant, string> = {
  primary:
    "bg-brand text-white shadow-[0_8px_24px_rgba(180,1,1,0.25)] hover:bg-brand-deep hover:-translate-y-0.5",
  secondary:
    "bg-white text-brand border border-brand hover:bg-brand hover:text-white",
  ghost:
    "text-ink border border-border hover:border-ink hover:-translate-y-0.5 bg-white",
  dark: "bg-ink text-white hover:bg-dark-gray hover:-translate-y-0.5",
  line: "bg-[#06C755] text-white hover:brightness-95 hover:-translate-y-0.5",
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
  withArrow?: boolean;
  className?: string;
};

function content(children: ReactNode, withArrow?: boolean) {
  return (
    <>
      {children}
      {withArrow && <Icon name="arrow-right" size={18} />}
    </>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  children,
  withArrow,
  className = "",
  ...props
}: CommonProps & ComponentProps<"button">) {
  return (
    <button
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {content(children, withArrow)}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  children,
  withArrow,
  className = "",
  external,
  ...props
}: CommonProps & {
  href: string;
  external?: boolean;
} & Omit<ComponentProps<"a">, "href">) {
  const cls = `${base} ${sizes[size]} ${variants[variant]} ${className}`;
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls} {...props}>
        {content(children, withArrow)}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} {...props}>
      {content(children, withArrow)}
    </Link>
  );
}
