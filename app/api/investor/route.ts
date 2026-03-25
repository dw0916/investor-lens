import { NextRequest, NextResponse } from "next/server";
import { summarizeInvestor } from "@/lib/gemini";
import { d1Query, d1Exec } from "@/lib/cloudflare";

export async function POST(req: NextRequest) {
  const { query, lang = "en" } = await req.json();
  if (!query?.trim()) {
    return NextResponse.json({ error: "Query required" }, { status: 400 });
  }

  const name = query.trim();
  const cacheKey = `${name}::${lang}`;

  // D1 cache (1 day TTL)
  try {
    type Row = { result_json: string };
    const cached = await d1Query<Row>(
      "SELECT result_json FROM investor_searches WHERE query = ? AND datetime(created_at) > datetime('now', '-1 day') ORDER BY id DESC LIMIT 1",
      [cacheKey]
    );
    if (cached.length > 0) {
      return NextResponse.json({ ...JSON.parse(cached[0].result_json), cached: true });
    }
  } catch { /* cache miss */ }

  try {
    const summary = await summarizeInvestor(name, lang as "en" | "ko");

    try {
      await d1Exec(
        "INSERT INTO investor_searches (query, result_json) VALUES (?, ?)",
        [cacheKey, JSON.stringify(summary)]
      );
    } catch { /* non-critical */ }

    return NextResponse.json(summary);
  } catch (err) {
    console.error("Investor search error:", err);
    return NextResponse.json({ error: "Failed to fetch investor data" }, { status: 500 });
  }
}
