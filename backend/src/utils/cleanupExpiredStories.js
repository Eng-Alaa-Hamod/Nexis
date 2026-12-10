import prisma from "./prisma.js";
import { deleteCloudinaryMedia } from "./deleteMedia.js";

export const cleanupExpiredStories = async () => {
    
    const stories = await prisma.story.findMany({
        where: { expiresAt: { lte: new Date() } },
        select: { id: true, imageUrl: true, videoUrl: true },
        take: 50
    });

    for (const story of stories) {
        try {
            await Promise.all(
                [story.imageUrl, story.videoUrl]
                    .filter(Boolean)
                    .map(deleteCloudinaryMedia)
            );
            await prisma.story.delete({ where: { id: story.id } });
        } catch (error) {
            console.error(`Failed to clean up expired story ${story.id}:`, error);
        }
    }
};