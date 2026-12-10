ALTER TABLE "Post"
ADD COLUMN "imageUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "videoUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

UPDATE "Post"
SET "imageUrls" = ARRAY["imageUrl"]
WHERE "imageUrl" IS NOT NULL;

UPDATE "Post"
SET "videoUrls" = ARRAY["videoUrl"]
WHERE "videoUrl" IS NOT NULL;
