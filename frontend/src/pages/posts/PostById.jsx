import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import Post from "@/components/post/Post";
import PostSkeleton from "@/components/post/PostSkeleton";
import {
  clearPostError,
  clearSelectedPost,
  getPostById,
} from "@/store/post/postSlice";

const PostById = () => {
  const { postId } = useParams();
  const dispatch = useDispatch();
  const { selectedPost, isLoading, error } = useSelector((state) => state.post);
  const post = selectedPost?.id === postId ? selectedPost : null;

  useEffect(() => {
    dispatch(clearSelectedPost());
    dispatch(clearPostError());
    const request = dispatch(getPostById(postId));

    return () => {
      // if user go out of the page before the request is completed,
      // abort the request and clear the selected post from the store
      request.abort();
      dispatch(clearSelectedPost());
    };
  }, [dispatch, postId]);

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <Link
        to="/feed"
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to feed
      </Link>

      {post ? (
        <Post post={post} />
      ) : isLoading ? (
        <div role="status" aria-busy="true" className="py-2">
          <span className="sr-only">Loading post...</span>
          <PostSkeleton />
        </div>
      ) : (
        <div
          role={error ? "alert" : undefined}
          className="rounded-2xl border bg-card px-6 py-12 text-center"
        >
          <h1 className="font-semibold">
            {error ? "Unable to load this post" : "Post not found"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {error || "This post may have been deleted or is no longer available to you."}
          </p>
        </div>
      )}
    </main>
  );
};

export default PostById;
