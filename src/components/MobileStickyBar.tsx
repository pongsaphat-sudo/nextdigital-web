import { useTranslations } from "next-intl";
import { siteConfig } from "@/lib/site";
import { Icon } from "./ui/Icon";

// Mobile sticky bottom bar (design.md §11, §21) — LINE + call.
export function MobileStickyBar() {
  const t = useTranslations("common");
  return (
    <div className="md:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 border-t border-light-gray bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <a
        href={siteConfig.lineUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 py-3.5 text-sm font-semibold text-[#06C755]"
      >
        <Icon name="chat" size={20} />
        {t("contactViaLine")}
      </a>
      <a
        href={`tel:${siteConfig.mobilePhone}`}
        className="flex items-center justify-center gap-2 py-3.5 text-sm font-semibold text-white bg-brand"
      >
        <Icon name="phone" size={19} />
        {t("callNow")}
      </a>
    </div>
  );
}
