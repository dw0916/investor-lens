import { NextRequest, NextResponse } from "next/server";
import { r2Put } from "@/lib/cloudflare";
import { d1Exec } from "@/lib/cloudflare";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const sessionId = formData.get("sessionId") as string | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const MAX_SIZE = 10 * 1024 * 1024; // 10MB
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "File too large (max 10MB)" }, { status: 413 });
  }

  const ext = file.name.split(".").pop() ?? "bin";
  const key = `uploads/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const buffer = await file.arrayBuffer();
  await r2Put(key, buffer, file.type || "application/octet-stream");

  try {
    await d1Exec(
      "INSERT INTO uploads (session_id, filename, r2_key, size) VALUES (?, ?, ?, ?)",
      [sessionId ?? null, file.name, key, file.size]
    );
  } catch {
    // Non-critical
  }

  return NextResponse.json({ key, filename: file.name, size: file.size });
}
