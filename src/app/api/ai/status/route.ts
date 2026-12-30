import { NextResponse } from "next/server";
import { claudeEnabled } from "@/lib/ai/claude";

/** Lets the UI show whether AI suggestions come from Claude or the offline engine. */
export async function GET() {
  return NextResponse.json({ ai: claudeEnabled() ? "claude" : "local" });
}
