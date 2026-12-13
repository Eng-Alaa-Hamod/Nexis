export const chatRooms = [
    {
        id: "1",
        name: "Sarah Miller",
        username: "@sarah",
        avatar: "",
        initials: "SM",
        online: true,
        unread: 3,
        lastMessage: "The photos look amazing!",
        lastTime: "2m",
        isGroup: false,
    },
    {
        id: "2",
        name: "Design team",
        username: "6 members",
        avatar: "",
        initials: "DT",
        online: false,
        unread: 0,
        lastMessage: "Omar: I added the new screens",
        lastTime: "18m",
        isGroup: true,
    },
    {
        id: "3",
        name: "Lina Hassan",
        username: "@lina",
        avatar: "",
        initials: "LH",
        online: true,
        unread: 0,
        lastMessage: "See you tomorrow!",
        lastTime: "1h",
        isGroup: false,
    },
    {
        id: "4",
        name: "Frontend club",
        username: "24 members",
        avatar: "",
        initials: "FC",
        online: false,
        unread: 0,
        lastMessage: "Noor: React 19 is in the chat",
        lastTime: "3h",
        isGroup: true,
    },
];

export const chatMembers = [
    { id: "1", name: "Sarah Miller", username: "@sarah", initials: "SM", role: "Admin", online: true },
    { id: "2", name: "Omar Ali", username: "@omar", initials: "OA", role: "Member", online: true },
    { id: "3", name: "Noor Khalid", username: "@noor", initials: "NK", role: "Member", online: false },
    { id: "4", name: "Lina Hassan", username: "@lina", initials: "LH", role: "Member", online: false },
];

export const chatMessages = [
    { id: "m1", sender: "Sarah Miller", initials: "SM", text: "Hey! Did you get a chance to review the new screens?", time: "10:24", mine: false },
    { id: "m2", sender: "You", initials: "YO", text: "Yes, I just checked them. The spacing looks much cleaner now.", time: "10:27", mine: true, status: "read" },
    { id: "m3", sender: "Sarah Miller", initials: "SM", text: "Perfect! I also updated the mobile states.", time: "10:29", mine: false, liked: true, reply: "The spacing looks much cleaner now." },
    { id: "m4", sender: "You", initials: "YO", text: "Nice. Let's add these changes to the next sprint.", time: "10:31", mine: true, status: "delivered" },
];
