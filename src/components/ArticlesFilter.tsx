"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArticleCard } from "@/components/cards";
import type { Article } from "@/lib/data";

export function ArticlesFilter({ articles }: { articles: Article[] }) {
  const t = useTranslations("articles");
  const [active, setActive] = useState("all");

  const categories = useMemo(() => {
    const present = Array.from(new Set(articles.map((a) => a.category)));
    return ["all", ...present];
  }, [articles]);

  const visible =
    active === "all" ? articles : articles.filter((a) => a.category === active);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setActive(c)}
            className={`rounded-full px-4 py-2 text-sm font-medium border transition-colors ${
              active === c
                ? "bg-brand text-white border-brand"
                : "bg-white text-dark-gray border-border hover:border-ink"
            }`}
          >
            {t(`categories.${c}`)}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((a) => (
          <ArticleCard key={a.slug} article={a} />
        ))}
      </div>
    </div>
  );
}
