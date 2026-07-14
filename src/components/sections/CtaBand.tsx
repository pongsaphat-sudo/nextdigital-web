import { useTranslations } from "next-intl";
import { siteConfig } from "@/lib/site";
import { ButtonLink } from "@/components/ui/Button";

// Final CTA band (design.md §9.6) — reused across pages.
export function CtaBand({
  title,
  subtitle,
  showForm = true,
}: {
  title?: string;
  subtitle?: string;
  showForm?: boolean;
}) {
  const t = useTranslations("common");
  return (
    <section className="bg-ink">
      <div className="container-page py-16 md:py-20 text-center">
        <h2 className="text-white text-3xl md:text-4xl font-bold leading-tight max-w-3xl mx-auto">
          {title ?? t("ctaTitle")}
        </h2>
        <p className="text-white/70 text-lg mt-4 max-w-2xl mx-auto leading-relaxed">
          {subtitle ?? t("ctaSubtitle")}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <ButtonLink href={siteConfig.lineUrl} external variant="line" size="lg">
            {t("contactViaLine")}
          </ButtonLink>
          <ButtonLink
            href={`tel:${siteConfig.mobilePhone}`}
            external
            variant="secondary"
            size="lg"
            className="!bg-transparent !text-white !border-white/40 hover:!bg-white hover:!text-ink"
          >
            {t("callNow")}
          </ButtonLink>
          {showForm && (
            <ButtonLink href="/contact" variant="primary" size="lg">
              {t("getInTouch")}
            </ButtonLink>
          )}
        </div>
      </div>
    </section>
  );
}
