/*
  Warnings:

  - Added the required column `line` to the `bug_hunt_modifications` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable - Add column with default value first
ALTER TABLE "bug_hunt_modifications" ADD COLUMN "line" INTEGER NOT NULL DEFAULT 1;

-- Update existing records with a reasonable default (line 1)
UPDATE "bug_hunt_modifications" SET "line" = 1 WHERE "line" IS NULL;

-- Remove the default value constraint
ALTER TABLE "bug_hunt_modifications" ALTER COLUMN "line" DROP DEFAULT;
