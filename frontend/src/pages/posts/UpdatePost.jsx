
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import PostForm from "@/components/post/PostForm";
import Spinner from "@/components/spinner/spinner";
import { getPostById, updatePost } from "@/store/post/postSlice";

const UpdatePost = () => {
  const { postId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { selectedPost, isLoading, isActionLoading, error } = useSelector((state) => state.post);
  const currentUser = useSelector((state) => state.user.user);
  const post = selectedPost?.id === postId ? selectedPost : null;

  useEffect(() => {
    dispatch(getPostById(postId));
  }, [dispatch, postId]);

  const handleSubmit = async (postData) => {
    const result = await dispatch(updatePost({ id: postId, ...postData }));
    if (updatePost.fulfilled.match(result)) {
      navigate(`/users/${currentUser.id}`);
    }
  };

  if (isLoading && !post) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
        <Spinner className="size-5 shrink-0" />
        Loading post...
      </div>
    );
  }

  if (!post) {
    return (
      <p role="alert" className="py-10 text-center text-sm text-destructive">
        {error || "Post not found."}
      </p>
    );
  }

  return (
    <PostForm
      key={post.id}
      post={post}
      onSubmit={handleSubmit}
      isSubmitting={isActionLoading}
      error={error}
      submitLabel="Save changes"
    />
  );
};

export default UpdatePost
