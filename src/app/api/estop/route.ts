import { NextResponse } from "next/server";
import { mockDeviceStore } from "@/lib/heater/mock-device-store";

export const runtime = "nodejs";

export async function POST() {
  return NextResponse.json(mockDeviceStore.emergencyStop());
}
