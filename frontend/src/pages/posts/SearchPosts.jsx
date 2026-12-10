import { useState } from "react";
import { useDispatch } from "react-redux";
import { Search } from "lucide-react";
import Spinner from "@/components/spinner/spinner";
import Post from "@/components/post/Post";
import PostSkeleton from "@/components/post/PostSkeleton";
import EmptyState from "@/components/ui/empty-state";
import InlineAlert from "@/components/ui/inline-alert";
import { getPostByTitle } from "@/store/post/postSlice";
import InfiniteScroll from "react-infinite-scroll-component";

const SearchPosts = () => {
  const dispatch = useDispatch();
  const [title, setTitle] = useState("");
  const [searchedTitle, setSearchedTitle] = useState("");
  const [posts, setPosts] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (event) => {
    event.preventDefault();
    const query = title.trim();
    if (!query || isSearching || isLoadingMore) return;

    setSearchedTitle(query);
    setHasSearched(true);
    setPosts([]);
    setPage(1);
    setHasMore(false);
    setError("");
    setIsSearching(true);

    try {
      const results = await dispatch(
        getPostByTitle({ title: query, page: 1 })
      ).unwrap();
      setPosts(results.posts);
      setPage(results.page);
      setHasMore(results.hasMore);
    } catch (reason) {
      const message =
        typeof reason === "string"
          ? reason
          : reason instanceof Error
            ? reason.message
            : "Unable to search posts.";

      if (!message.toLowerCase().includes("no posts found")) {
        setError(message);
      }
    } finally {
      setIsSearching(false);
    }
  };

  const loadMore = async () => {
    if (isLoadingMore || !hasMore) return;

    setError("");
    setIsLoadingMore(true);
    try {
      const results = await dispatch(
        getPostByTitle({ title: searchedTitle, page: page + 1 })
      ).unwrap();
      setPosts((currentPosts) => {
        const existingIds = new Set(currentPosts.map((post) => post.id));
        return [
          ...currentPosts,
          ...results.posts.filter((post) => !existingIds.has(post.id)),
        ];
      });
      setPage(results.page);
      setHasMore(results.hasMore);
    } catch (reason) {
      setError(
        typeof reason === "string"
          ? reason
          : reason instanceof Error
            ? reason.message
            : "Unable to load more posts."
      );
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <header className="mb-6">
        <div className="flex items-start gap-3">
          <span className="mt-1 grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
            <Search className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Search posts
            </h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Find posts by their title.
            </p>
          </div>
        </div>
      </header>

      <form
        onSubmit={handleSearch}
        aria-busy={isSearching || isLoadingMore}
        className="mb-6 flex gap-2"
      >
        <label htmlFor="post-search" className="sr-only">
          Search posts by title
        </label>
        <input
          id="post-search"
          type="search"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Enter a post title..."
          maxLength={200}
          className="h-11 min-w-0 flex-1 rounded-xl border bg-background px-4 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
        />
        <button
          type="submit"
          disabled={!title.trim() || isSearching || isLoadingMore}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSearching ? (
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
          onRetry={hasMore && posts.length > 0 ? loadMore : undefined}
          className="mb-4"
        />
      )}

      {isSearching ? (
        <div role="status" aria-busy="true" className="space-y-5">
          <span className="sr-only">Searching posts...</span>
          {Array.from({ length: 2 }, (_, index) => (
            <PostSkeleton key={index} />
          ))}
        </div>
      ) : posts.length > 0 ? (
        <section aria-label={`Search results for ${searchedTitle}`} className="space-y-5">
          <p className="text-sm text-muted-foreground">
            Results for <span className="font-medium text-foreground">{searchedTitle}</span>
          </p>
          <InfiniteScroll
            dataLength={posts.length}
            next={loadMore}
            hasMore={hasMore && !isLoadingMore && !error}
            loader={
              <div role="status" className="flex justify-center py-4">
                <Spinner className="size-5" />
                <span className="sr-only">Loading more posts...</span>
              </div>
            }
            endMessage={null}
            scrollThreshold="300px"
          >
            <div className="space-y-5">
              {posts.map((post) => (
                <Post key={post.id} post={post} />
              ))}
            </div>
          </InfiniteScroll>
        </section>
      ) : hasSearched && !error ? (
        <EmptyState
          title="No posts found"
          description="Try a different title."
        />
      ) : !hasSearched ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          Enter a title to search for posts.
        </p>
      ) : null}
    </main>
  );
};

export default SearchPosts;
