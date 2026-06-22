import { NextResponse } from "next/server";
import * as pagesRepository from "@/backend/modules/pages/pages.repository";

export async function GET() {
  const [total, published, draft, recentPages] = await Promise.all([
    pagesRepository.countPages(),
    pagesRepository.countPublishedPages(),
    pagesRepository.countDraftPages(),
    pagesRepository.findRecentPages(3),
  ]);

  return NextResponse.json({ total, published, draft, recentPages });
}
