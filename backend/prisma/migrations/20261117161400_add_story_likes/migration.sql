-- AlterTable
ALTER TABLE "Like" ADD COLUMN "storyId" TEXT;

-- A like must target exactly one post, comment, or story.
ALTER TABLE "Like" DROP CONSTRAINT "Like_exactly_one_target_check";
ALTER TABLE "Like" ADD CONSTRAINT "Like_exactly_one_target_check"
CHECK (
    ("postId" IS NOT NULL AND "commentId" IS NULL AND "storyId" IS NULL) OR
    ("postId" IS NULL AND "commentId" IS NOT NULL AND "storyId" IS NULL) OR
    ("postId" IS NULL AND "commentId" IS NULL AND "storyId" IS NOT NULL)
);

-- CreateIndex
CREATE UNIQUE INDEX "Like_userId_storyId_key" ON "Like"("userId", "storyId");

-- AddForeignKey
ALTER TABLE "Like" ADD CONSTRAINT "Like_storyId_fkey"
FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;
