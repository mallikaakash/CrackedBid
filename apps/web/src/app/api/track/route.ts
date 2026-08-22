import { NextRequest, NextResponse } from "next/server";
import { bumpClick, bumpVisitor, getClicks, getVisitors, statsLive } from "@/lib/stats";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET  /api/track?handles=alice,bob  -> { visitors, clicks: { alice: 12, ... }, live }
 * POST /api/track { type: "visit" }   -> { visitors }
 * POST /api/track { type: "click", handle } -> { handle, clicks }
 */
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("handles") ?? "";
  const handles = raw.split(",").map((s) => s.trim()).filter(Boolean);
  const [visitors, clicks] = await Promise.all([getVisitors(), getClicks(handles)]);
  return NextResponse.json({ visitors, clicks, live: statsLive });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { type?: string; handle?: string };

  if (body.type === "visit") {
    const visitors = await bumpVisitor();
    return NextResponse.json({ visitors });
  }
  if (body.type === "click" && body.handle) {
    const clicks = await bumpClick(body.handle);
    return NextResponse.json({ handle: body.handle, clicks });
  }
  return NextResponse.json({ error: "bad request" }, { status: 400 });
}
