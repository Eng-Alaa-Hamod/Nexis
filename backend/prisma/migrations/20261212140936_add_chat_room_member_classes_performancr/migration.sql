/*
  Warnings:

  - The primary key for the `ChatRoomMember` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `chatRoomId` on the `ChatRoomMember` table. All the data in the column will be lost.
  - The `role` column on the `ChatRoomMember` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `status` column on the `ChatRoomMember` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Added the required column `roomId` to the `ChatRoomMember` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ChatMemberRole" AS ENUM ('MEMBER', 'ADMIN');

-- CreateEnum
CREATE TYPE "ChatMemberStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'REMOVED');

-- AlterTable
ALTER TABLE "ChatRoomMember" DROP CONSTRAINT "ChatRoomMember_pkey",
DROP COLUMN "chatRoomId",
ADD COLUMN     "roomId" TEXT NOT NULL,
DROP COLUMN "role",
ADD COLUMN     "role" "ChatMemberRole" NOT NULL DEFAULT 'MEMBER',
DROP COLUMN "status",
ADD COLUMN     "status" "ChatMemberStatus" NOT NULL DEFAULT 'PENDING',
ADD CONSTRAINT "ChatRoomMember_pkey" PRIMARY KEY ("userId", "roomId");

-- CreateIndex
CREATE INDEX "ChatRoomMember_roomId_status_idx" ON "ChatRoomMember"("roomId", "status");

-- CreateIndex
CREATE INDEX "ChatRoomMember_userId_status_idx" ON "ChatRoomMember"("userId", "status");

-- AddForeignKey
ALTER TABLE "ChatRoomMember" ADD CONSTRAINT "ChatRoomMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatRoomMember" ADD CONSTRAINT "ChatRoomMember_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "ChatRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
