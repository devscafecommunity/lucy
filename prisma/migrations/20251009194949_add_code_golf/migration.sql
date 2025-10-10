-- CreateTable
CREATE TABLE "code_golf" (
    "id" SERIAL NOT NULL,
    "guildId" TEXT NOT NULL,
    "challengerId" TEXT NOT NULL,
    "opponentId" TEXT NOT NULL,
    "problem" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "result" TEXT,
    "challengerSolution" TEXT,
    "challengerLength" INTEGER,
    "challengerSubmittedAt" TIMESTAMP(3),
    "opponentSolution" TEXT,
    "opponentLength" INTEGER,
    "opponentSubmittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "code_golf_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "code_golf_stats" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "guildId" TEXT NOT NULL,
    "wins" INTEGER NOT NULL DEFAULT 0,
    "losses" INTEGER NOT NULL DEFAULT 0,
    "ties" INTEGER NOT NULL DEFAULT 0,
    "totalDuels" INTEGER NOT NULL DEFAULT 0,
    "score" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "code_golf_stats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "code_golf_stats_userId_guildId_key" ON "code_golf_stats"("userId", "guildId");
