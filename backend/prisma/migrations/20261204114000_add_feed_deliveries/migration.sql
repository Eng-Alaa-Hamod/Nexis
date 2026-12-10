CREATE TABLE "FeedDelivery" (
    "userId" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "deliveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeedDelivery_pkey" PRIMARY KEY ("userId", "postId")
);

CREATE INDEX "FeedDelivery_postId_userId_idx" ON "FeedDelivery"("postId", "userId");

ALTER TABLE "FeedDelivery"
ADD CONSTRAINT "FeedDelivery_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FeedDelivery"
ADD CONSTRAINT "FeedDelivery_postId_fkey"
FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
