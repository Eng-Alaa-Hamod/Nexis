import { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import Story from "@/components/story/story";
import Post from "@/components/post/Post";
import PostSkeleton from "@/components/post/PostSkeleton";
import Spinner from "@/components/spinner/spinner";
import EmptyState from "@/components/ui/empty-state";
import InlineAlert from "@/components/ui/inline-alert";
import InfiniteScroll from "react-infinite-scroll-component";
import { getFeed } from "@/store/post/postSlice";
import {
  getMyStories,
  getStories,
  getStoryLikes,
  recordStoryView,
  getStoryViews,
  toggleLikeStory,
} from "@/store/storys/storySlice";
const Feed = () => {
  const dispatch = useDispatch();
  const {
    feed,
    feedHasMore,
    isFeedLoading,
    feedError,
  } = useSelector((state) => state.post);
  const {
    stories,
    storiesPage,
    hasMoreStories,
    myStories,
    isLoading: isStoriesLoading,
    error: storiesError,
  } = useSelector((state) => state.story);
  const user = useSelector((state) => state.user.user);

  useEffect(() => {
    dispatch(getFeed());
    dispatch(getStories(1));
    dispatch(getMyStories());
  }, [dispatch]);

  const handleGetStoryLikes = useCallback(
    (storyId, page) =>
      dispatch(getStoryLikes({ id: storyId, page })).unwrap(),
    [dispatch]
  );
  const handleGetStoryViews = useCallback(
    (storyId, page) =>
      dispatch(getStoryViews({ id: storyId, page })).unwrap(),
    [dispatch]
  );
  const loadMoreStories = useCallback(
    () => dispatch(getStories(storiesPage + 1)),
    [dispatch, storiesPage]
  );

  return (
    <div className="space-y-5 pb-8">
      <Story
        stories={stories}
        hasMoreStories={hasMoreStories}
        onLoadMoreStories={loadMoreStories}
        onRetryStories={() =>
          dispatch(getStories(storiesPage > 0 ? storiesPage + 1 : 1))
        }
        myStories={myStories}
        isLoading={isStoriesLoading}
        error={storiesError}
        user={user}
        onStoryView={(storyId, userId) =>
          dispatch(recordStoryView({ id: storyId, userId }))
        }
        onToggleLike={(storyId) => dispatch(toggleLikeStory(storyId)).unwrap()}
        onGetStoryLikes={handleGetStoryLikes}
        onGetStoryViews={handleGetStoryViews}
      />
      <section
        className="mx-auto w-full max-w-2xl space-y-5 px-4"
        aria-label="Posts feed"
      >
        {isFeedLoading && feed.length === 0 && (
          <div
            role="status"
            aria-busy="true"
            className="space-y-5 py-2"
          >
            <span className="sr-only">Loading posts...</span>
            {Array.from({ length: 2 }, (_, index) => (
              <PostSkeleton key={index} />
            ))}
          </div>
        )}
        {!isFeedLoading && feedError && (
          <InlineAlert
            message={feedError}
            onRetry={() => dispatch(getFeed())}
          />
        )}
        {!isFeedLoading && !feedError && feed.length === 0 && (
          <EmptyState
            title="Your feed is empty"
            description="Follow people to see their posts here."
          />
        )}
        <InfiniteScroll
          dataLength={feed.length}
          next={() => dispatch(getFeed())}
          hasMore={feedHasMore && !isFeedLoading && !feedError}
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
            {feed.map((post) => (
              <Post key={post.id} post={post} />
            ))}
          </div>
        </InfiniteScroll>
      </section>
    </div>
  );
};

export default Feed;
