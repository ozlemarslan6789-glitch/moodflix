import { NextResponse } from "next/server";

// Phase 3: Mood-based movie recommendations with TMDB verification.
export async function POST() {
  return NextResponse.json(
    { error: "Öneri servisi henüz aktif değil." },
    { status: 501 }
  );
}
