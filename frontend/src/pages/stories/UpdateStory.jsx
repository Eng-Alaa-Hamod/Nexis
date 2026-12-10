import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import StoryForm from "@/components/story/StoryForm";
import Spinner from "@/components/spinner/spinner";
import { getStoryById, updateStory } from "@/store/storys/storySlice";

const UpdateStory = () => {
  const { storyId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { selectedStory, isLoading, isActionLoading, error } = useSelector((state) => state.story);
  const story = selectedStory?.id === storyId ? selectedStory : null;

  useEffect(() => {
    dispatch(getStoryById(storyId));
  }, [dispatch, storyId]);

  const handleSubmit = async (storyData) => {
    const result = await dispatch(updateStory({ id: storyId, ...storyData }));
    if (!updateStory.fulfilled.match(result)) return;
    navigate("/");
  };

  if (isLoading && !story) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
        <Spinner className="size-5 shrink-0" />
        Loading story...
      </div>
    );
  }

  if (!story) {
    return (
      <p role="alert" className="py-10 text-center text-sm text-destructive">
        {error || "Story not found."}
      </p>
    );
  }

  return (
    <StoryForm
      key={story.id}
      story={story}
      onSubmit={handleSubmit}
      isSubmitting={isActionLoading}
      error={error}
      submitLabel="Save Story"
    />
  );
};

export default UpdateStory;
