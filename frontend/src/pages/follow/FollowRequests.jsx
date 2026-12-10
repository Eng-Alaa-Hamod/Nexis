import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Check, Clock3, UserRound, X } from "lucide-react";
import Spinner from "@/components/spinner/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonText } from "@/components/ui/skeleton-text";
import EmptyState from "@/components/ui/empty-state";
import InlineAlert from "@/components/ui/inline-alert";
import InfiniteScroll from "react-infinite-scroll-component";
import {
  acceptFollowRequest,
  getFollowRequests,
  rejectFollowRequest,
} from "@/store/follow/followSlice";

const FollowRequests = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    requests,
    requestsPage,
    requestsRequestedPage,
    hasMoreRequests,
    isLoadingRequests,
    isActionLoading,
    error,
  } = useSelector((state) => state.follow);
  const [processingRequest, setProcessingRequest] = useState(null);

  useEffect(() => {
    dispatch(getFollowRequests());
  }, [dispatch]);

  const respondToRequest = (action, userId, actionType) => {
    if (isActionLoading) return;
    setProcessingRequest({ userId, actionType });
    dispatch(action({ userId })).finally(() => setProcessingRequest(null));
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <header className="mb-6">
        <div className="flex items-start gap-3">
          <span className="mt-1 grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
            <UserRound className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Follow requests
            </h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Review people who want to follow you.
            </p>
          </div>
        </div>
      </header>

      {error && (
        <InlineAlert
          message={error}
          onRetry={() =>
            dispatch(getFollowRequests({ page: requestsRequestedPage || 1 }))
          }
          className="mb-4 p-4"
        />
      )}

      {isLoadingRequests && requests.length === 0 ? (
        <div role="status" aria-busy="true" className="space-y-3">
          <span className="sr-only">Loading follow requests...</span>
          {Array.from({ length: 4 }, (_, index) => (
            <article
              key={index}
              aria-hidden="true"
              className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Skeleton className="size-12 shrink-0 rounded-full" />
                <SkeletonText className="flex-1 max-w-none" />
              </div>
              <div className="flex shrink-0 gap-2">
                <Skeleton className="h-9 w-24 rounded-full" />
                <Skeleton className="h-9 w-24 rounded-full" />
              </div>
            </article>
          ))}
        </div>
      ) : requests.length === 0 ? (
        error ? null : (
          <EmptyState
            title="No pending requests"
            description="New follow requests will appear here."
            icon={Clock3}
            className="py-14"
          />
        )
      ) : (
        <section aria-label="Pending follow requests" className="space-y-3">
          <InfiniteScroll
            dataLength={requests.length}
            next={() => dispatch(getFollowRequests({ page: requestsPage + 1 }))}
            hasMore={hasMoreRequests && !isLoadingRequests && !error}
            loader={
              <div role="status" className="flex justify-center py-4">
                <Spinner className="size-5" />
                <span className="sr-only">Loading more requests...</span>
              </div>
            }
            endMessage={null}
            scrollThreshold="200px"
          >
            {requests.map(({ follower, createdAt }) => {
              const fullName =
                `${follower.firstName ?? ""} ${follower.secondName ?? ""}`.trim() ||
                follower.username;
              const isProcessing = processingRequest?.userId === follower.id;

              return (
                <article
                  key={follower.id}
                  className="mb-3 flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center"
                >
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    onClick={() => navigate(`/users/${follower.id}`)}
                    aria-label={`View ${fullName}'s profile`}
                  >
                    <div className="size-12 shrink-0 overflow-hidden rounded-full bg-muted">
                      {follower.avatarUrl ? (
                        <img
                          src={follower.avatarUrl}
                          alt=""
                          className="size-full object-cover"
                        />
                      ) : (
                        <UserRound className="m-3 size-6 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{fullName}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        @{follower.username}
                      </p>
                      {createdAt && (
                        <time
                          dateTime={createdAt}
                          className="mt-1 block text-xs text-muted-foreground"
                        >
                          Requested {new Date(createdAt).toLocaleDateString()}
                        </time>
                      )}
                    </div>
                  </button>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-full bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
                      onClick={() =>
                        respondToRequest(acceptFollowRequest, follower.id, "accept")
                      }
                      disabled={isActionLoading}
                    >
                      {isProcessing && processingRequest.actionType === "accept" ? (
                        <Spinner className="size-4 shrink-0 text-white" />
                      ) : (
                        <Check className="size-4" />
                      )}
                      Accept
                    </button>
                    <button
                      type="button"
                      className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-full border border-destructive/40 px-4 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
                      onClick={() =>
                        respondToRequest(rejectFollowRequest, follower.id, "reject")
                      }
                      disabled={isActionLoading}
                    >
                      {isProcessing && processingRequest.actionType === "reject" ? (
                        <Spinner className="size-4 shrink-0" />
                      ) : (
                        <X className="size-4" />
                      )}
                      Decline
                    </button>
                  </div>
                </article>
              );
            })}
          </InfiniteScroll>
        </section>
      )}
    </main>
  );
};

export default FollowRequests;
