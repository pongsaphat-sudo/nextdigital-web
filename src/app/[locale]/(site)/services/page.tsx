import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/sections/PageHero";
import { Section, SectionHeading } from "@/components/ui/Section";
import { CtaBand } from "@/components/sections/CtaBand";
import { ServiceCard } from "@/components/cards";
import { Icon } from "@/components/ui/Icon";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd, FaqJsonLd } from "@/components/JsonLd";
import { services } from "@/lib/data";
import { siteConfig } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildMetadata(locale, "services", "/services");
}

const steps = ["step1", "step2", "step3", "step4"] as const;
const faqs = ["q1", "q2", "q3", "q4"] as const;

export default async function ServicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("services");
  const tn = await getTranslations("nav");

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: tn("home"), url: `${siteConfig.url}/${locale}` },
          { name: tn("services"), url: `${siteConfig.url}/${locale}/services` },
        ]}
      />
      <FaqJsonLd items={faqs.map((q) => ({ q: t(`faq.${q}.q`), a: t(`faq.${q}.a`) }))} />

      <PageHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        subtitle={t("hero.subtitle")}
      />

      {/* All service cards */}
      <Section>
        <RevealGroup className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s) => (
            <RevealItem key={s.key} className="h-full">
              <ServiceCard serviceKey={s.key} icon={s.icon} showSuitable />
            </RevealItem>
          ))}
        </RevealGroup>
      </Section>

      {/* Process */}
      <Section muted>
        <Reveal>
          <SectionHeading title={t("processTitle")} align="center" className="mb-12" />
        </Reveal>
        <RevealGroup className="grid gap-6 md:grid-cols-4">
          {steps.map((step, i) => (
            <RevealItem key={step} className="relative text-center">
              <span className="mx-auto grid place-items-center w-14 h-14 rounded-full bg-brand text-white text-lg font-bold">
                {i + 1}
              </span>
              <h3 className="mt-4 font-bold text-ink">{t(`process.${step}.title`)}</h3>
              <p className="mt-2 text-sm text-muted leading-relaxed">
                {t(`process.${step}.desc`)}
              </p>
            </RevealItem>
          ))}
        </RevealGroup>
      </Section>

      {/* FAQ */}
      <Section>
        <SectionHeading title={t("faqTitle")} className="mb-8" />
        <div className="max-w-3xl space-y-3">
          {faqs.map((q) => (
            <details
              key={q}
              className="group rounded-card border border-border bg-white p-5 open:shadow-card transition-shadow"
            >
              <summary className="flex cursor-pointer items-center justify-between gap-4 font-semibold text-ink list-none">
                {t(`faq.${q}.q`)}
                <Icon
                  name="arrow-right"
                  size={18}
                  className="text-brand shrink-0 transition-transform group-open:rotate-90"
                />
              </summary>
              <p className="mt-3 text-sm text-muted leading-relaxed">{t(`faq.${q}.a`)}</p>
            </details>
          ))}
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
