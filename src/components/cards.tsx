import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { Article, CaseStudy, ServiceKey } from "@/lib/data";
import { Icon } from "./ui/Icon";
import { TiltCard } from "./motion/TiltCard";

function GlyphBadge({ icon }: { icon: string }) {
  return (
    <span className="grid place-items-center w-12 h-12 rounded-xl bg-brand/8 text-brand [clip-path:polygon(50%_0%,100%_38%,82%_100%,18%_100%,0%_38%)]">
      <Icon name={icon} size={22} />
    </span>
  );
}

export function CaseStudyCard({ caseStudy }: { caseStudy: CaseStudy }) {
  const t = useTranslations("portfolio");
  const tn = useTranslations("network");
  const locale = useLocale() as Locale;

  return (
    <TiltCard className="group h-full rounded-card" max={6}>
      <article className="flex h-full flex-col overflow-hidden rounded-card bg-white border border-border p-6 transition-shadow duration-200 hover:shadow-soft">
        <div className="flex items-center justify-between">
          <GlyphBadge icon={caseStudy.icon} />
          <span className="rounded-full border border-border px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
            {t("example")}
          </span>
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-brand">
          {tn(`industries.${caseStudy.industry}`)}
        </p>
        <h3 className="mt-1.5 text-lg font-bold text-ink leading-snug">
          {caseStudy.title[locale]}
        </h3>
        <p className="mt-2 text-sm text-muted leading-relaxed flex-1">
          {caseStudy.summary[locale]}
        </p>
      </article>
    </TiltCard>
  );
}

export function ServiceCard({
  serviceKey,
  icon,
  href = "/services",
  showSuitable = false,
}: {
  serviceKey: ServiceKey;
  icon: string;
  href?: string;
  showSuitable?: boolean;
}) {
  const t = useTranslations("services");
  const tc = useTranslations("common");
  return (
    <TiltCard className="group h-full rounded-card" max={7}>
      <Link
        href={href}
        className="flex h-full flex-col rounded-card bg-white border border-border p-6 transition-colors duration-200 hover:border-brand hover:shadow-card"
      >
        <span className="grid place-items-center w-12 h-12 rounded-xl bg-brand/8 text-brand mb-4 transition-colors group-hover:bg-brand group-hover:text-white">
          <Icon name={icon} size={24} />
        </span>
        <h3 className="text-lg font-bold text-ink">{t(`items.${serviceKey}.title`)}</h3>
        <p className="mt-2 text-sm text-muted leading-relaxed flex-1">
          {t(`items.${serviceKey}.desc`)}
        </p>
        {showSuitable && (
          <p className="mt-3 text-xs text-muted">
            <span className="font-semibold text-dark-gray">{t("suitableFor")}:</span>{" "}
            {t(`items.${serviceKey}.suitableFor`)}
          </p>
        )}
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand group-hover:gap-2.5 transition-all">
          {tc("getInTouch")}
          <Icon name="arrow-right" size={16} />
        </span>
      </Link>
    </TiltCard>
  );
}

export function ArticleCard({ article }: { article: Article }) {
  const t = useTranslations("articles");
  const tc = useTranslations("common");
  const locale = useLocale() as Locale;
  const date = new Date(article.publishedAt).toLocaleDateString(
    locale === "zh" ? "zh-CN" : locale === "th" ? "th-TH" : "en-GB",
    { day: "numeric", month: "short", year: "numeric" },
  );

  return (
    <article className="group flex flex-col overflow-hidden rounded-card bg-white border border-border p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-soft">
      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="font-semibold text-brand uppercase tracking-wide">
          {t(`categories.${article.category}`)}
        </span>
        <span>{date}</span>
      </div>
      <h3 className="mt-3 text-lg font-bold text-ink leading-snug">
        {article.title[locale]}
      </h3>
      <p className="mt-2 text-sm text-muted leading-relaxed line-clamp-2 flex-1">
        {article.excerpt[locale]}
      </p>
      <Link
        href="/articles"
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:gap-2.5 transition-all"
      >
        {tc("readMore")}
        <Icon name="arrow-right" size={16} />
      </Link>
    </article>
  );
}
