import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import StoryForm from "@/components/story/StoryForm";
import { addStory } from "@/store/storys/storySlice";

const CreateStory = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isActionLoading, error } = useSelector((state) => state.story);

  const handleSubmit = async (storyData) => {
    const result = await dispatch(addStory(storyData));
    if (!addStory.fulfilled.match(result)) return;

    toast.success("Story published successfully.");
    navigate("/");
  };

  return (
    <StoryForm
      onSubmit={handleSubmit}
      isSubmitting={isActionLoading}
      error={error}
      submitLabel="Publish Story"
    />
  );
};

export default CreateStory;
