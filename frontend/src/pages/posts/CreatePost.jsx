
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import PostForm from "@/components/post/PostForm";
import { addPost } from "@/store/post/postSlice";

const CreatePost = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isActionLoading, error } = useSelector((state) => state.post);

  const handleSubmit = async (postData) => {
    const result = await dispatch(addPost(postData));
    if (addPost.fulfilled.match(result)) {
      toast.success("Post published successfully.");
      navigate("/feed");
    }
  };

  return (
    <PostForm
      onSubmit={handleSubmit}
      isSubmitting={isActionLoading}
      error={error}
      submitLabel="Create post"
    />
  );
};

export default CreatePost
