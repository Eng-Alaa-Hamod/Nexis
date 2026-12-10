"use client";

import * as React from "react";
import { motion, AnimatePresence, PanInfo } from "framer-motion";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Pause,
  Heart,
  Eye,
  UserRound,
  Pencil,
  Trash2,
} from "lucide-react";
import InfiniteScroll from "react-infinite-scroll-component";
import { cn } from "@/lib/utils";
import Spinner from "@/components/spinner/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonText } from "@/components/ui/skeleton-text";
import ConfirmActionDialog from "@/components/ui/confirm-action-dialog";
import { formatDistanceToNowStrict } from "date-fns";
import { useNavigate } from "react-router-dom";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

export interface Story {
  id: string;
  type: "image" | "video" | "text";
  createdAt: string;
  src?: string;
  content?: string;
  textX?: number | null;
  textY?: number | null;
  angle?: number | null;
  background?: string | null;
  duration?: number;
}

interface StoryLike {
  user: {
    id: string;
    username: string;
    firstName: string;
    secondName: string;
    avatarUrl?: string | null;
  };
}

interface StoryViewerView {
  user: {
    id: string;
    username: string;
    firstName: string;
    secondName: string;
    avatarUrl?: string | null;
  };
  viewedAt: string;
}

export interface StoryViewerProps {
  stories: Story[];
  username: string;
  avatar: string;
  storyUserId?: string;
  isOwner?: boolean;
  viewerUserId?: string;
  onStoryView?: (storyId: string) => void;
  onToggleLike?: (storyId: string) => Promise<unknown>;
  onGetStoryLikes?: (
    storyId: string,
    page: number
  ) => Promise<{
    likes: StoryLike[];
    total: number;
    page: number;
    hasMore: boolean;
    isLiked: boolean;
  }>;
  onGetStoryViews?: (
    storyId: string,
    page: number
  ) => Promise<{
    views: StoryViewerView[];
    total: number;
    page: number;
    hasMore: boolean;
  }>;
  onEditStory?: (storyId: string) => void;
  onDeleteStory?: (storyId: string) => Promise<unknown>;
  onAllStoriesViewed?: () => void;
  className?: string;
}

const DEFAULT_IMAGE_DURATION = 5000;

const slideVariants = {
  enter: (dir: number) => ({
    x: dir > 0 ? "100%" : "-100%",
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (dir: number) => ({
    x: dir > 0 ? "-100%" : "100%",
    opacity: 0,
  }),
};

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return "";

  return formatDistanceToNowStrict(date, {
    addSuffix: true,
    roundingMethod: "floor",
  });
}

interface StoryThumbnailProps {
  stories: Story[];
  username: string;
  viewedIndices: Set<number>;
  onClick: () => void;
  className?: string;
}

function StoryThumbnail({
  stories,
  username,
  viewedIndices,
  onClick,
  className,
}: StoryThumbnailProps) {
  const segmentCount = stories.length;
  const gapDegrees = segmentCount > 1 ? 12 : 0;
  const segmentDegrees = (360 - gapDegrees * segmentCount) / segmentCount;
  const allViewed = viewedIndices.size === stories.length;

  const lastStory = stories[stories.length - 1];
  const thumbnailImage = React.useMemo(() => {
    for (let i = stories.length - 1; i >= 0; i--) {
      if (stories[i].type === "image") {
        return stories[i].src;
      }
    }
    return null;
  }, [stories]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative flex flex-col items-center gap-2 group cursor-pointer",
        "bg-transparent border-none outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg",
        className
      )}
      aria-label={`View ${username}'s stories`}
    >
      <div className="relative w-18 h-18">
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 100 100"
        >
          {stories.map((_, index) => {
            const startAngle = -90 + index * (segmentDegrees + gapDegrees);
            const endAngle = startAngle + segmentDegrees;
            const isViewed = viewedIndices.has(index);

            const startRad = (startAngle * Math.PI) / 180;
            const endRad = (endAngle * Math.PI) / 180;
            const radius = 46;
            const x1 = 50 + radius * Math.cos(startRad);
            const y1 = 50 + radius * Math.sin(startRad);
            const x2 = 50 + radius * Math.cos(endRad);
            const y2 = 50 + radius * Math.sin(endRad);
            const largeArc = segmentDegrees > 180 ? 1 : 0;

            return (
              <path
                key={index}
                d={`M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`}
                fill="none"
                strokeWidth="5"
                strokeLinecap="round"
                className={cn(
                  "transition-colors duration-300",
                  isViewed || allViewed
                    ? "stroke-muted-foreground/30"
                    : "stroke-primary"
                )}
              />
            );
          })}
        </svg>

        <div className="absolute inset-1.25 rounded-full bg-background p-0.5">
          <div className="w-full h-full rounded-full overflow-hidden bg-muted">
            {lastStory.type === "video" ? (
              <video
                src={lastStory.src}
                poster={thumbnailImage || undefined}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                muted
                playsInline
                preload="metadata"
              />
            ) : lastStory.type === "image" ? (
              <img
                src={lastStory.src}
                alt={`${username}'s story`}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                loading="lazy"
                decoding="async"
                fetchPriority="low"
              />
            ) : (
              <div
                className={cn(
                  "w-full h-full flex items-center justify-center text-white text-[8px] text-center p-1 overflow-hidden",
                  lastStory.background?.startsWith("#")
                    ? ""
                    : lastStory.background || "bg-slate-900"
                )}
                style={
                  lastStory.background?.startsWith("#")
                    ? { background: lastStory.background }
                    : undefined
                }
              >
                {lastStory.content}
              </div>
            )}
          </div>
        </div>
      </div>

      <span className="text-xs text-muted-foreground truncate max-w-20">
        {username}
      </span>
    </button>
  );
}

interface ProgressBarProps {
  count: number;
  currentIndex: number;
  progress: number;
  viewedIndices: Set<number>;
}

function ProgressBar({ count, currentIndex, progress, viewedIndices }: ProgressBarProps) {
  return (
    <div className="flex gap-1 w-full px-2">
      {Array.from({ length: count }).map((_, index) => {
        const isActive = index === currentIndex;
        const isCompleted = viewedIndices.has(index) && index < currentIndex;
        const isPast = index < currentIndex;

        return (
          <div
            key={index}
            className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden"
          >
            <motion.div
              className="h-full bg-white rounded-full"
              initial={{ width: isPast || isCompleted ? "100%" : "0%" }}
              animate={{
                width: isActive ? `${progress}%` : isPast ? "100%" : "0%",
              }}
              transition={{ duration: 0.1, ease: "linear" }}
            />
          </div>
        );
      })}
    </div>
  );
}

interface StoryContentProps {
  story: Story;
  isMuted: boolean;
  isInitialLoading: boolean;
  isBuffering: boolean;
  onVideoReady: (duration: number) => void;
  onVideoTimeUpdate: (currentTime: number, duration: number) => void;
  onVideoWaiting: () => void;
  onVideoPlaying: () => void;
  onVideoEnded: () => void;
  onImageLoad: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
}

function StoryContent({
  story,
  isMuted,
  isInitialLoading,
  isBuffering,
  onVideoReady,
  onVideoTimeUpdate,
  onVideoWaiting,
  onVideoPlaying,
  onVideoEnded,
  onImageLoad,
  videoRef,
}: StoryContentProps) {
  const showSpinner = isInitialLoading || isBuffering;

  return (
    <div
      className={cn(
        "relative h-full max-w-full aspect-9/16 overflow-hidden",
        story.background?.startsWith("#")
          ? ""
          : story.background || "bg-slate-900"
      )}
      style={
        story.background?.startsWith("#")
          ? { background: story.background }
          : undefined
      }
    >
      {showSpinner && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <Spinner className="size-10 text-white" />
        </div>
      )}
      {story.type === "video" ? (
        <video
          ref={videoRef}
          src={story.src}
          className="absolute inset-0 w-full h-full object-contain"
          autoPlay
          playsInline
          muted={isMuted}
          onCanPlay={(e) => {
            const video = e.currentTarget;
            onVideoReady(video.duration * 1000);
          }}
          onTimeUpdate={(e) => {
            const video = e.currentTarget;
            onVideoTimeUpdate(video.currentTime, video.duration);
          }}
          onWaiting={onVideoWaiting}
          onPlaying={onVideoPlaying}
          onEnded={onVideoEnded}
        />
      ) : story.type === "image" ? (
        <img
          src={story.src}
          alt=""
          className={cn("absolute inset-0 w-full h-full object-contain", isInitialLoading && "opacity-0")}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          onLoad={onImageLoad}
        />
      ) : null}
      {story.content && (
        <div
          className="absolute z-10 max-w-[90%] wrap-break-word whitespace-pre-wrap text-center text-white text-xl font-semibold"
          style={{
            left: `${Math.min(100, Math.max(0, story.textX ?? 50))}%`,
            top: `${Math.min(100, Math.max(0, story.textY ?? 50))}%`,
            transform: `translate(-50%, -50%) rotate(${story.angle ?? 0}deg)`,
          }}
        >
          {story.content}
        </div>
      )}
    </div>
  );
}

interface StoryViewerModalProps {
  stories: Story[];
  username: string;
  avatar: string;
  storyUserId?: string;
  initialIndex: number;
  viewedIndices: Set<number>;
  isOwner: boolean;
  viewerUserId?: string;
  onToggleLike?: (storyId: string) => Promise<unknown>;
  onGetStoryLikes?: (
    storyId: string,
    page: number
  ) => Promise<{
    likes: StoryLike[];
    total: number;
    page: number;
    hasMore: boolean;
    isLiked: boolean;
  }>;
  onGetStoryViews?: (
    storyId: string,
    page: number
  ) => Promise<{
    views: StoryViewerView[];
    total: number;
    page: number;
    hasMore: boolean;
  }>;
  onEditStory?: (storyId: string) => void;
  onDeleteStory?: (storyId: string) => Promise<unknown>;
  onClose: () => void;
  onStoryChange: (index: number) => void;
}

function StoryViewerModal({
  stories,
  username,
  avatar,
  storyUserId,
  initialIndex,
  viewedIndices,
  isOwner,
  viewerUserId,
  onToggleLike,
  onGetStoryLikes,
  onGetStoryViews,
  onEditStory,
  onDeleteStory,
  onClose,
  onStoryChange,
}: StoryViewerModalProps) {
  const navigate = useNavigate();
  const [currentIndex, setCurrentIndex] = React.useState(initialIndex);
  const [progress, setProgress] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);
  const [isMuted, setIsMuted] = React.useState(true);
  const [duration, setDuration] = React.useState(DEFAULT_IMAGE_DURATION);
  const [localViewedIndices, setLocalViewedIndices] = React.useState(() => viewedIndices);
  const [direction, setDirection] = React.useState(0);
  const [isVideoReady, setIsVideoReady] = React.useState(false);
  const [isVideoBuffering, setIsVideoBuffering] = React.useState(false);
  const [isViewersDrawerOpen, setIsViewersDrawerOpen] = React.useState(false);
  const [viewers, setViewers] = React.useState<StoryViewerView[]>([]);
  const [viewersPage, setViewersPage] = React.useState(0);
  const [viewersTotal, setViewersTotal] = React.useState(0);
  const [viewersHasMore, setViewersHasMore] = React.useState(false);
  const [storyLikes, setStoryLikes] = React.useState<StoryLike[]>([]);
  const [storyLikesPage, setStoryLikesPage] = React.useState(0);
  const [storyLikesHasMore, setStoryLikesHasMore] = React.useState(false);
  const [isLoadingViewers, setIsLoadingViewers] = React.useState(false);
  const [viewersError, setViewersError] = React.useState<string | null>(null);
  const [isLiking, setIsLiking] = React.useState(false);
  const [likeError, setLikeError] = React.useState<string | null>(null);
  const [isCurrentStoryLiked, setIsCurrentStoryLiked] = React.useState(false);
  const [currentStoryLikeCount, setCurrentStoryLikeCount] = React.useState(0);
  const [isLoadingStoryLikes, setIsLoadingStoryLikes] = React.useState(false);
  const [hasLoadedStoryLikes, setHasLoadedStoryLikes] = React.useState(false);
  const [isDeletingStory, setIsDeletingStory] = React.useState(false);

  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const progressIntervalRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = React.useRef<number>(0);
  const elapsedRef = React.useRef<number>(0);
  const storyLikesRequestRef = React.useRef(0);
  const storyViewsRequestRef = React.useRef(0);
  const activeStoryIdRef = React.useRef(stories[initialIndex].id);

  const currentStory = stories[currentIndex];

  const handleDeleteCurrentStory = React.useCallback(async () => {
    if (!isOwner || !onDeleteStory || isDeletingStory) return;

    setIsDeletingStory(true);
    try {
      await onDeleteStory(currentStory.id);
      onClose();
    } finally {
      setIsDeletingStory(false);
    }
  }, [currentStory.id, isDeletingStory, isOwner, onClose, onDeleteStory]);

  const loadStoryLikes = React.useCallback(
    async (storyId: string, page = 1) => {
      if (!onGetStoryLikes || !viewerUserId) {
        setLikeError("Unable to load story likes.");
        setHasLoadedStoryLikes(false);
        return;
      }

      const requestId = ++storyLikesRequestRef.current;
      setIsLoadingStoryLikes(true);
      if (page === 1) setHasLoadedStoryLikes(false);
      setLikeError(null);
      try {
        const result = await onGetStoryLikes(storyId, page);
        if (requestId !== storyLikesRequestRef.current) return;
        setStoryLikes((previous) =>
          page > 1 ? [...previous, ...result.likes] : result.likes
        );
        setStoryLikesPage(result.page);
        setStoryLikesHasMore(result.hasMore);
        setCurrentStoryLikeCount(result.total);
        setIsCurrentStoryLiked(result.isLiked);
        setHasLoadedStoryLikes(true);
      } catch (error) {
        if (requestId !== storyLikesRequestRef.current) return;
        setLikeError(
          typeof error === "string"
            ? error
            : error instanceof Error
              ? error.message
              : "Unable to load story likes."
        );
      } finally {
        if (requestId === storyLikesRequestRef.current) {
          setIsLoadingStoryLikes(false);
        }
      }
    },
    [onGetStoryLikes, viewerUserId]
  );

  const loadStoryViews = React.useCallback(
    async (storyId: string, page = 1) => {
      if (!onGetStoryViews) {
        setViewersError("Unable to load story viewers.");
        return;
      }

      const requestId = ++storyViewsRequestRef.current;
      setIsLoadingViewers(true);
      setViewersError(null);
      try {
        const result = await onGetStoryViews(storyId, page);
        if (requestId !== storyViewsRequestRef.current) return;
        setViewers((previous) =>
          page > 1 ? [...previous, ...result.views] : result.views
        );
        setViewersPage(result.page);
        setViewersTotal(result.total);
        setViewersHasMore(result.hasMore);
      } catch (error) {
        if (requestId !== storyViewsRequestRef.current) return;
        setViewersError(
          typeof error === "string"
            ? error
            : error instanceof Error
              ? error.message
              : "Unable to load story viewers."
        );
      } finally {
        if (requestId === storyViewsRequestRef.current) {
          setIsLoadingViewers(false);
        }
      }
    },
    [onGetStoryViews]
  );

  const goToNext = React.useCallback(() => {
    if (currentIndex < stories.length - 1) {
      setDirection(1);
      setCurrentIndex((prev) => prev + 1);
      setProgress(0);
      elapsedRef.current = 0;
    } else {
      onClose();
    }
  }, [currentIndex, stories.length, onClose]);

  const goToPrevious = React.useCallback(() => {
    if (currentIndex > 0) {
      setDirection(-1);
      setCurrentIndex((prev) => prev - 1);
      setProgress(0);
      elapsedRef.current = 0;
    } else {
      setProgress(0);
      elapsedRef.current = 0;
    }
  }, [currentIndex]);

  React.useEffect(() => {
    setLocalViewedIndices((prev) => new Set([...prev, currentIndex]));
    onStoryChange(currentIndex);
  }, [currentIndex, onStoryChange]);

  React.useEffect(() => {
    activeStoryIdRef.current = currentStory.id;
    setCurrentStoryLikeCount(0);
    setStoryLikes([]);
    setStoryLikesPage(0);
    setStoryLikesHasMore(false);
    setIsCurrentStoryLiked(false);
    setViewers([]);
    setViewersPage(0);
    setViewersTotal(0);
    setViewersHasMore(false);
    setViewersError(null);
    setIsLoadingViewers(false);
    void loadStoryLikes(currentStory.id);
    return () => {
      storyLikesRequestRef.current += 1;
      storyViewsRequestRef.current += 1;
    };
  }, [currentStory.id, loadStoryLikes]);

  React.useEffect(() => {
    if (currentStory.type !== "video") {
      setDuration(currentStory.duration || DEFAULT_IMAGE_DURATION);
    }
  }, [currentStory]);

  React.useEffect(() => {
    if (currentStory.type === "video") {
      if (isPaused || isViewersDrawerOpen) {
        if (videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause();
        }
      } else if (!isViewersDrawerOpen && isVideoReady && !isVideoBuffering) {
        if (videoRef.current && videoRef.current.paused) {
          videoRef.current.play().catch(() => {});
        }
      }
      return;
    }

    if (isPaused || isViewersDrawerOpen || !isVideoReady) {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
      return;
    }

    startTimeRef.current = Date.now() - elapsedRef.current;

    progressIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      elapsedRef.current = elapsed;
      const newProgress = Math.min((elapsed / duration) * 100, 100);
      setProgress(newProgress);

      if (newProgress >= 100) {
        goToNext();
      }
    }, 50);

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [isPaused, isViewersDrawerOpen, duration, goToNext, currentStory.type, isVideoReady, isVideoBuffering]);

  const handleOpenViewers = React.useCallback(() => {
    setIsViewersDrawerOpen(true);
    if (viewersPage === 0 && !isLoadingViewers) {
      void loadStoryViews(currentStory.id, 1);
    }
  }, [currentStory.id, isLoadingViewers, loadStoryViews, viewersPage]);

  const handleToggleLike = React.useCallback(async () => {
    if (!onToggleLike || isLiking) return;
    const storyId = currentStory.id;
    setIsLiking(true);
    setLikeError(null);
    try {
      await onToggleLike(storyId);
      if (activeStoryIdRef.current === storyId) {
        setIsCurrentStoryLiked((liked) => !liked);
        setCurrentStoryLikeCount((count) =>
          Math.max(0, count + (isCurrentStoryLiked ? -1 : 1))
        );
      }
    } catch (error) {
      setLikeError(
        typeof error === "string"
          ? error
          : error instanceof Error
            ? error.message
            : "Unable to update story like."
      );
    } finally {
      setIsLiking(false);
    }
  }, [currentStory.id, isCurrentStoryLiked, isLiking, onToggleLike]);

  React.useEffect(() => {
    setProgress(0);
    elapsedRef.current = 0;
    startTimeRef.current = Date.now();
    setIsVideoReady(currentStory.type === "text");
    setIsVideoBuffering(false);
  }, [currentIndex, currentStory.type]);

  const handleVideoReady = React.useCallback((videoDuration: number) => {
    setDuration(videoDuration);
    setIsVideoReady(true);
    setIsVideoBuffering(false);
  }, []);

  const handleVideoTimeUpdate = React.useCallback((currentTime: number, videoDuration: number) => {
    if (videoDuration > 0) {
      const newProgress = (currentTime / videoDuration) * 100;
      setProgress(newProgress);
    }
  }, []);

  const handleVideoWaiting = React.useCallback(() => {
    setIsVideoBuffering(true);
  }, []);

  const handleVideoPlaying = React.useCallback(() => {
    setIsVideoBuffering(false);
  }, []);

  const handleVideoEnded = React.useCallback(() => {
    goToNext();
  }, [goToNext]);

  const handleImageLoad = React.useCallback(() => {
    setIsVideoReady(true);
  }, []);

  const handlePointerDown = React.useCallback(() => {
    setIsPaused(true);
  }, []);

  const handlePointerUp = React.useCallback(() => {
    setIsPaused(false);
  }, []);

  const handleTap = React.useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const clientX = "touches" in e ? e.changedTouches[0].clientX : e.clientX;
      const x = clientX - rect.left;
      const halfWidth = rect.width / 2;

      if (x < halfWidth) {
        goToPrevious();
      } else {
        goToNext();
      }
    },
    [goToNext, goToPrevious]
  );

  const handleDragEnd = React.useCallback(
    (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const { offset, velocity } = info;
      const swipeThreshold = 50;
      const velocityThreshold = 500;

      if (Math.abs(offset.x) > swipeThreshold || Math.abs(velocity.x) > velocityThreshold) {
        if (offset.x > 0) {
          goToPrevious();
        } else {
          goToNext();
        }
      }

      if (offset.y > 100 || velocity.y > 500) {
        onClose();
      }
    },
    [goToNext, goToPrevious, onClose]
  );

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isViewersDrawerOpen) return;
      switch (e.key) {
        case "ArrowLeft":
          goToPrevious();
          break;
        case "ArrowRight":
          goToNext();
          break;
        case "Escape":
          onClose();
          break;
        case " ":
          e.preventDefault();
          setIsPaused((prev) => !prev);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goToNext, goToPrevious, isViewersDrawerOpen, onClose]);

  React.useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <motion.div
        ref={containerRef}
        className="relative w-full h-full max-w-lg mx-auto flex flex-col overflow-hidden"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.1}
        onDragEnd={handleDragEnd}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div className="absolute top-0 left-0 right-0 z-10 pt-2 pb-4 bg-linear-to-b from-black/60 to-transparent">
          <ProgressBar
            count={stories.length}
            currentIndex={currentIndex}
            progress={progress}
            viewedIndices={localViewedIndices}
          />

          <div className="flex items-center justify-between px-4 mt-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full overflow-hidden">
                <img
                  src={avatar}
                  alt={username}
                  className="w-full h-full object-cover"
                  decoding="async"
                  fetchPriority="low"
                />
              </div>
              <div className="flex flex-col">
                {storyUserId ? (
                  <button
                    type="button"
                    className="text-left hover:cursor-pointer text-sm font-medium text-white focus-visible:outline-none focus-visible:underline"
                    onClick={(event) => {
                      event.stopPropagation();
                      onClose();
                      navigate(`/users/${storyUserId}`);
                    }}
                    aria-label={`View ${username}'s profile`}
                  >
                    {username}
                  </button>
                ) : (
                  <span className="text-sm font-medium text-white">{username}</span>
                )}
                {currentStory.createdAt && (
                  <span className="text-white/60 text-xs">
                    {formatTimestamp(currentStory.createdAt)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isPaused && (
                <div className="flex items-center gap-1 text-white/80">
                  <Pause className="w-4 h-4" />
                  <span className="text-xs">Paused</span>
                </div>
              )}

              {isOwner && onEditStory && (
                <button
                  type="button"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                  onClick={(event) => {
                    event.stopPropagation();
                    onClose();
                    onEditStory(currentStory.id);
                  }}
                  aria-label="Edit story"
                >
                  <Pencil className="size-4" />
                </button>
              )}
              {isOwner && onDeleteStory && (
                <ConfirmActionDialog
                  trigger={
                    <button
                      type="button"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white transition-colors hover:bg-red-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50"
                      onClick={(event) => event.stopPropagation()}
                      disabled={isDeletingStory}
                      aria-label="Delete story"
                    >
                      {isDeletingStory ? (
                        <Spinner className="size-4 text-white" />
                      ) : (
                        <Trash2 className="size-4" />
                      )}
                    </button>
                  }
                  icon={Trash2}
                  title="Delete this story?"
                  description="This story will be permanently deleted. This action cannot be undone."
                  confirmLabel="Delete story"
                  pendingLabel="Deleting..."
                  disabled={isDeletingStory}
                  onConfirm={handleDeleteCurrentStory}
                />
              )}

              {currentStory.type === "video" && (
                <button
                  type="button"
                  className={cn(
                    "inline-flex items-center justify-center rounded-md",
                    "h-8 w-8 text-white hover:bg-white/20 transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMuted((prev) => !prev);
                  }}
                  aria-label={isMuted ? "Unmute" : "Mute"}
                >
                  {isMuted ? (
                    <VolumeX className="w-5 h-5" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>
              )}

              <button
                type="button"
                className={cn(
                  "inline-flex items-center justify-center rounded-md",
                  "h-8 w-8 text-white hover:bg-white/20 transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                )}
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        <div
          className="flex-1 flex items-center justify-center overflow-hidden select-none relative"
          onClick={handleTap}
        >
          <AnimatePresence initial={false} custom={direction} mode="popLayout">
            <motion.div
              key={currentStory.id}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                x: { type: "spring", stiffness: 300, damping: 30 },
                opacity: { duration: 0.2 },
              }}
              className="absolute inset-0 flex items-center justify-center"
            >
              <StoryContent
                story={currentStory}
                isMuted={isMuted}
                isInitialLoading={!isVideoReady}
                isBuffering={isVideoBuffering}
                onVideoReady={handleVideoReady}
                onVideoTimeUpdate={handleVideoTimeUpdate}
                onVideoWaiting={handleVideoWaiting}
                onVideoPlaying={handleVideoPlaying}
                onVideoEnded={handleVideoEnded}
                onImageLoad={handleImageLoad}
                videoRef={videoRef}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <div
          className="absolute inset-x-0 bottom-5 z-10 flex flex-col items-center gap-2"
          onPointerDown={(event) => event.stopPropagation()}
          onPointerUp={(event) => event.stopPropagation()}
        >
          <div className="flex items-center gap-2">
            {isOwner ? (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  void handleOpenViewers();
                }}
                className="flex items-center gap-2 rounded-full bg-black/50 px-4 py-2 text-sm text-white backdrop-blur transition-colors hover:bg-black/70"
                aria-label="View story viewers"
              >
                <Eye className="size-5" />
                <span>Viewers</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  void handleToggleLike();
                }}
                disabled={isLiking || isLoadingStoryLikes || !hasLoadedStoryLikes}
                className="flex items-center gap-2 rounded-full bg-black/50 px-4 py-2 text-sm text-white backdrop-blur transition-colors hover:bg-black/70 disabled:opacity-60"
                aria-label={isCurrentStoryLiked ? "Unlike story" : "Like story"}
              >
                {isLiking || isLoadingStoryLikes ? (
                  <Spinner className="size-5 text-white" />
                ) : (
                  <Heart
                    className={cn(
                      "size-5",
                      isCurrentStoryLiked && "fill-red-500 text-red-500"
                    )}
                  />
                )}
              </button>
            )}
          </div>
          {likeError && (
            <div className="flex items-center gap-2 rounded bg-black/70 px-2 py-1 text-xs text-red-200">
              <p role="alert">{likeError}</p>
              {!isLoadingStoryLikes && (
                <button
                  type="button"
                  className="underline underline-offset-2"
                  onClick={() =>
                    void loadStoryLikes(currentStory.id, storyLikesPage + 1)
                  }
                >
                  Retry
                </button>
              )}
            </div>
          )}
        </div>

        <div className="hidden md:flex absolute inset-y-0 left-0 right-0 items-center justify-between pointer-events-none px-4">
          <button
            type="button"
            className={cn(
              "inline-flex items-center justify-center",
              "h-10 w-10 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors pointer-events-auto",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50",
              "disabled:pointer-events-none disabled:opacity-50",
              currentIndex === 0 && "opacity-50 cursor-not-allowed"
            )}
            onClick={(e) => {
              e.stopPropagation();
              goToPrevious();
            }}
            disabled={currentIndex === 0}
            aria-label="Previous story"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <button
            type="button"
            className={cn(
              "inline-flex items-center justify-center",
              "h-10 w-10 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors pointer-events-auto",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            )}
            onClick={(e) => {
              e.stopPropagation();
              goToNext();
            }}
            aria-label={currentIndex === stories.length - 1 ? "Close" : "Next story"}
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        <Drawer
          open={isViewersDrawerOpen}
          onOpenChange={setIsViewersDrawerOpen}
          swipeDirection="down"
        >
          <DrawerContent className="z-60 mx-auto h-[60vh] max-h-128 w-full max-w-lg border-white/10 bg-background text-foreground">
            <DrawerHeader className="text-left">
              <DrawerTitle>Story activity</DrawerTitle>
              <DrawerDescription>
                {viewersTotal} {viewersTotal === 1 ? "person" : "people"} viewed this story
              </DrawerDescription>
              <p className="text-sm text-muted-foreground">
                {currentStoryLikeCount} likes
              </p>
            </DrawerHeader>
            <div
              id={`story-activity-scroll-${currentStory.id}`}
              className="flex-1 space-y-6 overflow-y-auto px-4 pb-5"
            >
              <section aria-label="Story likes">
                <h3 className="mb-3 text-sm font-semibold">
                  Likes ({currentStoryLikeCount})
                </h3>
                {isLoadingStoryLikes && storyLikes.length === 0 ? (
                  <div role="status" aria-busy="true" className="space-y-3">
                    <span className="sr-only">Loading story likes...</span>
                    {Array.from({ length: 3 }, (_, index) => (
                      <div key={index} aria-hidden="true" className="flex items-center gap-3">
                        <Skeleton className="size-10 shrink-0 rounded-full" />
                        <SkeletonText />
                      </div>
                    ))}
                  </div>
                ) : likeError ? (
                  <div className="flex items-center justify-between gap-3 py-3 text-sm">
                    <p role="alert" className="text-destructive">{likeError}</p>
                    <button
                      type="button"
                      className="shrink-0 underline underline-offset-2"
                      onClick={() =>
                        void loadStoryLikes(currentStory.id, storyLikesPage + 1)
                      }
                    >
                      Retry
                    </button>
                  </div>
                ) : !isLoadingStoryLikes && storyLikes.length === 0 ? (
                  <p className="py-3 text-sm text-muted-foreground">No likes yet.</p>
                ) : null}
                <InfiniteScroll
                  key={`story-likes-${currentStory.id}`}
                  dataLength={storyLikes.length}
                  next={() =>
                    loadStoryLikes(currentStory.id, storyLikesPage + 1)
                  }
                  hasMore={
                    storyLikesHasMore &&
                    !isLoadingStoryLikes &&
                    !likeError
                  }
                  loader={
                    <div role="status" className="flex justify-center py-3">
                      <Spinner className="size-5" />
                      <span className="sr-only">Loading more likes...</span>
                    </div>
                  }
                  endMessage={null}
                  scrollableTarget={`story-activity-scroll-${currentStory.id}`}
                  scrollThreshold="120px"
                >
                  <ul className="space-y-3">
                    {storyLikes.map(({ user }) => {
                      const name =
                        `${user.firstName ?? ""} ${user.secondName ?? ""}`.trim() ||
                        user.username;
                      return (
                        <li key={user.id} className="flex items-center gap-3">
                          <button
                            type="button"
                            className="flex hover:cursor-pointer min-w-0 flex-1 items-center gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            onClick={() => {
                              onClose();
                              navigate(`/users/${user.id}`);
                            }}
                            aria-label={`View ${name}'s profile`}
                          >
                            <div className="size-10 shrink-0 overflow-hidden rounded-full bg-muted">
                              {user.avatarUrl ? (
                                <img
                                  src={user.avatarUrl}
                                  alt=""
                                  className="size-full object-cover"
                                  loading="lazy"
                                  decoding="async"
                                  fetchPriority="low"
                                />
                              ) : (
                                <UserRound className="m-2 size-6 text-muted-foreground" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{name}</p>
                              <p className="text-xs text-muted-foreground">
                                @{user.username}
                              </p>
                            </div>
                          </button>
                          <Heart className="size-4 shrink-0 fill-red-500 text-red-500" />
                        </li>
                      );
                    })}
                  </ul>
                </InfiniteScroll>
              </section>

              <section aria-label="Story viewers">
                <h3 className="mb-3 text-sm font-semibold">
                  Viewers ({viewersTotal})
                </h3>
                {isLoadingViewers && viewers.length === 0 ? (
                  <div role="status" aria-busy="true" className="space-y-3">
                    <span className="sr-only">Loading story viewers...</span>
                    {Array.from({ length: 3 }, (_, index) => (
                      <div key={index} aria-hidden="true" className="flex items-center gap-3">
                        <Skeleton className="size-10 shrink-0 rounded-full" />
                        <SkeletonText />
                      </div>
                    ))}
                  </div>
                ) : viewersError ? (
                  <div className="flex items-center justify-between gap-3 py-3 text-sm">
                    <p role="alert" className="text-destructive">{viewersError}</p>
                    <button
                      type="button"
                      className="shrink-0 underline underline-offset-2"
                      onClick={() =>
                        void loadStoryViews(currentStory.id, viewersPage + 1)
                      }
                    >
                      Retry
                    </button>
                  </div>
                ) : !isLoadingViewers && viewers.length === 0 ? (
                  <p className="py-3 text-sm text-muted-foreground">No viewers yet.</p>
                ) : null}
                <InfiniteScroll
                  key={`story-views-${currentStory.id}`}
                  dataLength={viewers.length}
                  next={() =>
                    loadStoryViews(currentStory.id, viewersPage + 1)
                  }
                  hasMore={
                    viewersHasMore &&
                    !isLoadingViewers &&
                    !viewersError
                  }
                  loader={
                    <div role="status" className="flex justify-center py-3">
                      <Spinner className="size-5" />
                      <span className="sr-only">Loading more viewers...</span>
                    </div>
                  }
                  endMessage={null}
                  scrollableTarget={`story-activity-scroll-${currentStory.id}`}
                  scrollThreshold="120px"
                >
                  <ul className="space-y-3">
                    {viewers.map(({ user, viewedAt }) => {
                      const name =
                        `${user.firstName ?? ""} ${user.secondName ?? ""}`.trim() ||
                        user.username;
                      return (
                        <li key={user.id} className="flex items-center gap-3">
                          <button
                            type="button"
                            className="flex hover:cursor-pointer min-w-0 flex-1 items-center gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            onClick={() => {
                              onClose();
                              navigate(`/users/${user.id}`);
                            }}
                            aria-label={`View ${name}'s profile`}
                          >
                            <div className="size-10 shrink-0 overflow-hidden rounded-full bg-muted">
                              {user.avatarUrl ? (
                                <img
                                  src={user.avatarUrl}
                                  alt=""
                                  className="size-full object-cover"
                                  loading="lazy"
                                  decoding="async"
                                  fetchPriority="low"
                                />
                              ) : (
                                <UserRound className="m-2 size-6 text-muted-foreground" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{name}</p>
                              <p className="text-xs text-muted-foreground">
                                @{user.username}
                              </p>
                            </div>
                          </button>
                          <time
                            dateTime={viewedAt}
                            className="shrink-0 text-xs text-muted-foreground"
                          >
                            {new Date(viewedAt).toLocaleString()}
                          </time>
                        </li>
                      );
                    })}
                  </ul>
                </InfiniteScroll>
              </section>
            </div>
          </DrawerContent>
        </Drawer>
      </motion.div>
    </motion.div>
  );
}

const StoryViewer = React.forwardRef<HTMLDivElement, StoryViewerProps>(
  (
    {
      stories,
      username,
      avatar,
      storyUserId,
      isOwner = false,
      viewerUserId,
      onStoryView,
      onToggleLike,
      onGetStoryLikes,
      onGetStoryViews,
      onEditStory,
      onDeleteStory,
      onAllStoriesViewed,
      className,
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [viewedIndices, setViewedIndices] = React.useState<Set<number>>(() => new Set());
    const thumbnailRef = React.useRef<HTMLDivElement>(null);

    const firstUnviewedIndex = React.useMemo(() => {
      for (let i = 0; i < stories.length; i++) {
        if (!viewedIndices.has(i)) return i;
      }
      return 0;
    }, [stories.length, viewedIndices]);

    const handleOpen = React.useCallback(() => {
      setIsOpen(true);
    }, []);

    const handleClose = React.useCallback(() => {
      setIsOpen(false);
    }, []);

    const handleStoryChange = React.useCallback(
      (index: number) => {
        setViewedIndices((prev) => {
          const next = new Set(prev);
          next.add(index);

          if (next.size === stories.length && onAllStoriesViewed) {
            onAllStoriesViewed();
          }

          return next;
        });

        if (onStoryView) {
          onStoryView(stories[index].id);
        }
      },
      [stories, onStoryView, onAllStoriesViewed]
    );

    return (
      <>
        <div ref={ref} className={className}>
          <div ref={thumbnailRef}>
            <StoryThumbnail
              stories={stories}
              username={username}
              viewedIndices={viewedIndices}
              onClick={handleOpen}
            />
          </div>
        </div>

        <AnimatePresence>
          {isOpen && (
            <StoryViewerModal
              stories={stories}
              username={username}
              avatar={avatar}
              storyUserId={storyUserId}
              isOwner={isOwner}
              onToggleLike={onToggleLike}
              onGetStoryLikes={onGetStoryLikes}
              viewerUserId={viewerUserId}
              onGetStoryViews={onGetStoryViews}
              onEditStory={onEditStory}
              onDeleteStory={onDeleteStory}
              initialIndex={firstUnviewedIndex}
              viewedIndices={viewedIndices}
              onClose={handleClose}
              onStoryChange={handleStoryChange}
            />
          )}
        </AnimatePresence>
      </>
    );
  }
);

StoryViewer.displayName = "StoryViewer";

export { StoryViewer };
