import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2, UploadCloud } from "lucide-react";
import Spinner from "@/components/spinner/spinner";
import InlineAlert from "@/components/ui/inline-alert";
import { backgroundColors } from "@/components/story/StoryBackgroundColor";

const StoryForm = ({ story, onSubmit, isSubmitting, error, submitLabel }) => {
  const fileInputRef = useRef(null);
  const originalMediaUrl = story?.videoUrl || story?.imageUrl || "";
  const originalMediaType = story?.videoUrl
    ? "video"
    : story?.imageUrl
      ? "image"
      : "";
  const [content, setContent] = useState(() => story?.content ?? "");
  const [textX, setTextX] = useState(() => story?.textX ?? 50);
  const [textY, setTextY] = useState(() => story?.textY ?? 50);
  const [angle, setAngle] = useState(() => story?.angle ?? 0);
  const [background, setBackground] = useState(
    () => story?.background || "bg-slate-900",
  );
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(() => originalMediaUrl);
  const [mediaType, setMediaType] = useState(() => originalMediaType);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    return () => {
      if (mediaPreview.startsWith("blob:")) URL.revokeObjectURL(mediaPreview);
    };
  }, [mediaPreview]);

  const handleMedia = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/"))
      return;

    if (mediaPreview.startsWith("blob:")) URL.revokeObjectURL(mediaPreview);
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
    setMediaType(file.type.startsWith("video/") ? "video" : "image");
  };

  const removeMedia = () => {
    if (mediaPreview.startsWith("blob:")) URL.revokeObjectURL(mediaPreview);
    setMediaFile(null);
    setMediaPreview(originalMediaUrl);
    setMediaType(originalMediaType);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    onSubmit({
      content: content.trim(),
      textX,
      textY,
      angle,
      background,
      image: mediaType === "image" ? mediaFile : null,
      video: mediaType === "video" ? mediaFile : null,
    });
  };

  return (
    <div className="mx-auto w-full max-w-5xl p-4 sm:p-6">
      <header className="mb-5 flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-indigo-100 text-indigo-600">
          <ImagePlus className="size-6" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{submitLabel}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Share a moment with a photo or video and creative text.
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
        className="grid gap-5 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xl shadow-slate-200/50 lg:grid-cols-[minmax(0,1fr)_280px]"
      >
        <div className="flex min-w-0 flex-col gap-5">
          <div
            className={`relative rounded-2xl border-2 border-dashed p-4 transition-colors ${
              isDragging
                ? "border-indigo-500 bg-indigo-50"
                : "border-slate-200 bg-slate-50/70"
            }`}
            onDragEnter={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              handleMedia(event.dataTransfer.files?.[0]);
            }}
          >
            <input
              ref={fileInputRef}
              id="story-media"
              type="file"
              accept="image/*,video/*"
              className="sr-only"
              onChange={(event) => handleMedia(event.target.files?.[0])}
            />

            {mediaPreview ? (
              <div className="flex items-center gap-4">
                <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-slate-900">
                  {mediaType === "video" ? (
                    <video
                      src={mediaPreview}
                      className="size-full object-cover"
                      muted
                    />
                  ) : (
                    <img
                      src={mediaPreview}
                      alt="Story media"
                      className="size-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {mediaFile?.name || "Current story media"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {mediaType === "video" ? "Video ready" : "Image ready"}
                  </p>
                </div>
                <label
                  htmlFor="story-media"
                  className="shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Replace
                </label>
                {mediaFile && (
                  <button
                    type="button"
                    onClick={removeMedia}
                    className="grid size-10 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove selected media"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
            ) : (
              <label
                htmlFor="story-media"
                className="flex cursor-pointer items-center gap-4 rounded-xl px-2 py-3"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-indigo-100 text-indigo-600">
                  <UploadCloud className="size-6" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-800">
                    Choose a photo or video
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    Or drag and drop a file here
                  </span>
                </span>
                <span className="ml-auto hidden shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:flex">
                  <ImagePlus className="size-4" />
                  Upload Media
                </span>
              </label>
            )}
          </div>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-slate-800">
              Story text
            </span>
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={5000}
              rows={5}
              placeholder="Write something memorable..."
              className="resize-none rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
            <span className="self-end text-xs text-slate-400">
              {content.length}/5000
            </span>
          </label>

          <div className="grid grid-cols-3 gap-3">
            {[
              ["Horizontal position", textX, setTextX, "X"],
              ["Vertical position", textY, setTextY, "Y"],
              ["Rotation", angle, setAngle, "°"],
            ].map(([label, value, setter, suffix]) => (
              <label
                key={label}
                className="flex min-w-0 flex-col gap-2 text-sm font-medium text-slate-700"
              >
                <span className="truncate">{label}</span>
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3">
                  <input
                    type="number"
                    min={label === "Rotation" ? -180 : 0}
                    max={label === "Rotation" ? 180 : 100}
                    value={value}
                    onChange={(event) => setter(Number(event.target.value))}
                    className="min-w-0 w-full bg-transparent py-2.5 outline-none"
                  />
                  <span className="text-xs text-slate-400">{suffix}</span>
                </div>
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <span className="text-sm font-semibold text-slate-800">
              Background color
            </span>
            <div className="flex max-h-24 flex-wrap gap-2 overflow-y-auto rounded-xl border border-slate-100 p-2">
              {backgroundColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Select background ${color}`}
                  aria-pressed={background === color}
                  onClick={() => setBackground(color)}
                  className={`size-8 shrink-0 rounded-full border border-black/10 shadow-sm transition hover:scale-110 ${color}`}
                  style={{
                    boxShadow:
                      background === color
                        ? "0 0 0 3px white, 0 0 0 5px #6366f1"
                        : undefined,
                  }}
                />
              ))}
            </div>
          </div>

          {error && <InlineAlert message={error} />}

          <button
            type="submit"
            disabled={
              isSubmitting ||
              (!content.trim() && !mediaFile && !originalMediaUrl)
            }
            className="mt-auto rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-xl disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <span className="inline-flex items-center justify-center gap-2">
                <Spinner className="size-4 shrink-0" />
                Saving...
              </span>
            ) : (
              submitLabel
            )}
          </button>
        </div>

        <div className="flex items-start justify-center border-t border-slate-100 pt-5 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <div
            className={`relative my-auto aspect-9/16 w-full max-w-70 overflow-hidden rounded-[28px] ${background} ring-1 ring-black/10 shadow-2xl`}
          >
            {mediaPreview &&
              (mediaType === "video" ? (
                <video
                  src={mediaPreview}
                  className="size-full object-cover"
                  muted
                  loop
                  autoPlay
                  playsInline
                />
              ) : (
                <img
                  src={mediaPreview}
                  alt="Story preview"
                  className="size-full object-cover"
                />
              ))}
            {(content || !mediaPreview) && (
              <div
                className="absolute max-w-[88%] wrap-break-word whitespace-pre-wrap text-center text-xl font-bold leading-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
                style={{
                  left: `${textX}%`,
                  top: `${textY}%`,
                  transform: `translate(-50%, -50%) rotate(${angle}deg)`,
                }}
              >
                {content || "Write your story"}
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};

export default StoryForm;
