import { NextRequest, NextResponse } from "next/server";
import { mockDeviceStore } from "@/lib/heater/mock-device-store";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as
    | { setpointF?: number }
    | null;

  if (!body || typeof body.setpointF !== "number" || Number.isNaN(body.setpointF)) {
    return NextResponse.json(
      { error: "A numeric setpointF is required." },
      { status: 400 },
    );
  }

  return NextResponse.json(mockDeviceStore.setSetpoint(body.setpointF));
}
