import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/sections/PageHero";
import { Section, SectionHeading } from "@/components/ui/Section";
import { LeadForm } from "@/components/forms/LeadForm";
import { Icon } from "@/components/ui/Icon";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import { siteConfig } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildMetadata(locale, "contact", "/contact");
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("contact");
  const tc = await getTranslations("common");
  const tn = await getTranslations("nav");

  const mapQuery = encodeURIComponent(siteConfig.address.full);

  const infoRows = [
    { label: t("labels.name"), value: siteConfig.name },
    { label: t("labels.email"), value: siteConfig.email, href: `mailto:${siteConfig.email}` },
    { label: t("labels.mobile"), value: siteConfig.mobilePhoneDisplay, href: `tel:${siteConfig.mobilePhone}` },
    { label: t("labels.website"), value: "nextdigital.co.th", href: siteConfig.url },
    { label: t("labels.address"), value: siteConfig.address.full },
  ];

  const quick = [
    { icon: "chat", label: tc("contactViaLine"), href: siteConfig.lineUrl, cls: "bg-[#06C755] text-white", external: true },
    { icon: "phone", label: tc("callNow"), href: `tel:${siteConfig.mobilePhone}`, cls: "bg-ink text-white", external: false },
    { icon: "mail", label: tc("email"), href: `mailto:${siteConfig.email}`, cls: "bg-white text-ink border border-border", external: false },
  ];

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: tn("home"), url: `${siteConfig.url}/${locale}` },
          { name: tn("contact"), url: `${siteConfig.url}/${locale}/contact` },
        ]}
      />
      <PageHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        subtitle={t("hero.subtitle")}
      />

      <Section>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14 items-start">
          {/* Left: info + methods */}
          <div>
            <SectionHeading title={t("infoTitle")} />
            <dl className="mt-6 rounded-card border border-border bg-white divide-y divide-soft-gray">
              {infoRows.map((row) => (
                <div key={row.label} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 p-4">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted sm:w-32 shrink-0">
                    {row.label}
                  </dt>
                  <dd className="text-sm text-ink">
                    {row.href ? (
                      <a href={row.href} className="hover:text-brand break-words">
                        {row.value}
                      </a>
                    ) : (
                      row.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            <h3 className="mt-8 text-sm font-semibold uppercase tracking-wide text-muted">
              {t("methodsTitle")}
            </h3>
            <div className="mt-3 flex flex-wrap gap-3">
              {quick.map((q) => (
                <a
                  key={q.icon}
                  href={q.href}
                  {...(q.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 ${q.cls}`}
                >
                  <Icon name={q.icon} size={18} />
                  {q.label}
                </a>
              ))}
            </div>

            {/* Map */}
            <div className="mt-8">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted mb-3">
                {t("mapTitle")}
              </h3>
              <div className="overflow-hidden rounded-card border border-border aspect-[16/10]">
                <iframe
                  title={t("mapTitle")}
                  src={`https://maps.google.com/maps?q=${mapQuery}&output=embed`}
                  className="w-full h-full"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>

          {/* Right: form */}
          <div>
            <SectionHeading title={t("formTitle")} className="mb-6" />
            <LeadForm />
          </div>
        </div>
      </Section>
    </>
  );
}
