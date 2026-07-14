import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { navItems, siteConfig } from "@/lib/site";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Icon } from "./ui/Icon";

const socials: { key: keyof typeof siteConfig.social; icon: string }[] = [
  { key: "facebook", icon: "facebook" },
  { key: "instagram", icon: "instagram" },
  { key: "youtube", icon: "youtube" },
  { key: "linkedin", icon: "linkedin" },
];

export function Footer() {
  const t = useTranslations();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink text-white/80">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand + disclaimer */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 shrink-0 bg-gradient-to-br from-brand to-accent-2 [clip-path:polygon(50%_0%,100%_38%,82%_100%,18%_100%,0%_38%)]" />
              <span className="block text-base font-bold text-white">{siteConfig.name}</span>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-white/70 max-w-sm">
              {t("footer.tagline")}
            </p>
            <div className="mt-6 flex gap-3">
              {socials.map((s) => (
                <a
                  key={s.key}
                  href={siteConfig.social[s.key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.key}
                  className="grid place-items-center w-9 h-9 rounded-full border border-white/20 text-white/80 hover:bg-white hover:text-ink transition-colors"
                >
                  <Icon name={s.icon} size={17} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              {t("footer.quickLinks")}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {navItems.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} className="text-white/70 hover:text-white transition-colors">
                    {t(`nav.${item.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="md:col-span-4">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              {t("footer.contactTitle")}
            </h3>
            <ul className="space-y-3 text-sm text-white/70">
              <li className="flex gap-3">
                <Icon name="phone" size={17} className="mt-0.5 shrink-0 text-white/50" />
                <a href={`tel:${siteConfig.mobilePhone}`} className="hover:text-white">
                  {siteConfig.mobilePhoneDisplay}
                </a>
              </li>
              <li className="flex gap-3">
                <Icon name="mail" size={17} className="mt-0.5 shrink-0 text-white/50" />
                <a href={`mailto:${siteConfig.email}`} className="hover:text-white break-all">
                  {siteConfig.email}
                </a>
              </li>
              <li className="flex gap-3">
                <Icon name="map-pin" size={17} className="mt-0.5 shrink-0 text-white/50" />
                <span>{siteConfig.address.full}</span>
              </li>
            </ul>
            <div className="mt-5">
              <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">
                {t("footer.languageTitle")}
              </h3>
              <LanguageSwitcher className="text-white/70" placement="top" />
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-12 pt-8 border-t border-white/10">
          <p className="text-xs leading-relaxed text-white/50 max-w-4xl">
            {t("footer.disclaimer")}
          </p>
          <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-white/50">
            <p>
              © {year} {siteConfig.name}. {t("footer.rights")}
            </p>
            <div className="flex gap-5">
              <Link href="/privacy-policy" className="hover:text-white">
                {t("footer.privacy")}
              </Link>
              <Link href="/terms-of-use" className="hover:text-white">
                {t("footer.terms")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
