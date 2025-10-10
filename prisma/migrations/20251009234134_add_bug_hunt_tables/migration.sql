-- CreateTable
CREATE TABLE "bug_hunt_challenges" (
    "id" SERIAL NOT NULL,
    "guildId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "buggyCode" TEXT NOT NULL,
    "correctCode" TEXT NOT NULL,
    "hint" TEXT,
    "category" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "endedAt" TIMESTAMP(3),
    "success" BOOLEAN,
    "resultMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bug_hunt_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bug_hunt_modifications" (
    "id" SERIAL NOT NULL,
    "challengeId" INTEGER NOT NULL,
    "userId" TEXT NOT NULL,
    "guildId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "success" BOOLEAN NOT NULL DEFAULT false,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bug_hunt_modifications_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "bug_hunt_modifications" ADD CONSTRAINT "bug_hunt_modifications_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "bug_hunt_challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;
