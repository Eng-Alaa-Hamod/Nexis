import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, User } from "lucide-react";
import { useDispatch } from "react-redux";
import { StoryViewer } from "@/components/ui/story";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { deleteStory } from "@/store/storys/storySlice";

function AddStoryButton({ avatar }) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => navigate("/stories/create")}
      className={cn(
        "relative flex flex-col items-center gap-2 group cursor-pointer"
      )}
      aria-label="Add your story"
    >
      <div className="relative">
        <div className="w-18 h-18 rounded-full p-1">
          <div
            className={cn(
              "w-full h-full rounded-full flex items-center justify-center",
              "border-2 border-dashed border-muted-foreground/40",
              "bg-muted/30 overflow-hidden transition-all duration-200",
              "group-hover:border-muted-foreground/60 group-hover:bg-muted/50"
            )}
          >
            {avatar ? (
              <img
                src={avatar}
                alt=""
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
                fetchPriority="low"
              />
            ) : (
              <User className="w-7 h-7 text-muted-foreground/50" />
            )}
          </div>
        </div>
        <motion.div
          className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-primary flex items-center justify-center shadow-sm"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
        >
          <Plus className="w-4 h-4 text-primary-foreground" strokeWidth={2.5} />
        </motion.div>
      </div>
      <span className="text-xs text-muted-foreground truncate max-w-20">
        Add story
      </span>
    </button>
  );
}

export default function Story({
  stories = [],
  myStories = [],
  isLoading = false,
  error,
  hasMoreStories = false,
  onLoadMoreStories,
  onRetryStories,
  user,
  onStoryView,
  onToggleLike,
  onGetStoryLikes,
  onGetStoryViews,
}) {
  const users = useMemo(() => {
    const grouped = new Map();
    const allStories = [
      ...(myStories ?? []).map((story) => ({ story, isOwner: true })),
      ...(stories ?? []).map((story) => ({ story, isOwner: false })),
    ];

    allStories.forEach(({ story, isOwner }) => {
      if (!story.imageUrl && !story.videoUrl && !story.content) return;

      const authorId = story.author?.id ?? story.authorId;
      if (!authorId) return;
      const author = story.author ?? (String(authorId) === String(user?.id) ? user : null);
      const isOwnStory = isOwner || String(authorId) === String(user?.id);

      if (!grouped.has(authorId)) {
        const fullName =
          `${author?.firstName ?? ""} ${author?.secondName ?? ""}`.trim();

        grouped.set(authorId, {
          id: authorId,
          isOwner: isOwnStory,
          username: author?.username || fullName || "Unknown user",
          avatar: author?.avatarUrl || "",
          stories: [],
        });
      }

      const group = grouped.get(authorId);
      group.isOwner = group.isOwner || isOwnStory;
      if (!group.stories.some((item) => item.id === story.id)) {
        group.stories.push({
          id: story.id,
          type: story.videoUrl ? "video" : story.imageUrl ? "image" : "text",
          createdAt: story.createdAt,
          src: story.videoUrl || story.imageUrl,
          content: story.content,
          textX: story.textX,
          textY: story.textY,
          angle: story.angle,
          background: story.background,
        });
      }
    });

    return Array.from(grouped.values());
  }, [stories, myStories, user]);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const storyScrollId = "story-list-scroll";

  const handleHorizontalScroll = (event) => {
    if (!hasMoreStories || isLoading || error || !onLoadMoreStories) return;

    const element = event.currentTarget;
    const remaining =
      element.scrollWidth - element.scrollLeft - element.clientWidth;

    if (remaining < 200) {
      onLoadMoreStories();
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4">
      <div
        id={storyScrollId}
        onScroll={handleHorizontalScroll}
        className="flex gap-4 overflow-x-auto py-2 px-1 [&::-webkit-scrollbar]:hidden md:[&::-webkit-scrollbar]:block md:[&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/20 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/30"
      >
        <AddStoryButton avatar={user?.avatarUrl} />
        {isLoading && users.length === 0 && (
          <div
            role="status"
            aria-busy="true"
            className="flex shrink-0 items-start gap-4 py-1"
          >
            <span className="sr-only">Loading stories...</span>
            {Array.from({ length: 5 }, (_, index) => (
              <div
                key={index}
                aria-hidden="true"
                className="flex w-18 shrink-0 flex-col items-center gap-2"
              >
                <Skeleton className="size-18 rounded-full ring-2 ring-border ring-offset-2 ring-offset-background" />
                <Skeleton className="h-3 w-14" />
              </div>
            ))}
          </div>
        )}
        {!isLoading && error && (
          <div className="flex shrink-0 flex-col items-center justify-center gap-1 py-6 text-xs text-destructive">
            <span>{error}</span>
            {onRetryStories && (
              <button type="button" className="font-semibold underline" onClick={onRetryStories}>
                Try again
              </button>
            )}
          </div>
        )}
        {users.map((storyUser) => (
          <StoryViewer
            key={storyUser.id}
            stories={storyUser.stories}
            username={storyUser.username}
            avatar={storyUser.avatar}
            storyUserId={storyUser.id}
            isOwner={storyUser.isOwner}
            viewerUserId={user?.id}
            onToggleLike={onToggleLike}
            onGetStoryLikes={onGetStoryLikes}
            onGetStoryViews={onGetStoryViews}
            onEditStory={(storyId) => navigate(`/stories/${storyId}/edit`)}
            onDeleteStory={(storyId) => dispatch(deleteStory(storyId)).unwrap()}
            onStoryView={(storyId) => {
              if (user?.id) {
                onStoryView?.(storyId, user.id);
              }
            }}
          />
        ))}
      </div>
    </div>
  );
}
