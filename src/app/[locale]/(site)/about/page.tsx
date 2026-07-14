import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/sections/PageHero";
import { Section, SectionHeading } from "@/components/ui/Section";
import { CtaBand } from "@/components/sections/CtaBand";
import { ServiceCard } from "@/components/cards";
import { Icon } from "@/components/ui/Icon";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import { services, industries } from "@/lib/data";
import { siteConfig } from "@/lib/site";
import { RevealGroup, RevealItem } from "@/components/motion/Reveal";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildMetadata(locale, "about", "/about");
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const tn = await getTranslations("nav");
  const tn2 = await getTranslations("network");

  const blocks = [
    { icon: "users", title: t("roleTitle"), body: t("roleBody") },
    { icon: "check", title: t("trustTitle"), body: t("trustBody") },
    { icon: "trending-up", title: t("techTitle"), body: t("techBody") },
  ];

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: tn("home"), url: `${siteConfig.url}/${locale}` },
          { name: tn("about"), url: `${siteConfig.url}/${locale}/about` },
        ]}
      />
      <PageHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        subtitle={t("hero.subtitle")}
      />

      {/* Intro */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14 items-center">
          <div className="relative mx-auto w-full max-w-md aspect-[4/5] rounded-card overflow-hidden bg-ink">
            <div className="absolute inset-0 bg-gradient-to-br from-brand/40 via-ink to-accent-2/20" />
            <div className="absolute inset-0 grid place-items-center">
              <span className="w-24 h-24 bg-gradient-to-br from-brand to-accent-2 opacity-90 [clip-path:polygon(50%_0%,100%_38%,82%_100%,18%_100%,0%_38%)]" />
            </div>
          </div>
          <div>
            <p className="text-lg text-dark-gray leading-relaxed">{t("intro")}</p>
            <p className="mt-6 rounded-card border-l-2 border-brand bg-section p-5 text-muted italic">
              {t("ctaBody")}
            </p>
          </div>
        </div>
      </Section>

      {/* Credential blocks */}
      <Section muted>
        <RevealGroup className="grid gap-6 md:grid-cols-3">
          {blocks.map((b) => (
            <RevealItem key={b.title} className="rounded-card border border-border bg-white p-6">
              <span className="grid place-items-center w-12 h-12 rounded-xl bg-brand/8 text-brand mb-4">
                <Icon name={b.icon} size={24} />
              </span>
              <h3 className="text-lg font-bold text-ink">{b.title}</h3>
              <p className="mt-2 text-sm text-muted leading-relaxed">{b.body}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </Section>

      {/* Services summary */}
      <Section>
        <SectionHeading title={t("servicesTitle")} className="mb-10" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {services.slice(0, 4).map((s) => (
            <ServiceCard key={s.key} serviceKey={s.key} icon={s.icon} />
          ))}
        </div>
      </Section>

      {/* Industries summary */}
      <Section muted>
        <SectionHeading title={t("industriesTitle")} align="center" className="mb-8" />
        <div className="flex flex-wrap justify-center gap-2.5 max-w-4xl mx-auto">
          {industries.map((industry) => (
            <span
              key={industry}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-4 py-2 text-sm text-dark-gray"
            >
              <Icon name="check" size={14} className="text-brand" />
              {tn2(`industries.${industry}`)}
            </span>
          ))}
        </div>
      </Section>

      <CtaBand title={t("ctaTitle")} />
    </>
  );
}
