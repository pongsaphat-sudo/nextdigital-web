import { useTranslations } from "next-intl";
import { siteConfig } from "@/lib/site";
import { Icon } from "./ui/Icon";

// Desktop floating stack (design.md §11) — LINE, phone, email.
export function FloatingCTA() {
  const t = useTranslations("common");
  const items = [
    {
      href: siteConfig.lineUrl,
      icon: "chat",
      label: t("contactViaLine"),
      className: "bg-[#06C755] text-white",
      external: true,
    },
    {
      href: `tel:${siteConfig.mobilePhone}`,
      icon: "phone",
      label: t("callNow"),
      className: "bg-ink text-white",
      external: false,
    },
    {
      href: `mailto:${siteConfig.email}`,
      icon: "mail",
      label: t("email"),
      className: "bg-white text-ink border border-border",
      external: false,
    },
  ];

  return (
    <div className="hidden md:flex fixed right-5 bottom-6 z-40 flex-col gap-3">
      {items.map((item) => (
        <a
          key={item.icon}
          href={item.href}
          {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          aria-label={item.label}
          title={item.label}
          className={`grid place-items-center w-12 h-12 rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.16)] transition-transform hover:scale-105 ${item.className}`}
        >
          <Icon name={item.icon} size={22} />
        </a>
      ))}
    </div>
  );
}
