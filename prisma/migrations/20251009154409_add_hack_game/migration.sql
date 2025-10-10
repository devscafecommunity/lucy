/*
  Warnings:

  - You are about to drop the column `enableEconomy` on the `guild_configs` table. All the data in the column will be lost.
  - You are about to drop the column `enableModeration` on the `guild_configs` table. All the data in the column will be lost.
  - You are about to drop the column `deleteAt` on the `temp_messages` table. All the data in the column will be lost.
  - You are about to drop the column `guildId` on the `temp_messages` table. All the data in the column will be lost.
  - You are about to drop the column `lastXp` on the `user_levels` table. All the data in the column will be lost.
  - Added the required column `deleteAfter` to the `temp_messages` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "economy" ALTER COLUMN "coins" SET DEFAULT 100;

-- AlterTable
ALTER TABLE "guild_configs" DROP COLUMN "enableEconomy",
DROP COLUMN "enableModeration";

-- AlterTable
ALTER TABLE "temp_messages" DROP COLUMN "deleteAt",
DROP COLUMN "guildId",
ADD COLUMN     "deleteAfter" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "user_levels" DROP COLUMN "lastXp",
ADD COLUMN     "lastXP" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "hack_games" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "guildId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "data" TEXT,
    "success" BOOLEAN NOT NULL DEFAULT false,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hack_games_pkey" PRIMARY KEY ("id")
);
