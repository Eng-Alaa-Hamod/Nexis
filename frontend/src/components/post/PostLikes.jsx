import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { UserRound, X } from "lucide-react";
import { getPostLikes } from "@/store/post/postSlice";
import { Skeleton } from "@/components/ui/skeleton";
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

export default function PostLikes({ postId, authorName, total }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const likesData = useSelector((state) => state.post.postLikes[postId]);
  const likesScrollId = `post-likes-scroll-${postId}`;

  const openLikes = () => {
    setIsOpen(true);
    dispatch(getPostLikes({ postId, page: 1 }));
  };

  return (
    <>
      <button
        type="button"
        onClick={openLikes}
        aria-label={`Show likes for this post (${total})`}
        className="mt-2 text-sm font-semibold hover:text-red-950"
      >
        {total.toLocaleString()} likes
      </button>

      <Drawer
        showSwipeHandle
        open={isOpen}
        onOpenChange={setIsOpen}
      >
        <DrawerContent
          className="mx-auto h-[calc(100dvh-1rem)] w-full max-w-none [--drawer-content-max-height:calc(100dvh-1rem)] p-0 md:h-[84vh] md:max-w-[min(90vw,1024px)] md:[--drawer-content-max-height:84vh]"
        >
          <div className="flex h-full min-h-0 flex-col">
            <header className="flex shrink-0 items-center justify-between border-b px-4 py-3">
              <div>
                <DrawerTitle>Likes</DrawerTitle>
                <DrawerDescription className="sr-only">
                  People who liked {authorName}&apos;s post
                </DrawerDescription>
              </div>
              <DrawerClose
                aria-label="Close likes"
                className="rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X className="size-5" />
              </DrawerClose>
            </header>

            <div
              id={likesScrollId}
              className="min-h-0 flex-1 overflow-y-auto p-4"
            >
              {likesData?.isLoading && !likesData?.likes?.length && (
                <div role="status" aria-busy="true" className="space-y-4">
                  <span className="sr-only">Loading likes...</span>
                  {Array.from({ length: 5 }, (_, index) => (
                    <div key={index} aria-hidden="true" className="flex items-center gap-3">
                      <Skeleton className="size-10 shrink-0 rounded-full" />
                      <SkeletonText />
                    </div>
                  ))}
                </div>
              )}
              {likesData?.error && (
                <div className="space-y-2">
                  <p role="alert" className="text-sm text-destructive">
                    {likesData.error}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch(
                        getPostLikes({
                          postId,
                          page: likesData.requestedPage || 1,
                        })
                      )
                    }
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    Try again
                  </button>
                </div>
              )}
              {!likesData?.isLoading && !likesData?.error &&
                likesData?.likes?.length === 0 && (
                  <p className="text-sm text-muted-foreground">No likes yet.</p>
                )}
              <InfiniteScroll
                key={`${postId}-${isOpen}`}
                dataLength={likesData?.likes?.length ?? 0}
                next={() =>
                  dispatch(
                    getPostLikes({
                      postId,
                      page: (likesData?.page ?? 0) + 1,
                    })
                  )
                }
                hasMore={Boolean(
                  likesData?.hasMore &&
                  !likesData?.isLoading &&
                  !likesData?.error
                )}
                loader={
                  <div role="status" className="flex justify-center py-4">
                    <Spinner className="size-5" />
                    <span className="sr-only">Loading more likes...</span>
                  </div>
                }
                endMessage={null}
                scrollableTarget={likesScrollId}
                scrollThreshold="120px"
              >
                {likesData?.likes?.map(({ user }) => {
                  const name =
                    `${user.firstName ?? ""} ${user.secondName ?? ""}`.trim() ||
                    user.username ||
                    "User";

                  return (
                    <div key={user.id} className="mb-3 flex items-center gap-3">
                      {user.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt=""
                          className="size-10 rounded-full object-cover"
                          loading="lazy"
                          decoding="async"
                          fetchPriority="low"
                        />
                      ) : (
                        <span className="flex size-10 items-center justify-center rounded-full bg-muted">
                          <UserRound className="size-5 text-muted-foreground" />
                        </span>
                      )}
                      <button
                        type="button"
                        className="min-w-0 text-left"
                        onClick={() => navigate(`/users/${user.id}`)}
                      >
                        <p className="truncate text-sm font-semibold">{name}</p>
                        {user.username && (
                          <p className="truncate text-xs text-muted-foreground">
                            @{user.username}
                          </p>
                        )}
                      </button>
                    </div>
                  );
                })}
              </InfiniteScroll>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
