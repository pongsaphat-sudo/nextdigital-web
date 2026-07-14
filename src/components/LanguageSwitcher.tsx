"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useParams } from "next/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { localeLabels } from "@/lib/site";
import { Icon } from "./ui/Icon";

const fullLabels: Record<Locale, string> = {
  th: "ไทย",
  en: "English",
  zh: "中文",
};

export function LanguageSwitcher({
  className = "",
  placement = "bottom",
}: {
  className?: string;
  placement?: "bottom" | "top";
}) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function switchTo(next: Locale) {
    setOpen(false);
    if (next === locale) return;
    startTransition(() => {
      // Keep the user on the equivalent page when switching (design.md §13).
      router.replace(
        // @ts-expect-error -- next-intl typed routing accepts the current pathname
        { pathname, params },
        { locale: next },
      );
    });
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Language"
        data-pending={isPending ? "" : undefined}
        className="inline-flex items-center gap-1.5 rounded-full border border-border/60 px-3 py-1.5 text-sm font-medium transition-colors hover:border-brand hover:text-brand"
      >
        <Icon name="globe" size={15} />
        <span>{localeLabels[locale]}</span>
        <Icon
          name="arrow-right"
          size={12}
          className={`transition-transform ${open ? "-rotate-90" : "rotate-90"}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className={`absolute right-0 z-50 min-w-[9.5rem] rounded-xl border border-border bg-white p-1.5 shadow-soft ${
            placement === "top" ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          {routing.locales.map((loc) => (
            <li key={loc}>
              <button
                type="button"
                role="option"
                aria-selected={loc === locale}
                onClick={() => switchTo(loc)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  loc === locale
                    ? "bg-brand/8 text-brand font-semibold"
                    : "text-ink hover:bg-soft-gray"
                }`}
              >
                <span className="w-8 text-left text-xs font-semibold text-muted">
                  {localeLabels[loc]}
                </span>
                <span className="flex-1 text-left">{fullLabels[loc]}</span>
                {loc === locale && <Icon name="check" size={15} className="text-brand" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
