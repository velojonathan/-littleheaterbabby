import { NextRequest, NextResponse } from "next/server";
import { mockDeviceStore } from "@/lib/heater/mock-device-store";
import type { RunCommandBody } from "@/lib/heater/types";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as RunCommandBody | null;

  if (!body || typeof body.running !== "boolean") {
    return NextResponse.json(
      { error: "A boolean running flag is required." },
      { status: 400 },
    );
  }

  return NextResponse.json(mockDeviceStore.setRunning(body));
}
