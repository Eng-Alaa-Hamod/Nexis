import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  CalendarDays,
  Lock,
  Plus,
  Settings,
  Share2,
  UserCheck,
  UserPlus,
  UserRoundX,
  X,
} from "lucide-react";
import Post from "@/components/post/Post";
import PostSkeleton from "@/components/post/PostSkeleton";
import ShareButton from "@/components/share/ShareButton";
import ConfirmActionDialog from "@/components/ui/confirm-action-dialog";
import EmptyState from "@/components/ui/empty-state";
import InlineAlert from "@/components/ui/inline-alert";
import Spinner from "@/components/spinner/spinner";
import { blockUser } from "@/store/block/blockSlice";
import { getUserPosts } from "@/store/post/postSlice";
import { getUserById } from "@/store/user/userSlice";
import {
  checkFollowStatus,
  followUser,
  getFollowers,
  getFollowing,
  unfollowUser,
} from "@/store/follow/followSlice";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonText } from "@/components/ui/skeleton-text";
import signBackground from "@/assets/sign.jpg";
import InfiniteScroll from "react-infinite-scroll-component";
import { format } from "date-fns";
import { openImageViewer } from "@/utils/imageViewer";

const ProfileHeaderSkeleton = () => (
  <section
    role="status"
    aria-busy="true"
    className="mb-5 overflow-hidden rounded-2xl border bg-card"
  >
    <span className="sr-only">Loading profile...</span>
    <div aria-hidden="true">
      <Skeleton className="h-44 w-full rounded-none sm:h-52" />
      <div className="px-5 pb-5">
        <div className="-mt-16 flex items-end justify-between gap-3">
          <Skeleton className="size-32 shrink-0 rounded-full border-4 border-card sm:size-36" />
          <div className="mb-1 flex gap-2">
            <Skeleton className="h-9 w-24 rounded-full" />
            <Skeleton className="h-9 w-20 rounded-full" />
          </div>
        </div>
        <div className="mt-3 space-y-2">
          <Skeleton className="h-6 w-40 max-w-full" />
          <Skeleton className="h-4 w-28 max-w-full" />
          <Skeleton className="mt-3 h-4 w-full max-w-sm" />
        </div>
        <div className="mt-5 grid grid-cols-3 divide-x divide-border border-y py-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="flex flex-col items-center gap-2 px-2">
              <Skeleton className="h-5 w-8" />
              <Skeleton className="h-3 w-14 max-w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
);

const Profile = () => {
  const { userId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [followList, setFollowList] = useState(null);
  const {
    userPosts,
    userPostsTotal,
    userPostsPage,
    userPostsRequestedPage,
    hasMoreUserPosts,
    isUserPostsLoading,
    userPostsError,
  } = useSelector((state) => state.post);
  const {
    user: loggedUser,
    viewedUser,
    isLoading: isUserLoading,
    error: userError,
  } = useSelector((state) => state.user);
  const { isBlocking } = useSelector((state) => state.block);
  const {
    followers,
    following,
    followStatuses,
    isLoadingFollowers,
    isLoadingFollowing,
    followersPage,
    followersRequestedPage,
    hasMoreFollowers,
    followingPage,
    followingRequestedPage,
    hasMoreFollowing,
    error: followError,
    isActionLoading,
  } = useSelector((state) => state.follow);
  const followStatus = followStatuses[userId] ?? "NONE";
  const isOwnProfile = loggedUser?.id === userId;

  const openFollowList = (type) => {
    setFollowList(type);
    if (type === "followers") {
      dispatch(getFollowers({ userId, page: 1 }));
    } else {
      dispatch(getFollowing({ userId, page: 1 }));
    }
  };

  useEffect(() => {
    dispatch(getUserPosts({ userId, page: 1 }));
    dispatch(getUserById(userId));
    dispatch(checkFollowStatus({ userId }));
  }, [dispatch, userId]);

  const toggleFollow = async () => {
    if (isActionLoading || isBlocking) return;
    if (followStatus === "FOLLOWING" || followStatus === "REQUESTED") {
      await dispatch(unfollowUser({ userId })).unwrap();
    } else {
      await dispatch(followUser({ userId })).unwrap();
    }
    dispatch(getUserById(userId));
  };

  const handleBlock = async () => {
    await dispatch(blockUser({ userId })).unwrap();
    navigate("/feed");
  };

  const profile = viewedUser?.id === userId ? viewedUser : null;
  const isPrivateLocked =
    !profile &&
    Boolean(userError && /accepted follower/i.test(userError));
  const fullName = profile
    ? `${profile.firstName} ${profile.secondName}`.trim()
    : "";
  const fallbackName = fullName ? fullName.slice(0, 2).toUpperCase() : "?";
  const joinedDate = profile?.createdAt
    ? format(new Date(profile.createdAt), "MMMM yyyy")
    : "";

  const list = followList === "followers" ? followers : following;
  const isListLoading =
    followList === "followers" ? isLoadingFollowers : isLoadingFollowing;
  const listPage = followList === "followers" ? followersPage : followingPage;
  const listRequestedPage =
    followList === "followers"
      ? followersRequestedPage
      : followingRequestedPage;
  const hasMoreFollowList =
    followList === "followers" ? hasMoreFollowers : hasMoreFollowing;

  const loadMoreFollowList = () => {
    if (followList === "followers") {
      dispatch(getFollowers({ userId, page: listPage + 1 }));
    } else if (followList === "following") {
      dispatch(getFollowing({ userId, page: listPage + 1 }));
    }
  };
  const loadMoreUserPosts = () =>
    dispatch(getUserPosts({ userId, page: userPostsPage + 1 }));

  return (
    <main className="mx-auto w-full px-4 py-6">
      {isUserLoading && !profile && <ProfileHeaderSkeleton />}
      {userError && !isPrivateLocked && (
        <InlineAlert
          message={userError}
          onRetry={() => dispatch(getUserById(userId))}
          className="mb-4"
        />
      )}

      {isPrivateLocked && (
        <section className="mb-5 rounded-2xl border bg-card px-5 py-10 text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-muted">
            <Lock className="size-7 text-muted-foreground" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-lg font-bold">This account is private</h1>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Follow this account to see their profile and posts.
          </p>
          <button
            type="button"
            onClick={toggleFollow}
            disabled={isActionLoading || isBlocking}
            className={`mt-5 inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
              followStatus === "NONE"
                ? "bg-indigo-600 text-white hover:bg-indigo-700"
                : "border border-slate-300 bg-background text-foreground hover:bg-muted"
            }`}
          >
            {isActionLoading ? (
              <Spinner className="size-4 shrink-0" />
            ) : followStatus === "FOLLOWING" ? (
              <UserCheck className="size-4" />
            ) : (
              <UserPlus className="size-4" />
            )}
            {followStatus === "FOLLOWING"
              ? "Following"
              : followStatus === "REQUESTED"
                ? "Requested"
                : "Follow"}
          </button>
        </section>
      )}

      {profile && (
        <section className="mb-5 overflow-hidden rounded-2xl border bg-card">
          <div className="h-48 overflow-hidden bg-muted sm:h-52">
            <button
              type="button"
              className="h-full w-full cursor-zoom-in"
              onClick={() =>
                openImageViewer(
                  profile.coverUrl || signBackground,
                  `${fullName}'s cover photo`,
                )
              }
              aria-label="View cover photo"
            >
              <img
                src={profile.coverUrl || signBackground}
                alt=""
                className="h-full w-full object-cover"
              />
            </button>
          </div>

          <div className="px-5 pb-5">
            <div className="-mt-16 flex items-end justify-between">
              {profile.avatarUrl ? (
                <button
                  type="button"
                  className="cursor-zoom-in rounded-full"
                  onClick={() =>
                    openImageViewer(profile.avatarUrl, `${fullName}'s profile photo`)
                  }
                  aria-label="View profile photo"
                >
                  <Avatar className="size-32 border-4 border-card sm:size-36">
                    <AvatarImage src={profile.avatarUrl} alt={fullName} />
                    <AvatarFallback className="text-xl font-semibold">
                      {fallbackName}
                    </AvatarFallback>
                  </Avatar>
                </button>
              ) : (
                <Avatar className="size-32 border-4 border-card sm:size-36">
                  <AvatarFallback className="text-xl font-semibold">
                    {fallbackName}
                  </AvatarFallback>
                </Avatar>
              )}

              {isOwnProfile ? (
                <div className="mb-1 flex items-center gap-2">
                  <Link
                    to="/posts/create"
                    className="ml-auto hidden items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-card sm:flex"
                  >
                    <Plus className="size-4" />
                    Add post
                  </Link>
                  <Link
                    to="/settings/account"
                    className="inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold hover:bg-muted"
                  >
                    <Settings className="size-4" />
                    Edit profile
                  </Link>
                  <ShareButton
                    url={`${window.location.origin}/users/${profile.id}`}
                    title={`Check out ${fullName}'s profile on Nexis`}
                    ariaLabel="Share profile"
                    className="inline-flex size-9 items-center justify-center rounded-full border text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  >
                    <Share2 className="size-4" />
                  </ShareButton>
                </div>
              ) : (
                <div className="mb-1 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={toggleFollow}
                    disabled={isActionLoading || isBlocking}
                    className={`inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      followStatus === "NONE"
                        ? "bg-indigo-600 text-white hover:bg-indigo-700"
                        : "border border-slate-300 bg-background text-foreground hover:bg-muted"
                    }`}
                  >
                    {isActionLoading ? (
                      <Spinner className="size-4 shrink-0" />
                    ) : followStatus === "FOLLOWING" ? (
                      <UserCheck className="size-4" />
                    ) : (
                      <UserPlus className="size-4" />
                    )}
                    {followStatus === "FOLLOWING"
                      ? "Following"
                      : followStatus === "REQUESTED"
                        ? "Requested"
                        : "Follow"}
                  </button>
                  <ConfirmActionDialog
                    trigger={
                      <button
                        type="button"
                        disabled={isBlocking || isActionLoading}
                        className="inline-flex h-9 items-center gap-2 rounded-full border border-rose-300 bg-rose-50 px-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <UserRoundX className="size-4" />
                        Block
                      </button>
                    }
                    icon={UserRoundX}
                    title={`Block ${fullName || "this user"}?`}
                    description="They won't be able to interact with you. You can unblock them later in your settings."
                    confirmLabel="Block user"
                    pendingLabel="Blocking..."
                    disabled={isBlocking || isActionLoading}
                    onConfirm={handleBlock}
                  />
                  <ShareButton
                    url={`${window.location.origin}/users/${profile.id}`}
                    title={`Check out ${fullName}'s profile on Nexis`}
                    ariaLabel="Share profile"
                    className="inline-flex size-9 items-center justify-center rounded-full border text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  >
                    <Share2 className="size-4" />
                  </ShareButton>
                </div>
              )}
            </div>

            <div className="mt-3">
              <div className="flex items-center gap-1.5">
                <h1 className="text-xl font-bold">{fullName}</h1>
                {profile.isPrivate && (
                  <Lock className="size-4 text-muted-foreground" />
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                @{profile.username}
              </p>
              {profile.bio && (
                <p className="mt-3 whitespace-pre-wrap text-sm">
                  {profile.bio}
                </p>
              )}
              {joinedDate && (
                <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarDays className="size-4" />
                  Joined {joinedDate}
                </p>
              )}
            </div>

            <div className="mt-5 grid grid-cols-3 divide-x divide-border border-y py-3">
              <button
                type="button"
                className="flex flex-col items-center gap-0.5 text-sm"
                onClick={() => openFollowList("followers")}
              >
                <strong className="text-base">
                  {profile.stats?.followers ?? 0}
                </strong>
                <span className="text-muted-foreground">Followers</span>
              </button>
              <button
                type="button"
                className="flex flex-col items-center gap-0.5 text-sm"
                onClick={() => openFollowList("following")}
              >
                <strong className="text-base">
                  {profile.stats?.following ?? 0}
                </strong>
                <span className="text-muted-foreground">Following</span>
              </button>
              <div className="flex flex-col items-center gap-0.5 text-sm">
                <strong className="text-base">
                  {profile.stats?.posts ?? userPostsTotal}
                </strong>
                <span className="text-muted-foreground">Posts</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {isUserPostsLoading && userPosts.length === 0 && (
        <div role="status" aria-busy="true" className="mb-5 space-y-5">
          <span className="sr-only">Loading posts...</span>
          {Array.from({ length: 2 }, (_, index) => (
            <PostSkeleton key={index} />
          ))}
        </div>
      )}
      {!isUserPostsLoading && userPostsError && !isPrivateLocked && (
        <InlineAlert
          message={userPostsError}
          onRetry={() =>
            dispatch(
              getUserPosts({
                userId,
                page: userPostsRequestedPage || 1,
              }),
            )
          }
          className="my-4"
        />
      )}
      {!isUserPostsLoading && !userPostsError && !isPrivateLocked && userPosts.length === 0 && (
        <EmptyState
          title="No posts yet"
          description={
            isOwnProfile
              ? "Share your first post with your community."
              : undefined
          }
          action={
            isOwnProfile ? (
              <Link
                to="/posts/create"
                className="inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Create a post
              </Link>
            ) : undefined
          }
        />
      )}

      <InfiniteScroll
        dataLength={userPosts.length}
        next={loadMoreUserPosts}
        hasMore={hasMoreUserPosts && !isUserPostsLoading && !userPostsError}
        loader={
          <div role="status" className="flex justify-center py-4">
            <Spinner className="size-5" />
            <span className="sr-only">Loading more posts...</span>
          </div>
        }
        endMessage={null}
        scrollThreshold="300px"
      >
        {userPosts.map((post) => (
          <div key={post.id} className="mb-4 last:mb-0">
            <Post post={post} canEdit={isOwnProfile} />
          </div>
        ))}
      </InfiniteScroll>

      <Drawer
        showSwipeHandle
        open={Boolean(followList)}
        onOpenChange={(open) => {
          if (!open) setFollowList(null);
        }}
      >
        <DrawerContent className="mx-auto h-[75vh] w-full max-w-lg p-0 md:max-w-xl">
          <div className="flex h-full min-h-0 flex-col">
            <header className="flex shrink-0 items-center justify-between border-b px-4 py-3">
              <div>
                <DrawerTitle>
                  {followList === "followers" ? "Followers" : "Following"}
                </DrawerTitle>
                <DrawerDescription className="sr-only">
                  {followList === "followers"
                    ? "Accounts following this user"
                    : "Accounts followed by this user"}
                </DrawerDescription>
              </div>
              <DrawerClose
                aria-label="Close"
                className="rounded-full p-2 hover:bg-muted"
              >
                <X className="size-5" />
              </DrawerClose>
            </header>
            <div
              id="profile-follow-list-scroll"
              className="min-h-0 flex-1 overflow-y-auto"
            >
              {isListLoading && list.length === 0 && (
                <div
                  role="status"
                  aria-busy="true"
                  className="space-y-1 px-4 py-2"
                >
                  <span className="sr-only">
                    Loading{" "}
                    {followList === "followers" ? "followers" : "following"}...
                  </span>
                  {Array.from({ length: 5 }, (_, index) => (
                    <div
                      key={index}
                      aria-hidden="true"
                      className="flex items-center gap-3 py-3"
                    >
                      <Skeleton className="size-10 shrink-0 rounded-full" />
                      <SkeletonText className="flex-1 max-w-none" />
                    </div>
                  ))}
                </div>
              )}
              {followError && (
                <InlineAlert
                  message={followError}
                  onRetry={() =>
                    followList === "followers"
                      ? dispatch(
                          getFollowers({
                            userId,
                            page: listRequestedPage || 1,
                          }),
                        )
                      : dispatch(
                          getFollowing({
                            userId,
                            page: listRequestedPage || 1,
                          }),
                        )
                  }
                  className="mx-4 my-3"
                />
              )}
              {!isListLoading && list.length === 0 && !followError && (
                <EmptyState
                  title={
                    followList === "followers"
                      ? "No followers yet"
                      : "Not following anyone yet"
                  }
                  className="mx-4 my-3 border-0"
                />
              )}
              <InfiniteScroll
                key={followList}
                dataLength={list.length}
                next={loadMoreFollowList}
                hasMore={Boolean(
                  followList &&
                  hasMoreFollowList &&
                  !isListLoading &&
                  !followError,
                )}
                loader={
                  <div role="status" className="flex justify-center py-4">
                    <Spinner className="size-5" />
                    <span className="sr-only">Loading more accounts...</span>
                  </div>
                }
                endMessage={null}
                scrollableTarget="profile-follow-list-scroll"
                scrollThreshold="150px"
              >
                {list.map((listedUser) => {
                  const name =
                    `${listedUser.firstName} ${listedUser.secondName}`.trim();
                  return (
                    <button
                      type="button"
                      key={listedUser.id}
                      onClick={() => {
                        setFollowList(null);
                        navigate(`/users/${listedUser.id}`);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted"
                    >
                      <Avatar>
                        {listedUser.avatarUrl && (
                          <AvatarImage src={listedUser.avatarUrl} alt={name} />
                        )}
                        <AvatarFallback>
                          {name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{name}</p>
                        <p className="truncate text-sm text-muted-foreground">
                          @{listedUser.username}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </InfiniteScroll>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </main>
  );
};

export default Profile;
