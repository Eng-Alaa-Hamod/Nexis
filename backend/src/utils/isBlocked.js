const isBlocked = async (prisma, firstUserId, secondUserId) => {
    const block = await prisma.block.findFirst({
        where: {
            OR: [
                { blockerId: firstUserId, blockedId: secondUserId },
                { blockerId: secondUserId, blockedId: firstUserId }
            ]
        },
        select: { id: true }
    });

    return Boolean(block);
};

export { isBlocked };
