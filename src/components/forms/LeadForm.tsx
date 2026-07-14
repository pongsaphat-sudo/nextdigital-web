"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@/components/ui/Icon";
import type { ServiceKey } from "@/lib/data";

const serviceOptions: ServiceKey[] = ["web_app", "ai_solutions", "digital_marketing"];

const inputCls =
  "w-full rounded-sm border border-border bg-white px-4 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none transition-colors";
const labelCls = "block text-sm font-medium text-dark-gray mb-1.5";

function TurnstileWidget({ onToken }: { onToken: (token: string) => void }) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!siteKey || !ref.current) return;
    const id = "cf-turnstile-script";
    function render() {
      const ts = (window as unknown as { turnstile?: { render: (el: HTMLElement, o: object) => void } }).turnstile;
      if (ts && ref.current) {
        ts.render(ref.current, { sitekey: siteKey, callback: onToken });
      }
    }
    if (!document.getElementById(id)) {
      const s = document.createElement("script");
      s.id = id;
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = render;
      document.head.appendChild(s);
    } else {
      render();
    }
  }, [siteKey, onToken]);

  if (!siteKey) return null;
  return <div ref={ref} className="mt-2" />;
}

export function LeadForm() {
  const t = useTranslations("form");
  const ts = useTranslations("services");
  const locale = useLocale();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [turnstileToken, setTurnstileToken] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  // Capture UTM parameters for attribution. Stored in a ref since they're
  // only read at submit time and shouldn't trigger a re-render.
  const utm = useRef({ source: "", medium: "", campaign: "" });
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    utm.current = {
      source: p.get("utm_source") ?? "",
      medium: p.get("utm_medium") ?? "",
      campaign: p.get("utm_campaign") ?? "",
    };
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");
    setErrors({});

    const fd = new FormData(e.currentTarget);
    const payload: Record<string, unknown> = Object.fromEntries(fd.entries());
    payload.preferredLanguage = locale;
    payload.source = utm.current.source;
    payload.medium = utm.current.medium;
    payload.campaign = utm.current.campaign;
    payload.turnstileToken = turnstileToken;
    payload.consent = fd.get("consent") === "on";

    // Client-side validation for the essentials.
    const nextErrors: Record<string, boolean> = {};
    if (!String(payload.fullName ?? "").trim()) nextErrors.fullName = true;
    if (!/^[0-9+()\-\s]{6,20}$/.test(String(payload.phone ?? ""))) nextErrors.phone = true;
    if (payload.consent !== true) nextErrors.consent = true;
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      setStatus("idle");
      return;
    }

    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setStatus("success");
        formRef.current?.reset();
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-card border border-[#06C755]/30 bg-[#06C755]/5 p-8 text-center">
        <span className="mx-auto grid place-items-center w-14 h-14 rounded-full bg-[#06C755] text-white">
          <Icon name="check" size={28} />
        </span>
        <h3 className="mt-4 text-xl font-bold text-ink">{t("successTitle")}</h3>
        <p className="mt-2 text-muted">{t("successBody")}</p>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="rounded-card border border-border bg-white p-6 md:p-8 shadow-card"
      noValidate
    >
      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {/* Service of interest */}
      <fieldset className="mb-5">
        <legend className={labelCls}>{t("labels.serviceInterest")}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {serviceOptions.map((opt, i) => (
            <label
              key={opt}
              className="cursor-pointer rounded-sm border border-border px-3 py-2.5 text-center text-sm font-medium text-dark-gray has-[:checked]:border-brand has-[:checked]:bg-brand/5 has-[:checked]:text-brand transition-colors"
            >
              <input
                type="radio"
                name="serviceInterest"
                value={opt}
                defaultChecked={i === 0}
                className="sr-only"
              />
              {ts(`items.${opt}.title`)}
            </label>
          ))}
          <label className="cursor-pointer rounded-sm border border-border px-3 py-2.5 text-center text-sm font-medium text-dark-gray has-[:checked]:border-brand has-[:checked]:bg-brand/5 has-[:checked]:text-brand transition-colors">
            <input type="radio" name="serviceInterest" value="other" className="sr-only" />
            {t("labels.otherService")}
          </label>
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelCls} htmlFor="fullName">
            {t("labels.fullName")} <span className="text-brand">*</span>
          </label>
          <input
            id="fullName"
            name="fullName"
            className={`${inputCls} ${errors.fullName ? "border-brand" : ""}`}
            placeholder={t("placeholders.fullName")}
            autoComplete="name"
          />
          {errors.fullName && (
            <p className="mt-1 text-xs text-brand">{t("errors.fullName")}</p>
          )}
        </div>

        <div>
          <label className={labelCls} htmlFor="phone">
            {t("labels.phone")} <span className="text-brand">*</span>
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            className={`${inputCls} ${errors.phone ? "border-brand" : ""}`}
            placeholder={t("placeholders.phone")}
            autoComplete="tel"
          />
          {errors.phone && <p className="mt-1 text-xs text-brand">{t("errors.phone")}</p>}
        </div>

        <div>
          <label className={labelCls} htmlFor="lineId">
            {t("labels.lineId")}{" "}
            <span className="text-muted font-normal">({t("optional")})</span>
          </label>
          <input
            id="lineId"
            name="lineId"
            className={inputCls}
            placeholder={t("placeholders.lineId")}
          />
        </div>

        <div>
          <label className={labelCls} htmlFor="email">
            {t("labels.email")}{" "}
            <span className="text-muted font-normal">({t("optional")})</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className={inputCls}
            placeholder={t("placeholders.email")}
            autoComplete="email"
          />
        </div>

        <div>
          <label className={labelCls} htmlFor="company">
            {t("labels.company")}{" "}
            <span className="text-muted font-normal">({t("optional")})</span>
          </label>
          <input
            id="company"
            name="company"
            className={inputCls}
            placeholder={t("placeholders.company")}
            autoComplete="organization"
          />
        </div>

        <div>
          <label className={labelCls} htmlFor="projectBudget">
            {t("labels.projectBudget")}{" "}
            <span className="text-muted font-normal">({t("optional")})</span>
          </label>
          <input
            id="projectBudget"
            name="projectBudget"
            type="number"
            min="0"
            className={inputCls}
            placeholder={t("placeholders.projectBudget")}
          />
        </div>

        <div className="sm:col-span-2">
          <label className={labelCls} htmlFor="timeline">
            {t("labels.timeline")}{" "}
            <span className="text-muted font-normal">({t("optional")})</span>
          </label>
          <input
            id="timeline"
            name="timeline"
            className={inputCls}
            placeholder={t("placeholders.timeline")}
          />
        </div>

        <div className="sm:col-span-2">
          <label className={labelCls} htmlFor="message">
            {t("labels.message")}
          </label>
          <textarea
            id="message"
            name="message"
            rows={4}
            className={`${inputCls} resize-y`}
            placeholder={t("placeholders.message")}
          />
        </div>
      </div>

      <label className="mt-5 flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          name="consent"
          className="mt-1 h-4 w-4 shrink-0 accent-brand"
        />
        <span className={`text-sm ${errors.consent ? "text-brand" : "text-muted"}`}>
          {t("labels.consent")} <span className="text-brand">*</span>
        </span>
      </label>

      <TurnstileWidget onToken={setTurnstileToken} />

      <button
        type="submit"
        disabled={status === "loading"}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand px-8 py-3.5 text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(64,100,255,0.25)] transition-all hover:bg-brand-deep disabled:opacity-60"
      >
        {status === "loading" ? t("submitting") : t("submit")}
        {status !== "loading" && <Icon name="arrow-right" size={18} />}
      </button>

      {status === "error" && (
        <div className="mt-4 rounded-sm border border-brand/30 bg-brand/5 p-4 text-center">
          <p className="text-sm font-semibold text-brand">{t("errorTitle")}</p>
          <p className="mt-1 text-sm text-muted">{t("errorBody")}</p>
        </div>
      )}
    </form>
  );
}
