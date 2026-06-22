import { NextResponse } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";
import * as pagesRepository from "@/backend/modules/pages/pages.repository";

export async function GET() {
  const session = await getCurrentSession();
  const userId = session?.superadmin ? undefined : session?.userId;

  const [total, published, draft, recentPages] = await Promise.all([
    pagesRepository.countPages(userId),
    pagesRepository.countPublishedPages(userId),
    pagesRepository.countDraftPages(userId),
    pagesRepository.findRecentPages(3, userId),
  ]);

  return NextResponse.json({ total, published, draft, recentPages });
}
