
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  Camera,
  ImageUp,
  KeyRound,
  LogOut,
  Settings,
  Shield,
  UserRound,
  UserRoundX,
} from "lucide-react";
import Spinner from "@/components/spinner/spinner";
import {
  updatePrivacy,
  updateUserCover,
  updateUserData,
  logout,
} from "@/store/user/userSlice";
import {
  getBlockedUsers,
  unblockUser,
} from "@/store/block/blockSlice";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonText } from "@/components/ui/skeleton-text";
import EmptyState from "@/components/ui/empty-state";
import InlineAlert from "@/components/ui/inline-alert";
import PasswordResetFlow from "@/components/auth/PasswordResetFlow.jsx";
import InfiniteScroll from "react-infinite-scroll-component";
import { useIsMobile } from "@/hooks/use-mobile";

const getErrorText = (error, fallback) =>
  typeof error === "string"
    ? error
    : error instanceof Error
      ? error.message
      : fallback;

const AccountSettings = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.user);
  const {
    blockedUsers,
    blockedUsersPage,
    blockedUsersRequestedPage,
    hasMoreBlockedUsers,
    isLoadingBlockedUsers,
    isUnblocking,
    error: blockedUsersError,
  } = useSelector((state) => state.block);
  const isMobile = useIsMobile();
  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [secondName, setSecondName] = useState(user?.secondName ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isSavingPrivacy, setIsSavingPrivacy] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState(null);
  const [coverFeedback, setCoverFeedback] = useState(null);
  const [privacyFeedback, setPrivacyFeedback] = useState(null);
  const [isBlockedDrawerOpen, setIsBlockedDrawerOpen] = useState(false);

  useEffect(() => {
    if (!avatarPreview) return undefined;
    return () => URL.revokeObjectURL(avatarPreview);
  }, [avatarPreview]);

  useEffect(() => {
    if (!coverPreview) return undefined;
    return () => URL.revokeObjectURL(coverPreview);
  }, [coverPreview]);

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    if (isSavingProfile) return;
    setProfileFeedback(null);
    setIsSavingProfile(true);

    try {
      await dispatch(
        updateUserData({
          firstName: firstName.trim(),
          secondName: secondName.trim(),
          bio: bio.trim(),
          ...(avatarFile ? { avatar: avatarFile } : {}),
        })
      ).unwrap();
      const updatedProfilePhoto = Boolean(avatarFile);
      setAvatarFile(null);
      setAvatarPreview(null);
      setProfileFeedback(null);
      toast.success(
        updatedProfilePhoto ? "Profile photo updated." : "Profile updated."
      );
    } catch (error) {
      setProfileFeedback(getErrorText(error, "Unable to update your profile."));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleCoverSelection = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || isUploadingCover) return;

    setCoverPreview(URL.createObjectURL(file));
    setCoverFeedback(null);
    setIsUploadingCover(true);
    try {
      await dispatch(updateUserCover(file)).unwrap();
      setCoverPreview(null);
      setCoverFeedback(null);
      toast.success("Cover image updated.");
    } catch (error) {
      setCoverPreview(null);
      setCoverFeedback(getErrorText(error, "Unable to update the cover image."));
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handlePrivacyChange = async () => {
    if (isSavingPrivacy) return;
    setPrivacyFeedback(null);
    setIsSavingPrivacy(true);
    try {
      await dispatch(updatePrivacy(!user?.isPrivate)).unwrap();
      setPrivacyFeedback(null);
      toast.success("Privacy setting updated.");
    } catch (error) {
      setPrivacyFeedback(getErrorText(error, "Unable to update your privacy setting."));
    } finally {
      setIsSavingPrivacy(false);
    }
  };

  const handleBlockedDrawerChange = (open) => {
    setIsBlockedDrawerOpen(open);
    if (open) dispatch(getBlockedUsers({ page: 1 }));
  };

  const loadMoreBlockedUsers = () => {
    if (!isLoadingBlockedUsers && hasMoreBlockedUsers && !blockedUsersError) {
      dispatch(getBlockedUsers({ page: blockedUsersPage + 1 }));
    }
  };

  const handleUnblock = (userId) => {
    dispatch(unblockUser({ userId }));
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login", { replace: true });
  };

  return (
    <main className="mx-auto w-full space-y-6 px-4 py-6">
      <header>
        <div className="flex items-start gap-3">
          <span className="mt-1 grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
            <Settings className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Account settings
            </h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Manage your profile and privacy preferences.
            </p>
          </div>
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border bg-card">
        <div className="relative h-40 bg-linear-to-r from-blue-200 via-indigo-100 to-violet-200 sm:h-48">
          {(coverPreview || user?.coverUrl) && (
            <img
              src={coverPreview || user.coverUrl}
              alt=""
              className="size-full object-cover"
            />
          )}
          <button
            type="button"
            onClick={() => coverInputRef.current?.click()}
            disabled={isUploadingCover}
            className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-2 rounded-full bg-black/60 px-4 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-black/75 disabled:opacity-60"
          >
            {isUploadingCover ? (
              <Spinner className="size-4 shrink-0 text-white" />
            ) : (
              <ImageUp className="size-4" />
            )}
            Change cover
          </button>
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleCoverSelection}
          />
        </div>
        {coverFeedback && (
          <p role="alert" className="px-5 pt-4 text-sm text-destructive">
            {coverFeedback}
          </p>
        )}

        <div className="px-5 pb-5">
          <div className="-mt-10 mb-5 flex items-end gap-4">
            <div className="relative size-24 shrink-0 rounded-full border-4 border-card bg-muted">
              <div className="size-full overflow-hidden rounded-full">
                {avatarPreview || user?.avatarUrl ? (
                  <img
                    src={avatarPreview || user.avatarUrl}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <UserRound className="m-5 size-12 text-muted-foreground" />
                )}
              </div>
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute bottom-0 right-0 grid size-8 place-items-center rounded-full border-2 border-card bg-indigo-600 text-white transition-colors hover:bg-indigo-700"
              >
                <Camera className="size-4" />
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setAvatarFile(file);
                  setAvatarPreview(file ? URL.createObjectURL(file) : null);
                  setProfileFeedback(null);
                  event.target.value = "";
                }}
              />
            </div>
            <div className="min-w-0 pb-1">
              <h2 className="truncate font-semibold">
                {[user?.firstName, user?.secondName].filter(Boolean).join(" ") ||
                  user?.username}
              </h2>
              <p className="truncate text-sm text-muted-foreground">
                @{user?.username}
              </p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm font-medium">
                First name
                <input
                  required
                  maxLength={80}
                  value={firstName}
                  onChange={(event) => {
                    setFirstName(event.target.value);
                    setProfileFeedback(null);
                  }}
                  className="h-10 w-full rounded-lg border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                />
              </label>
              <label className="space-y-1.5 text-sm font-medium">
                Second name
                <input
                  required
                  maxLength={80}
                  value={secondName}
                  onChange={(event) => {
                    setSecondName(event.target.value);
                    setProfileFeedback(null);
                  }}
                  className="h-10 w-full rounded-lg border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                />
              </label>
            </div>
            <label className="block space-y-1.5 text-sm font-medium">
              Bio
              <textarea
                maxLength={500}
                rows={4}
                value={bio}
                onChange={(event) => {
                  setBio(event.target.value);
                  setProfileFeedback(null);
                }}
                placeholder="Tell people a little about yourself"
                className="w-full resize-y rounded-lg border bg-background px-3 py-2 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              />
              <span className="block text-right text-xs font-normal text-muted-foreground">
                {bio.length}/500
              </span>
            </label>
            {profileFeedback && (
              <p role="alert" className="text-sm text-destructive">
                {profileFeedback}
              </p>
            )}
            <button
              type="submit"
              disabled={isSavingProfile}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSavingProfile && <Spinner className="size-4 shrink-0 text-white" />}
              {isSavingProfile ? "Saving..." : "Save profile"}
            </button>
          </form>
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
            <Shield className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Privacy</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {user?.isPrivate
                ? "Only approved followers can view your profile and posts."
                : "Anyone can view your public profile and posts."}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(user?.isPrivate)}
            aria-label="Private account"
            onClick={handlePrivacyChange}
            disabled={isSavingPrivacy}
            className={`relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${
              user?.isPrivate ? "bg-indigo-600" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${
                user?.isPrivate ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
        {privacyFeedback && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {privacyFeedback}
          </p>
        )}
      </section>

      <section className="rounded-2xl border bg-card p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
            <KeyRound className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Change password</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Update your password with a 6-digit code sent to your email.
            </p>
          </div>
        </div>
        <div className="mt-5">
          <PasswordResetFlow
            initialEmail={user?.email || ""}
            onSuccess={() => {}}
          />
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700">
          <UserRoundX className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Blocked users</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Review blocked accounts or allow them to interact with you again.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleBlockedDrawerChange(true)}
          className="h-9 shrink-0 rounded-xl border px-4 text-sm font-semibold transition-colors hover:bg-muted"
        >
          Manage blocked users
        </button>
      </section>

      {isMobile && (
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-destructive/30 px-4 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/5"
        >
          <LogOut className="size-4" />
          Log out
        </button>
      )}

      <Drawer
        open={isBlockedDrawerOpen}
        onOpenChange={handleBlockedDrawerChange}
        swipeDirection="down"
      >
        <DrawerContent className="mx-auto max-h-[80vh] w-full max-w-lg border bg-background">
          <DrawerHeader className="text-left">
            <DrawerTitle>Blocked users</DrawerTitle>
            <DrawerDescription>
              These accounts cannot follow or interact with you.
            </DrawerDescription>
          </DrawerHeader>
          <div
            id="blocked-users-scroll"
            className="max-h-[60vh] overflow-y-auto px-4 pb-5"
          >
            {isLoadingBlockedUsers && blockedUsers.length === 0 ? (
              <ul
                role="status"
                aria-busy="true"
                className="space-y-3"
              >
                <li className="sr-only">Loading blocked users...</li>
                {Array.from({ length: 4 }, (_, index) => (
                  <li
                    key={index}
                    aria-hidden="true"
                    className="flex items-center gap-3 rounded-xl border p-3"
                  >
                    <Skeleton className="size-10 shrink-0 rounded-full" />
                    <SkeletonText className="flex-1 max-w-none" />
                    <Skeleton className="h-8 w-16 shrink-0 rounded-lg" />
                  </li>
                ))}
              </ul>
            ) : blockedUsersError && blockedUsers.length === 0 ? (
              <InlineAlert
                message={blockedUsersError}
                onRetry={() =>
                  dispatch(
                    getBlockedUsers({
                      page: blockedUsersRequestedPage || 1,
                    })
                  )
                }
                className="my-3"
              />
            ) : blockedUsers.length === 0 ? (
              <EmptyState
                title="No blocked users"
                description="People you block will appear here."
                className="border-0 py-12"
              />
            ) : (
              <>
                {blockedUsersError && (
                  <InlineAlert
                    message={blockedUsersError}
                    onRetry={() =>
                      dispatch(
                        getBlockedUsers({
                          page: blockedUsersRequestedPage || 1,
                        })
                      )
                    }
                    className="mb-3"
                  />
                )}
                <InfiniteScroll
                  dataLength={blockedUsers.length}
                  next={loadMoreBlockedUsers}
                  hasMore={hasMoreBlockedUsers && !isLoadingBlockedUsers && !blockedUsersError}
                  loader={
                    <div role="status" className="flex justify-center py-4">
                      <Spinner className="size-5" />
                      <span className="sr-only">Loading more users...</span>
                    </div>
                  }
                  endMessage={null}
                  scrollableTarget="blocked-users-scroll"
                  scrollThreshold="120px"
                >
                  {blockedUsers.map((blockedUser) => {
                    const name =
                      `${blockedUser.firstName ?? ""} ${blockedUser.secondName ?? ""}`.trim() ||
                      blockedUser.username;
                    return (
                      <div
                        key={blockedUser.id}
                        className="mb-3 flex items-center gap-3 rounded-xl border p-3"
                      >
                        <div className="size-10 shrink-0 overflow-hidden rounded-full bg-muted">
                          {blockedUser.avatarUrl ? (
                            <img
                              src={blockedUser.avatarUrl}
                              alt=""
                              className="size-full object-cover"
                            />
                          ) : (
                            <UserRound className="m-2 size-6 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{name}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            @{blockedUser.username}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleUnblock(blockedUser.id)}
                          disabled={isUnblocking}
                          className="h-8 shrink-0 rounded-lg border px-3 text-xs font-semibold transition-colors hover:bg-muted disabled:opacity-60"
                        >
                          Unblock
                        </button>
                      </div>
                    );
                  })}
                </InfiniteScroll>
              </>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </main>
  );
};

export default AccountSettings;
