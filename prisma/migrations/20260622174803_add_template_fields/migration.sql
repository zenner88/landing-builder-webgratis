-- AlterTable
ALTER TABLE "Page" ADD COLUMN     "description" TEXT,
ADD COLUMN     "isTemplate" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "thumbnail" TEXT;

-- CreateIndex
CREATE INDEX "Page_isTemplate_idx" ON "Page"("isTemplate");
