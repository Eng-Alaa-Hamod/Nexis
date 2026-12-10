import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Search, UserRound, UsersRound } from "lucide-react";
import Spinner from "@/components/spinner/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonText } from "@/components/ui/skeleton-text";
import EmptyState from "@/components/ui/empty-state";
import InlineAlert from "@/components/ui/inline-alert";
import { clearSearchedUsers, searchUsers } from "@/store/user/userSlice";

const DiscoverUser = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { searchedUsers, isLoading, error } = useSelector((state) => state.user);
  const [username, setUsername] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const search = (query) => {
    if (!query || isLoading) return;
    setHasSearched(true);
    dispatch(clearSearchedUsers());
    dispatch(searchUsers({ username: query }));
  };

  const handleSearch = (event) => {
    event.preventDefault();
    search(username.trim());
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <header className="mb-6">
        <div className="flex items-start gap-3">
          <span className="mt-1 grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
            <UsersRound className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Discover people
            </h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Search for people by username.
            </p>
          </div>
        </div>
      </header>

      <form
        onSubmit={handleSearch}
        aria-busy={isLoading}
        className="mb-6 flex gap-2"
      >
        <label htmlFor="user-search" className="sr-only">
          Search users by username
        </label>
        <input
          id="user-search"
          type="search"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Enter a username..."
          maxLength={30}
          className="h-11 min-w-0 flex-1 rounded-xl border bg-background px-4 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
        />
        <button
          type="submit"
          disabled={!username.trim() || isLoading}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? (
            <Spinner className="size-4 shrink-0 text-white" />
          ) : (
            <Search className="size-4" />
          )}
          Search
        </button>
      </form>

      {error && (
        <InlineAlert
          message={error}
          onRetry={() => search(username.trim())}
          className="mb-4"
        />
      )}

      {isLoading ? (
        <div role="status" aria-busy="true" className="space-y-3">
          <span className="sr-only">Searching people...</span>
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              aria-hidden="true"
              className="flex items-center gap-3 rounded-2xl border bg-card p-4"
            >
              <Skeleton className="size-12 shrink-0 rounded-full" />
              <SkeletonText className="flex-1 max-w-none" />
            </div>
          ))}
        </div>
      ) : hasSearched && !error && searchedUsers.length === 0 ? (
        <EmptyState
          title="No people found"
          description="Try a different username."
        />
      ) : hasSearched && searchedUsers.length > 0 ? (
        <ul className="space-y-3" aria-label="People search results">
          {searchedUsers.map((result) => {
            const fullName =
              `${result.firstName ?? ""} ${result.secondName ?? ""}`.trim() ||
              result.username;

            return (
              <li key={result.id}>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 rounded-2xl border bg-card p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => navigate(`/users/${result.id}`)}
                  aria-label={`View ${fullName}'s profile`}
                >
                  <div className="size-12 shrink-0 overflow-hidden rounded-full bg-muted">
                    {result.avatarUrl ? (
                      <img
                        src={result.avatarUrl}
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
                      @{result.username}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      ) : !hasSearched ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          Enter a username to find people.
        </p>
      ) : null}
    </main>
  );
};

export default DiscoverUser;
