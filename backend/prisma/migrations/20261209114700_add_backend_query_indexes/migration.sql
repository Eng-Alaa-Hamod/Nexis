CREATE INDEX "Post_authorId_createdAt_idx" ON "Post"("authorId", "createdAt");

CREATE INDEX "Comment_postId_parentId_createdAt_idx" ON "Comment"("postId", "parentId", "createdAt");
CREATE INDEX "Comment_parentId_createdAt_idx" ON "Comment"("parentId", "createdAt");

CREATE INDEX "Like_postId_createdAt_idx" ON "Like"("postId", "createdAt");
CREATE INDEX "Like_storyId_createdAt_idx" ON "Like"("storyId", "createdAt");
CREATE INDEX "Like_commentId_idx" ON "Like"("commentId");

CREATE INDEX "follow_followingId_status_createdAt_idx" ON "follow"("followingId", "status", "createdAt");
CREATE INDEX "follow_followerId_status_createdAt_idx" ON "follow"("followerId", "status", "createdAt");

CREATE INDEX "block_blockerId_createdAt_idx" ON "block"("blockerId", "createdAt");
CREATE INDEX "block_blockedId_blockerId_idx" ON "block"("blockedId", "blockerId");
