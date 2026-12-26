import { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { formatDistanceToNow } from "date-fns";
import {
  Heart,
  ImagePlus,
  MessageCircle,
  Pencil,
  Share2,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { addComment, getPostComments } from "@/store/comment/commentSlice";
import { deletePost, toggleLikePost } from "@/store/post/postSlice";
import CommentItem from "@/components/post/Comment";
import PostLikes from "@/components/post/PostLikes";
import ShareButton from "@/components/share/ShareButton";
import ConfirmActionDialog from "@/components/ui/confirm-action-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { openImageViewer } from "@/utils/imageViewer";
import { SkeletonText } from "@/components/ui/skeleton-text";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useNavigate } from "react-router-dom";
import InfiniteScroll from "react-infinite-scroll-component";
import Spinner from "@/components/spinner/spinner";

const formatTimeAgo = (createdAt) => {
  const date = new Date(createdAt);
  return Number.isFinite(date.getTime())
    ? formatDistanceToNow(date, { addSuffix: true })
    : "";
};

export default function Post({ post, canEdit = false }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const mediaInputRef = useRef(null);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [commentMedia, setCommentMedia] = useState(null);
  const [commentCountOverride, setCommentCountOverride] = useState(null);
  const [likeAnimationId, setLikeAnimationId] = useState(null);
  const serverCommentCount = post._count?.comments ?? 0;
  const commentCount =
    commentCountOverride?.postId === post.id &&
    commentCountOverride.serverCount === serverCommentCount
      ? commentCountOverride.count
      : serverCommentCount;
  const {
    isActionLoading,
    error: postError,
  } = useSelector((state) => state.post);
  const {
    commentsByPostId,
    commentsPaginationByPostId,
    isLoading: areCommentsLoading,
    isActionLoading: isCommentActionLoading,
  } = useSelector((state) => state.comment);
  const currentUser = useSelector((state) => state.user.user);
  const comments = commentsByPostId[post.id];
  const commentsPagination = commentsPaginationByPostId[post.id];
  const commentsScrollId = `post-comments-scroll-${post.id}`;
  const author = post.author;
  const isPostAuthor = currentUser?.id === author?.id;
  const authorName =
    `${author.firstName ?? ""} ${author.secondName ?? ""}`.trim() ||
    author.username ||
    "User";
  const images = post.imageUrls?.length ? post.imageUrls : post.imageUrl ? [post.imageUrl] : [];
  const videos = post.videoUrls?.length ? post.videoUrls : post.videoUrl ? [post.videoUrl] : [];
  const mediaItems = [
    ...images.map((src) => ({ type: "image", src })),
    ...videos.map((src) => ({ type: "video", src })),
  ];
  const visibleMediaItems = mediaItems.slice(0, 4);
  const hiddenMediaCount = mediaItems.length - visibleMediaItems.length;

  const updateCommentCount = (change) => {
    setCommentCountOverride((previous) => {
      const currentCount =
        previous?.postId === post.id &&
        previous.serverCount === serverCommentCount
          ? previous.count
          : serverCommentCount;

      return {
        postId: post.id,
        serverCount: serverCommentCount,
        count: Math.max(0, currentCount + change),
      };
    });
  };

  const toggleComments = () => {
    setCommentError("");
    if (!isCommentsOpen && comments === undefined) {
      dispatch(getPostComments({ postId: post.id }))
        .unwrap()
        .catch((message) => setCommentError(message));
    }
    setIsCommentsOpen((open) => !open);
  };

  const submitComment = (event) => {
    event.preventDefault();
    const content = commentText.trim();
    if (!content) return;

    setCommentError("");
    dispatch(addComment({
      postId: post.id,
      content,
      image: commentMedia?.type.startsWith("image/") ? commentMedia : null,
      video: commentMedia?.type.startsWith("video/") ? commentMedia : null,
    }))
      .unwrap()
      .then(() => {
        updateCommentCount(1);
        setCommentText("");
        setCommentMedia(null);
        if (mediaInputRef.current) mediaInputRef.current.value = "";
      })
      .catch((message) => setCommentError(message));
  };

  const loadMoreComments = () =>
    dispatch(
      getPostComments({
        postId: post.id,
        page: (commentsPagination?.page ?? 0) + 1,
      })
    )
      .unwrap()
      .catch((message) => setCommentError(message));

  const handleDeletePost = () => dispatch(deletePost(post.id)).unwrap();

  const handleMediaDoubleClick = () => {
    if (post.isLiked || isActionLoading) return;
    dispatch(toggleLikePost(post.id));
    setLikeAnimationId((previous) => (previous ?? 0) + 1);
  };

  return (
    <article className="relative rounded-2xl border bg-card text-card-foreground shadow-sm transition-shadow duration-200 hover:shadow-md">
      <header className="flex cursor-pointer items-center gap-3 p-4" onClick={() => navigate(`/users/${author.id}`)}>
        {author.avatarUrl ? (
          <img
            src={author.avatarUrl}
            alt=""
            className="size-11 rounded-full object-cover ring-2 ring-border"
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />
        ) : (
          <span className="flex size-11 items-center justify-center rounded-full bg-muted">
            <UserRound className="size-5 text-muted-foreground" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{authorName}</p>
          {author.username && (
            <p className="truncate text-xs text-muted-foreground">
              @{author.username}
            </p>
          )}
        </div>
        <time
          dateTime={post.createdAt}
          className="shrink-0 text-xs text-muted-foreground"
        >
          {formatTimeAgo(post.createdAt)}
        </time>
        {canEdit && (
          <button
            type="button"
            aria-label="Edit post"
            onClick={(event) => {
              event.stopPropagation();
              navigate(`/posts/${post.id}/edit`);
            }}
            className="rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <Pencil className="size-4" />
          </button>
        )}
        {isPostAuthor && (
          <ConfirmActionDialog
            trigger={
              <button
                type="button"
                aria-label="Delete post"
                onClick={(event) => event.stopPropagation()}
                disabled={isActionLoading}
                className="rounded-full p-2 text-muted-foreground transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
              >
                <Trash2 className="size-4" />
              </button>
            }
            icon={Trash2}
            title="Delete this post?"
            description="This post and its content will be permanently deleted. This action cannot be undone."
            confirmLabel="Delete post"
            pendingLabel="Deleting..."
            disabled={isActionLoading}
            onConfirm={handleDeletePost}
          />
        )}

      </header>
      <div className="p-4">
        <div className="mt-2 text-sm leading-6">
          {post.title && (
            <h2 className="mb-1 text-base font-semibold leading-snug">
              {post.title}
            </h2>
          )}
          {post.content && <p className="whitespace-pre-wrap">{post.content}</p>}
        </div>
      </div>
      {mediaItems.length > 0 && (
        <div
          className={`relative mx-4 overflow-hidden rounded-2xl bg-muted ${
            mediaItems.length === 1
              ? ""
              : mediaItems.length === 3
                ? "grid aspect-4/3 grid-cols-[2fr_1fr] grid-rows-2 gap-1"
                : "grid grid-cols-2 gap-1"
          }`}
        >
          {visibleMediaItems.map((media, index) => {
            const isSingleMedia = mediaItems.length === 1;
            const isThreeMediaLayout = mediaItems.length === 3;
            const isLastVisibleMedia = index === visibleMediaItems.length - 1;
            const mediaClassName = isSingleMedia
              ? `max-h-144 w-full ${media.type === "image" ? "aspect-[4/3]" : ""}`
              : isThreeMediaLayout
                ? "h-full min-h-0 w-full"
                : "aspect-square w-full";

            return (
              <div
                key={`${media.type}-${index}`}
                className={`relative min-w-0 overflow-hidden ${
                  isSingleMedia
                    ? ""
                    : isThreeMediaLayout
                      ? `min-h-0 ${index === 0 ? "row-span-2" : ""}`
                      : "aspect-square"
                }`}
              >
                {media.type === "video" ? (
                  <video
                    src={media.src}
                    controls
                    preload="none"
                    className={`${mediaClassName} bg-black object-contain`}
                  />
                ) : (
                  <img
                    src={media.src}
                    alt={`Post by ${authorName}`}
                    title="Click to view full size; double-click to like"
                    onClick={() => openImageViewer(media.src, `Post by ${authorName}`)}
                    onDoubleClick={handleMediaDoubleClick}
                    className={`${mediaClassName} cursor-zoom-in bg-muted object-cover transition-transform duration-300 hover:scale-[1.02]`}
                    loading="lazy"
                    decoding="async"
                    fetchPriority="low"
                  />
                )}
                {hiddenMediaCount > 0 && isLastVisibleMedia && (
                  <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/55 text-2xl font-semibold text-white">
                    +{hiddenMediaCount}
                  </div>
                )}
              </div>
            );
          })}
          {likeAnimationId !== null && (
            <span className="pointer-events-none absolute inset-0 grid place-items-center">
              <Heart
                key={likeAnimationId}
                aria-hidden="true"
                className="size-20 fill-rose-500 text-white drop-shadow-lg animate-like-burst"
                onAnimationEnd={() => setLikeAnimationId(null)}
              />
            </span>
          )}
        </div>
      )}

      <div className="p-4">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => dispatch(toggleLikePost(post.id))}
            disabled={isActionLoading}
            aria-label={post.isLiked ? "Unlike post" : "Like post"}
            aria-pressed={Boolean(post.isLiked)}
            className={`group rounded-full p-2 transition-all duration-200 hover:bg-muted active:scale-90 disabled:opacity-50 ${post.isLiked ? "text-rose-500" : "text-foreground"
              }`}
          >
            <Heart
              className="size-6 transition-transform duration-200 group-hover:scale-110"
              fill={post.isLiked ? "currentColor" : "none"}
            />
          </button>
          <button
            type="button"
            onClick={toggleComments}
            aria-label="Show comments"
            aria-expanded={isCommentsOpen}
            className="rounded-full p-2 text-foreground transition-all duration-200 hover:bg-muted active:scale-90"
          >
            <MessageCircle className="size-6" />
          </button>
          <ShareButton
            url={`${window.location.origin}/posts/${post.id}`}
            title={post.title ? `${post.title} — on Nexis` : "Check out this post on Nexis"}
            ariaLabel="Share post"
            className="rounded-full p-2 text-foreground transition-all duration-200 hover:bg-muted active:scale-90"
          >
            <Share2 className="size-6" />
          </ShareButton>
        </div>

        <div className="flex items-center gap-4">
          <PostLikes
            postId={post.id}
            authorName={authorName}
            total={post._count?.likes ?? 0}
          />
          <button
            type="button"
            onClick={toggleComments}
            aria-label={`Show comments for this post (${commentCount})`}
            aria-expanded={isCommentsOpen}
            className="mt-2 text-sm font-semibold hover:text-indigo-700"
          >
            {commentCount.toLocaleString()} comments
          </button>
        </div>
        
        {postError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {postError}
          </p>
        )}

      </div>

      <Drawer
        showSwipeHandle
        open={isCommentsOpen}
        onOpenChange={(open) => {
          setIsCommentsOpen(open);
          if (!open) setCommentError("");
        }}
      >
        <DrawerContent
          className="mx-auto h-[calc(100dvh-1rem)] w-full max-w-none [--drawer-content-max-height:calc(100dvh-1rem)] p-0 md:h-[84vh] md:max-w-[min(90vw,1024px)] md:[--drawer-content-max-height:84vh]"
        >
          <div className="flex h-full min-h-0 flex-col md:flex-row">
            <section className="flex min-h-0 flex-1 flex-col">
              <header className="flex shrink-0 items-center justify-between border-b px-4 py-3">
                <div>
                  <DrawerTitle>Comments</DrawerTitle>
                  <DrawerDescription className="sr-only">
                    Comments on {authorName}&apos;s post
                  </DrawerDescription>
                </div>
                <DrawerClose
                  aria-label="Close comments"
                  className="rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <X className="size-5" />
                </DrawerClose>
              </header>

              <div
                id={commentsScrollId}
                className="min-h-0 flex-1 overflow-y-auto p-4"
              >
                {areCommentsLoading && !comments && (
                  <div
                    role="status"
                    aria-busy="true"
                    className="space-y-5"
                  >
                    <span className="sr-only">Loading comments...</span>
                    {Array.from({ length: 3 }, (_, index) => (
                      <div key={index} aria-hidden="true" className="flex gap-3">
                        <Skeleton className="size-9 shrink-0 rounded-full" />
                        <div className="min-w-0 flex-1 space-y-2">
                          <Skeleton className="h-4 w-32 max-w-full" />
                          <SkeletonText className="max-w-none" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {commentError && (
                  <div className="mb-3 text-sm">
                    <p role="alert" className="text-destructive">{commentError}</p>
                    <button
                      type="button"
                      onClick={() =>
                        dispatch(
                          getPostComments({
                            postId: post.id,
                            page: (commentsPagination?.page ?? 0) + 1,
                          })
                        )
                          .unwrap()
                          .catch((message) => setCommentError(message))
                      }
                      className="mt-1 font-semibold underline"
                    >
                      Try again
                    </button>
                  </div>
                )}
                {!areCommentsLoading && !commentError && comments?.length === 0 && (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No comments yet.
                  </p>
                )}
                <InfiniteScroll
                  dataLength={comments?.length ?? 0}
                  next={loadMoreComments}
                  hasMore={Boolean(
                    commentsPagination?.hasMore &&
                    !areCommentsLoading &&
                    !commentError
                  )}
                  loader={
                    <div role="status" className="flex justify-center py-4">
                      <Spinner className="size-5" />
                      <span className="sr-only">Loading more comments...</span>
                    </div>
                  }
                  endMessage={null}
                  scrollableTarget={commentsScrollId}
                  scrollThreshold="150px"
                >
                  <div className="space-y-4">
                    {comments?.map((comment) => (
                      <CommentItem
                        key={comment.id}
                        comment={comment}
                        currentUserId={currentUser?.id}
                        dispatch={dispatch}
                        isActionLoading={isCommentActionLoading}
                        scrollableTargetId={commentsScrollId}
                        onCommentCountChange={updateCommentCount}
                      />
                    ))}
                  </div>
                </InfiniteScroll>
              </div>

              <form
                onSubmit={submitComment}
                className="flex shrink-0 items-center gap-3 border-t p-4"
              >
                <input
                  ref={mediaInputRef}
                  type="file"
                  accept="image/*,video/*"
                  className="sr-only"
                  aria-label="Choose comment media"
                  onChange={(event) => setCommentMedia(event.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  onClick={() => mediaInputRef.current?.click()}
                  aria-label="Upload media"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition hover:bg-indigo-50 hover:text-indigo-600"
                >
                  <ImagePlus className="size-4" />
                </button>
                {commentMedia && (
                  <span className="max-w-24 truncate text-xs text-muted-foreground">
                    {commentMedia.name}
                  </span>
                )}
                <input
                  type="text"
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                  placeholder="Add a comment..."
                  aria-label="Add a comment"
                  className="min-w-0 flex-1 rounded-full bg-muted px-4 py-2 text-sm outline-none placeholder:text-muted-foreground"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim() || isCommentActionLoading}
                  className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-700 disabled:opacity-40"
                >
                  Send
                </button>
              </form>
            </section>
          </div>
        </DrawerContent>
      </Drawer>
    </article>
  );
}
