-- Ensure Story.videoUrl exists. The column may already be present from the
-- initial Story migration.
ALTER TABLE "Story" ADD COLUMN IF NOT EXISTS "videoUrl" TEXT;
