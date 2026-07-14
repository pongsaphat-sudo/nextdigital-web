import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { CtaBand } from "@/components/sections/CtaBand";
import { ArticlesFilter } from "@/components/ArticlesFilter";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import { articles } from "@/lib/data";
import { siteConfig } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildMetadata(locale, "articles", "/articles");
}

export default async function ArticlesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("articles");
  const tn = await getTranslations("nav");

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: tn("home"), url: `${siteConfig.url}/${locale}` },
          { name: tn("articles"), url: `${siteConfig.url}/${locale}/articles` },
        ]}
      />
      <PageHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        subtitle={t("hero.subtitle")}
      />

      <Section>
        <ArticlesFilter articles={articles} />
        <p className="mt-10 text-center text-sm text-muted">{t("comingSoon")}</p>
      </Section>

      <CtaBand showForm={false} />
    </>
  );
}
