import { UserRound, UsersRound } from "lucide-react";

const sizeClasses = {
    sm: "size-8",
    md: "size-10",
    lg: "size-12",
};

const iconSizes = {
    sm: "size-4",
    md: "size-5",
    lg: "size-6",
};

export default function UserAvatar({
    src,
    isGroup = false,
    size = "md",
    isOnline = false,
    showOnline = false,
    className = "",
}) {
    const avatarSize = sizeClasses[size] ?? sizeClasses.md;
    const iconSize = iconSizes[size] ?? iconSizes.md;
    const Icon = isGroup ? UsersRound : UserRound;

    return (
        <span
            className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-muted ${avatarSize} ${className}`}
        >
            <span className="flex size-full items-center justify-center overflow-hidden rounded-full">
                {src ? (
                    <img src={src} alt="" className="size-full object-cover" />
                ) : (
                    <Icon
                        className={`${iconSize} text-muted-foreground`}
                        aria-hidden="true"
                    />
                )}
            </span>
            {showOnline && (
                <span
                    aria-label={isOnline ? "Online" : "Offline"}
                    className={`absolute bottom-0 right-0 size-3 rounded-full border-2 border-card ${
                        isOnline ? "bg-emerald-500" : "bg-slate-300"
                    }`}
                />
            )}
        </span>
    );
}
