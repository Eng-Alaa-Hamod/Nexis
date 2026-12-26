import { useState } from "react";
import { useSelector } from "react-redux";
import { Heart, MessageCircleReply, Pencil, Trash2, UserRound } from "lucide-react";
import {
  deleteComment,
  getCommentReplies,
  replyToComment,
  toggleLikeComment,
  updateComment,
} from "@/store/comment/commentSlice";
import ConfirmActionDialog from "@/components/ui/confirm-action-dialog";
import { useNavigate } from "react-router-dom";
import { openImageViewer } from "@/utils/imageViewer";
import InfiniteScroll from "react-infinite-scroll-component";
import Spinner from "@/components/spinner/spinner";

export default function CommentItem({
  comment,
  currentUserId,
  dispatch,
  noReply = false,
  isActionLoading,
  depth = 0,
  scrollableTargetId,
  onCommentCountChange,
}) {
  const navigate = useNavigate();
  const [isReplying, setIsReplying] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [editText, setEditText] = useState(comment.content);
  const [actionError, setActionError] = useState("");
  const [areRepliesOpen, setAreRepliesOpen] = useState(false);
  const replyState = useSelector(
    (state) => state.comment.repliesByCommentId[comment.id]
  );
  const replies = replyState?.items ?? [];
  const isAuthor =
    Boolean(currentUserId) &&
    currentUserId === (comment.authorId ?? comment.author?.id);

  const submitReply = (event) => {
    event.preventDefault();
    const content = replyText.trim();
    if (!content) return;

    setActionError("");
    dispatch(replyToComment({ parentId: comment.id, content }))
      .unwrap()
      .then(() => {
        onCommentCountChange(1);
        setReplyText("");
        setIsReplying(false);
        setAreRepliesOpen(true);
        if (!replyState) {
          dispatch(getCommentReplies({ commentId: comment.id, page: 1 }));
        }
      })
      .catch((message) => setActionError(message));
  };

  const submitEdit = (event) => {
    event.preventDefault();
    const content = editText.trim();
    if (!content) return;

    setActionError("");
    dispatch(updateComment({ id: comment.id, content }))
      .unwrap()
      .then(() => setIsEditing(false))
      .catch((message) => setActionError(message));
  };

  const toggleLike = () => {
    setActionError("");
    dispatch(toggleLikeComment(comment.id))
      .unwrap()
      .catch((message) => setActionError(message));
  };

  const handleDelete = () => {
    setActionError("");
    return dispatch(deleteComment(comment.id))
      .unwrap()
      .then(() => {
        onCommentCountChange(
          -(1 + (noReply ? 0 : (comment._count?.replies ?? 0)))
        );
      });
  };

  const toggleReplies = () => {
    if (!areRepliesOpen && !replyState) {
      dispatch(getCommentReplies({ commentId: comment.id, page: 1 }));
    }
    setAreRepliesOpen((open) => !open);
  };

  return (
    <div className={depth > 0 ? "ml-6 border-l pl-3" : ""}>
      <div className="flex items-start gap-3">
        {comment.author?.avatarUrl ? (
          <img
            src={comment.author.avatarUrl}
            alt=""
            className="my-2 size-9 shrink-0 rounded-full object-cover"
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />
        ) : (
          <span className="my-2 flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
            <UserRound className="size-4 text-muted-foreground" />
          </span>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          {isEditing ? (
            <form onSubmit={submitEdit} className="flex items-center gap-2">
              <input
                autoFocus
                value={editText}
                onChange={(event) => setEditText(event.target.value)}
                aria-label="Edit comment"
                className="min-w-0 flex-1 rounded-xl bg-muted px-3 py-2 text-sm outline-none"
              />
              <button
                type="submit"
                disabled={!editText.trim() || isActionLoading}
                className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-700 disabled:opacity-40"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-sm text-muted-foreground"
              >
                Cancel
              </button>
            </form>
          ) : (
            <p className="w-fit max-w-full whitespace-pre-wrap rounded-2xl bg-muted px-3 py-2 text-sm leading-5">
              <span className="mr-2 cursor-pointer font-semibold" onClick={() => navigate(`/users/${comment.author?.id}`)}>
                {comment.author?.username || comment.author?.firstName || "User"}
              </span>
              <br />
              {comment.content}
            </p>
          )}
          {comment.imageUrl && (
            <img
              src={comment.imageUrl}
              alt="Comment attachment"
              title="Click to view full size"
              onClick={() => openImageViewer(comment.imageUrl, "Comment attachment")}
              className="block max-h-72 max-w-full cursor-zoom-in rounded-xl object-contain"
              loading="lazy"
              decoding="async"
              fetchPriority="low"
            />
          )}
          {comment.videoUrl && (
            <video
              src={comment.videoUrl}
              controls
              preload="none"
              className="block max-h-72 max-w-full rounded-xl bg-black"
            />
          )}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleLike}
              disabled={isActionLoading}
              aria-label={comment.isLiked ? "Unlike comment" : "Like comment"}
              aria-pressed={Boolean(comment.isLiked)}
              className={`inline-flex items-center gap-1 text-xs transition disabled:opacity-50 ${comment.isLiked ? "text-rose-500" : "text-muted-foreground hover:text-rose-500"
                }`}
            >
              <Heart className="size-3.5" fill={comment.isLiked ? "currentColor" : "none"} />
              {(comment._count?.likes ?? 0).toLocaleString()}
            </button>
            {noReply ?
              null
              :
              <button
                type="button"
                onClick={() => {
                  setActionError("");
                  setIsReplying((open) => !open);
                }}
                className="text-xs text-muted-foreground transition hover:text-foreground"
              >
                Reply
              </button>
            }
            {!noReply && (comment._count?.replies ?? 0) > 0 && (
              <button
                type="button"
                onClick={toggleReplies}
                aria-expanded={areRepliesOpen}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground transition hover:text-foreground"
              >
                <MessageCircleReply className="size-3.5" />
                {areRepliesOpen ? "Hide replies" : `View ${comment._count.replies} replies`}
              </button>
            )}

            {isAuthor && !isEditing && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditText(comment.content);
                    setActionError("");
                    setIsEditing(true);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground transition hover:text-foreground"
                >
                  <Pencil className="size-3" />
                  Edit
                </button>
                <ConfirmActionDialog
                  trigger={
                    <button
                      type="button"
                      disabled={isActionLoading}
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground transition hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 className="size-3" />
                      Delete
                    </button>
                  }
                  icon={Trash2}
                  title="Delete this comment?"
                  description="This comment will be permanently deleted. This action cannot be undone."
                  confirmLabel="Delete comment"
                  pendingLabel="Deleting..."
                  disabled={isActionLoading}
                  onConfirm={handleDelete}
                />
              </>
            )}
          </div>
          {actionError && (
            <p role="alert" className="text-xs text-destructive">
              {actionError}
            </p>
          )}
          {isReplying && (
            <form onSubmit={submitReply} className="flex items-center gap-2">
              <input
                autoFocus
                value={replyText}
                onChange={(event) => setReplyText(event.target.value)}
                placeholder="Write a reply..."
                aria-label="Write a reply"
                className="min-w-0 flex-1 rounded-full bg-muted px-3 py-2 text-sm outline-none"
              />
              <button
                type="submit"
                disabled={!replyText.trim() || isActionLoading}
                className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-700 disabled:opacity-40"
              >
                Send
              </button>
            </form>
          )}
          {areRepliesOpen && (
            <div className="mt-2 space-y-2 border-l pl-3">
              {replyState?.error && (
                <div className="text-xs">
                  <p role="alert" className="text-destructive">{replyState.error}</p>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch(
                        getCommentReplies({
                          commentId: comment.id,
                          page: (replyState.page ?? 0) + 1,
                        })
                      )
                    }
                    className="mt-1 font-semibold underline"
                  >
                    Try again
                  </button>
                </div>
              )}
              {replyState?.isLoading && replies.length === 0 && (
                <div role="status" className="flex justify-center py-2">
                  <Spinner className="size-4" />
                  <span className="sr-only">Loading replies...</span>
                </div>
              )}
              {!replyState?.isLoading && !replyState?.error && replies.length === 0 && (
                <p className="text-xs text-muted-foreground">No replies yet.</p>
              )}
              <InfiniteScroll
                dataLength={replies.length}
                next={() =>
                  dispatch(
                    getCommentReplies({
                      commentId: comment.id,
                      page: (replyState?.page ?? 0) + 1,
                    })
                  )
                }
                hasMore={Boolean(
                  replyState?.hasMore &&
                  !replyState?.isLoading &&
                  !replyState?.error
                )}
                loader={
                  <div role="status" className="flex justify-center py-2">
                    <Spinner className="size-4" />
                    <span className="sr-only">Loading more replies...</span>
                  </div>
                }
                endMessage={null}
                scrollableTarget={scrollableTargetId}
                scrollThreshold="120px"
              >
                {replies.map((reply) => (
                  <CommentItem
                    key={reply.id}
                    comment={reply}
                    currentUserId={currentUserId}
                    dispatch={dispatch}
                    noReply
                    isActionLoading={isActionLoading}
                    depth={depth + 1}
                    scrollableTargetId={scrollableTargetId}
                    onCommentCountChange={onCommentCountChange}
                  />
                ))}
              </InfiniteScroll>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}