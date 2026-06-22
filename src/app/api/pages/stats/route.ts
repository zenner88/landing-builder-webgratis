import { NextResponse } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";
import { getPageStats } from "@/backend/modules/pages/pages.service";

export async function GET() {
  const session = await getCurrentSession();
  const userId = session?.superadmin ? undefined : session?.userId;
  const stats = await getPageStats(userId);
  return NextResponse.json(stats);
}
