import { NextResponse } from "next/server";

// Phase 5: Streaming spoiler-free movie chat endpoint.
export async function POST() {
  return NextResponse.json(
    { error: "Sohbet servisi henüz aktif değil." },
    { status: 501 }
  );
}
