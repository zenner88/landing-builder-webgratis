import { getCurrentSession } from "@/backend/utils/auth";
import { getTemplates } from "@/backend/modules/pages/pages.service";
import { TemplatesClient } from "./templates-client";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const session = await getCurrentSession();
  const templates = (await getTemplates()).map((t) => ({
    ...t,
    updatedAt: t.updatedAt instanceof Date ? t.updatedAt.toISOString() : t.updatedAt,
  }));
  return <TemplatesClient templates={templates} isSuperadmin={session?.superadmin ?? false} />;
}
