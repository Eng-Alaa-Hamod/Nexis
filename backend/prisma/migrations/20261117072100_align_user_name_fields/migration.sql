-- DropIndex
DROP INDEX "User_username_key";

-- AlterTable
ALTER TABLE "User"
DROP COLUMN "name",
DROP COLUMN "username",
ADD COLUMN "firstName" TEXT NOT NULL,
ADD COLUMN "secondName" TEXT NOT NULL;
