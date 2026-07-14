import { NextResponse } from "next/server";
import { leadSchema } from "@/lib/schema";

export const runtime = "nodejs";

// --- Simple in-memory rate limiter (per IP). For production behind multiple
// instances, swap for a shared store (e.g. Upstash). PRD §11. ---
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || now > entry.resetAt) {
    hits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}

async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  // If Turnstile isn't configured, skip verification (dev / pre-launch).
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret, response: token, remoteip: ip }),
      },
    );
    const data = (await res.json()) as { success: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

async function forwardLead(payload: unknown): Promise<void> {
  const webhook = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (!webhook) {
    // No sink configured — log server-side so leads aren't silently lost in dev.
    console.info("[lead] received (no webhook configured):", payload);
    return;
  }
  await fetch(webhook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (rateLimited(ip)) {
    return NextResponse.json(
      { ok: false, error: "rate_limited" },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "validation", issues: parsed.error.flatten() },
      { status: 422 },
    );
  }

  const data = parsed.data;

  // Honeypot — silently accept to not tip off bots.
  if (data.website) {
    return NextResponse.json({ ok: true });
  }

  const turnstileOk = await verifyTurnstile(data.turnstileToken ?? "", ip);
  if (!turnstileOk) {
    return NextResponse.json(
      { ok: false, error: "turnstile" },
      { status: 403 },
    );
  }

  const { turnstileToken: _t, website: _w, ...lead } = data;
  void _t;
  void _w;

  try {
    await forwardLead({
      ...lead,
      createdAt: new Date().toISOString(),
      ip,
    });
  } catch (err) {
    console.error("[lead] forward failed:", err);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
