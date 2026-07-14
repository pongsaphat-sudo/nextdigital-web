import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildMetadata(locale, "privacy", "/privacy-policy");
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal");

  return (
    <>
      <PageHero eyebrow={t("privacyUpdated")} title={t("privacyTitle")} />
      <Section>
        <div className="max-w-3xl text-dark-gray leading-relaxed whitespace-pre-line">
          {t("privacyBody")}
        </div>
      </Section>
    </>
  );
}
