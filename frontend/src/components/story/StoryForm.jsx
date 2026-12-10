import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2, UploadCloud } from "lucide-react";
import Spinner from "@/components/spinner/spinner";
import InlineAlert from "@/components/ui/inline-alert";

const backgroundColors = [
  "bg-slate-50", "bg-slate-100", "bg-slate-200", "bg-slate-300", "bg-slate-400", "bg-slate-500", "bg-slate-600", "bg-slate-700", "bg-slate-800", "bg-slate-900", "bg-slate-950",
  "bg-gray-50", "bg-gray-100", "bg-gray-200", "bg-gray-300", "bg-gray-400", "bg-gray-500", "bg-gray-600", "bg-gray-700", "bg-gray-800", "bg-gray-900", "bg-gray-950",
  "bg-zinc-50", "bg-zinc-100", "bg-zinc-200", "bg-zinc-300", "bg-zinc-400", "bg-zinc-500", "bg-zinc-600", "bg-zinc-700", "bg-zinc-800", "bg-zinc-900", "bg-zinc-950",
  "bg-neutral-50", "bg-neutral-100", "bg-neutral-200", "bg-neutral-300", "bg-neutral-400", "bg-neutral-500", "bg-neutral-600", "bg-neutral-700", "bg-neutral-800", "bg-neutral-900", "bg-neutral-950",
  "bg-stone-50", "bg-stone-100", "bg-stone-200", "bg-stone-300", "bg-stone-400", "bg-stone-500", "bg-stone-600", "bg-stone-700", "bg-stone-800", "bg-stone-900", "bg-stone-950",
  "bg-red-50", "bg-red-100", "bg-red-200", "bg-red-300", "bg-red-400", "bg-red-500", "bg-red-600", "bg-red-700", "bg-red-800", "bg-red-900", "bg-red-950",
  "bg-orange-50", "bg-orange-100", "bg-orange-200", "bg-orange-300", "bg-orange-400", "bg-orange-500", "bg-orange-600", "bg-orange-700", "bg-orange-800", "bg-orange-900", "bg-orange-950",
  "bg-amber-50", "bg-amber-100", "bg-amber-200", "bg-amber-300", "bg-amber-400", "bg-amber-500", "bg-amber-600", "bg-amber-700", "bg-amber-800", "bg-amber-900", "bg-amber-950",
  "bg-yellow-50", "bg-yellow-100", "bg-yellow-200", "bg-yellow-300", "bg-yellow-400", "bg-yellow-500", "bg-yellow-600", "bg-yellow-700", "bg-yellow-800", "bg-yellow-900", "bg-yellow-950",
  "bg-lime-50", "bg-lime-100", "bg-lime-200", "bg-lime-300", "bg-lime-400", "bg-lime-500", "bg-lime-600", "bg-lime-700", "bg-lime-800", "bg-lime-900", "bg-lime-950",
  "bg-green-50", "bg-green-100", "bg-green-200", "bg-green-300", "bg-green-400", "bg-green-500", "bg-green-600", "bg-green-700", "bg-green-800", "bg-green-900", "bg-green-950",
  "bg-emerald-50", "bg-emerald-100", "bg-emerald-200", "bg-emerald-300", "bg-emerald-400", "bg-emerald-500", "bg-emerald-600", "bg-emerald-700", "bg-emerald-800", "bg-emerald-900", "bg-emerald-950",
  "bg-teal-50", "bg-teal-100", "bg-teal-200", "bg-teal-300", "bg-teal-400", "bg-teal-500", "bg-teal-600", "bg-teal-700", "bg-teal-800", "bg-teal-900", "bg-teal-950",
  "bg-cyan-50", "bg-cyan-100", "bg-cyan-200", "bg-cyan-300", "bg-cyan-400", "bg-cyan-500", "bg-cyan-600", "bg-cyan-700", "bg-cyan-800", "bg-cyan-900", "bg-cyan-950",
  "bg-sky-50", "bg-sky-100", "bg-sky-200", "bg-sky-300", "bg-sky-400", "bg-sky-500", "bg-sky-600", "bg-sky-700", "bg-sky-800", "bg-sky-900", "bg-sky-950",
  "bg-blue-50", "bg-blue-100", "bg-blue-200", "bg-blue-300", "bg-blue-400", "bg-blue-500", "bg-blue-600", "bg-blue-700", "bg-blue-800", "bg-blue-900", "bg-blue-950",
  "bg-indigo-50", "bg-indigo-100", "bg-indigo-200", "bg-indigo-300", "bg-indigo-400", "bg-indigo-500", "bg-indigo-600", "bg-indigo-700", "bg-indigo-800", "bg-indigo-900", "bg-indigo-950",
  "bg-violet-50", "bg-violet-100", "bg-violet-200", "bg-violet-300", "bg-violet-400", "bg-violet-500", "bg-violet-600", "bg-violet-700", "bg-violet-800", "bg-violet-900", "bg-violet-950",
  "bg-purple-50", "bg-purple-100", "bg-purple-200", "bg-purple-300", "bg-purple-400", "bg-purple-500", "bg-purple-600", "bg-purple-700", "bg-purple-800", "bg-purple-900", "bg-purple-950",
  "bg-fuchsia-50", "bg-fuchsia-100", "bg-fuchsia-200", "bg-fuchsia-300", "bg-fuchsia-400", "bg-fuchsia-500", "bg-fuchsia-600", "bg-fuchsia-700", "bg-fuchsia-800", "bg-fuchsia-900", "bg-fuchsia-950",
  "bg-pink-50", "bg-pink-100", "bg-pink-200", "bg-pink-300", "bg-pink-400", "bg-pink-500", "bg-pink-600", "bg-pink-700", "bg-pink-800", "bg-pink-900", "bg-pink-950",
  "bg-rose-50", "bg-rose-100", "bg-rose-200", "bg-rose-300", "bg-rose-400", "bg-rose-500", "bg-rose-600", "bg-rose-700", "bg-rose-800", "bg-rose-900", "bg-rose-950",
  "bg-black", "bg-white", "bg-transparent", "bg-current", "bg-inherit"
];

const StoryForm = ({ story, onSubmit, isSubmitting, error, submitLabel }) => {
  const fileInputRef = useRef(null);
  const originalMediaUrl = story?.videoUrl || story?.imageUrl || "";
  const originalMediaType = story?.videoUrl ? "video" : story?.imageUrl ? "image" : "";
  const [content, setContent] = useState(() => story?.content ?? "");
  const [textX, setTextX] = useState(() => story?.textX ?? 50);
  const [textY, setTextY] = useState(() => story?.textY ?? 50);
  const [angle, setAngle] = useState(() => story?.angle ?? 0);
  const [background, setBackground] = useState(() => story?.background || "bg-slate-900");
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
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) return;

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
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-slate-900">{submitLabel}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Share a moment with a photo or video and creative text.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
        className="grid gap-5 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xl shadow-slate-200/50 lg:grid-cols-[minmax(0,1fr)_280px]"
      >
        <div className="flex min-w-0 flex-col gap-5">
          <div
            className={`relative rounded-2xl border-2 border-dashed p-4 transition-colors ${
              isDragging ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-slate-50/70"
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
                    <video src={mediaPreview} className="size-full object-cover" muted />
                  ) : (
                    <img src={mediaPreview} alt="Story media" className="size-full object-cover" />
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
                  <span className="block text-sm font-semibold text-slate-800">Choose a photo or video</span>
                  <span className="mt-1 block text-xs text-slate-500">Or drag and drop a file here</span>
                </span>
                <span className="ml-auto hidden shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:flex">
                  <ImagePlus className="size-4" />
                  Upload Media
                </span>
              </label>
            )}
          </div>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-slate-800">Story text</span>
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={5000}
              rows={5}
              placeholder="Write something memorable..."
              className="resize-none rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
            <span className="self-end text-xs text-slate-400">{content.length}/5000</span>
          </label>

          <div className="grid grid-cols-3 gap-3">
            {[
              ["Horizontal position", textX, setTextX, "X"],
              ["Vertical position", textY, setTextY, "Y"],
              ["Rotation", angle, setAngle, "°"],
            ].map(([label, value, setter, suffix]) => (
              <label key={label} className="flex min-w-0 flex-col gap-2 text-sm font-medium text-slate-700">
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
            <span className="text-sm font-semibold text-slate-800">Background color</span>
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
                    boxShadow: background === color ? "0 0 0 3px white, 0 0 0 5px #6366f1" : undefined,
                  }}
                />
              ))}
            </div>
          </div>

          {error && <InlineAlert message={error} />}

          <button
            type="submit"
            disabled={isSubmitting || (!content.trim() && !mediaFile && !originalMediaUrl)}
            className="mt-auto rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-xl disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <span className="inline-flex items-center justify-center gap-2">
                <Spinner className="size-4 shrink-0" />
                Saving...
              </span>
            ) : submitLabel}
          </button>
        </div>

        <div className="flex items-start justify-center border-t border-slate-100 pt-5 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <div className={`relative my-auto aspect-9/16 w-full max-w-70 overflow-hidden rounded-[28px] ${background} ring-1 ring-black/10 shadow-2xl`}>
            {mediaPreview && (
              mediaType === "video" ? (
                <video src={mediaPreview} className="size-full object-cover" muted loop autoPlay playsInline />
              ) : (
                <img src={mediaPreview} alt="Story preview" className="size-full object-cover" />
              )
            )}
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
