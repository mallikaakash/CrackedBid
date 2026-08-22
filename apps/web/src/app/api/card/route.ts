import { NextRequest, NextResponse } from "next/server";
import { fetchGithubCard } from "@/lib/github";
import type { HackerCard } from "@/lib/types";

export const runtime = "nodejs";

/**
 * GET /api/card?handle=alice&x=alice_x
 * Builds a hacker card from public GitHub activity (metrics + 30d activity).
 * If GROQ_API_KEY is set, Groq rewrites the one-line summary into a punchier
 * narrative; otherwise a deterministic summary is used.
 */
export async function GET(req: NextRequest) {
  const handle = req.nextUrl.searchParams.get("handle")?.trim();
  const xHandle = req.nextUrl.searchParams.get("x")?.trim() || undefined;
  if (!handle) return NextResponse.json({ error: "Missing ?handle" }, { status: 400 });

  const result = await fetchGithubCard(handle, xHandle).catch((e) => ({
    ok: false as const,
    status: 502,
    message: e instanceof Error ? e.message : "GitHub fetch failed",
  }));

  if (!result.ok) return NextResponse.json({ error: result.message }, { status: result.status });

  let card = result.card;
  if (process.env.GROQ_API_KEY) {
    try {
      card = { ...card, summary: await groqSummary(card), source: "github+ai" };
    } catch {
      // fall back to the deterministic summary — never fail the card on the LLM
    }
  }

  return NextResponse.json({ card }, { headers: { "Cache-Control": "public, max-age=300" } });
}

async function groqSummary(card: HackerCard): Promise<string> {
  const { default: Groq } = await import("groq-sdk");
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  const evidence = {
    handle: card.handle,
    name: card.name,
    bio: card.bio,
    tags: card.tags,
    metrics: card.metrics.map((m) => `${m.label}: ${m.value}`),
    stats: card.stats,
  };

  const completion = await groq.chat.completions.create({
    model: process.env.CARD_MODEL || "llama-3.3-70b-versatile",
    temperature: 0.7,
    max_tokens: 120,
    messages: [
      {
        role: "system",
        content:
          "You write one-line hacker cards for a competitive leaderboard. Given evidence from a " +
          "developer's public GitHub, write ONE punchy sentence (max 22 words) on what they build and " +
          "are known for. Be concrete and specific to the evidence — never invent facts, no numeric " +
          "'score', no emoji, no hype filler. Return only the sentence.",
      },
      { role: "user", content: `Evidence:\n${JSON.stringify(evidence, null, 2)}` },
    ],
  });

  const text = completion.choices?.[0]?.message?.content?.trim();
  return text || card.summary;
}
