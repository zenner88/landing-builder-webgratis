import { NextResponse } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    userId: session.userId,
    superadmin: session.superadmin,
    displayName: session.displayName,
    email: session.email,
    groupName: session.groupName,
    permissions: session.permissions,
  });
}
