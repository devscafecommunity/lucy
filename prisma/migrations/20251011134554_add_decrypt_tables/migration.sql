-- CreateTable
CREATE TABLE "decrypt_challenges" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "guildId" TEXT NOT NULL,
    "original" TEXT NOT NULL,
    "encrypted" TEXT NOT NULL,
    "cipher" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "decrypt_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "decrypt_stats" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "guildId" TEXT NOT NULL,
    "solved" INTEGER NOT NULL DEFAULT 0,
    "attempted" INTEGER NOT NULL DEFAULT 0,
    "streak" INTEGER NOT NULL DEFAULT 0,
    "bestTime" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "decrypt_stats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "decrypt_challenges_userId_guildId_key" ON "decrypt_challenges"("userId", "guildId");

-- CreateIndex
CREATE UNIQUE INDEX "decrypt_stats_userId_guildId_key" ON "decrypt_stats"("userId", "guildId");
