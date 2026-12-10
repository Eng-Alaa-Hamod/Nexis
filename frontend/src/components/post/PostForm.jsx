import { useState } from "react";
import { FileImage, FileVideo, ImagePlus, UploadCloud, X } from "lucide-react";
import Spinner from "@/components/spinner/spinner";
import InlineAlert from "@/components/ui/inline-alert";

const getPostImages = (post) =>
  post?.imageUrls?.length ? post.imageUrls : post?.imageUrl ? [post.imageUrl] : [];

const getPostVideos = (post) =>
  post?.videoUrls?.length ? post.videoUrls : post?.videoUrl ? [post.videoUrl] : [];

const PostForm = ({ post, onSubmit, isSubmitting, error, submitLabel }) => {
  const [title, setTitle] = useState(() => post?.title ?? "");
  const [content, setContent] = useState(() => post?.content ?? "");
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [mediaError, setMediaError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList) => {
    const files = Array.from(fileList ?? []);
    setMediaError("");

    if (!files.length) return;
    if (files.length > 10) {
      setMediaError("You can upload up to 10 media files at a time.");
      return;
    }

    const mediaType = files[0]?.type.startsWith("video/") ? "video" : "image";
    if (files.some((file) => !file.type.startsWith(`${mediaType}/`))) {
      setMediaError("Select either images or videos in one upload.");
      return;
    }

    setSelectedFiles(
      files.map((file) => ({ file, type: mediaType }))
    );
  };

  const handleFileInput = (event) => {
    handleFiles(event.target.files);
    event.target.value = "";
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting || mediaError) return;

    const images = selectedFiles.filter(({ type }) => type === "image").map(({ file }) => file);
    const videos = selectedFiles.filter(({ type }) => type === "video").map(({ file }) => file);
    onSubmit({ title: title.trim(), content: content.trim(), images, videos });
  };

  const existingImages = getPostImages(post);
  const existingVideos = getPostVideos(post);
  const existingMediaCount = existingImages.length + existingVideos.length;

  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-6">
      <header className="mb-5 flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-indigo-100 text-indigo-600">
          <ImagePlus className="size-6" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{submitLabel}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Share a photo, video, or thought with your community.
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
        className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xl shadow-slate-200/50 sm:p-6"
      >
        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-slate-800">Title</span>
          <input
            required
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Give your post a title"
            className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
          />
          <span className="self-end text-xs text-slate-400">{title.length}/200</span>
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-slate-800">Content</span>
          <textarea
            required
            maxLength={10000}
            rows={7}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="What would you like to share?"
            className="resize-y rounded-2xl border border-slate-200 bg-slate-50 p-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
          />
          <span className="self-end text-xs text-slate-400">{content.length}/10000</span>
        </label>

        <div className="flex flex-col gap-3">
          <span className="text-sm font-semibold text-slate-800">Photos and videos</span>
          <div
            className={`rounded-2xl border-2 border-dashed p-4 transition-colors sm:p-5 ${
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
              handleFiles(event.dataTransfer.files);
            }}
          >
            <input
              id="post-media"
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={handleFileInput}
              className="sr-only"
            />
            <label htmlFor="post-media" className="flex cursor-pointer items-center gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-indigo-100 text-indigo-600">
                <UploadCloud className="size-6" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-800">
                  Choose photos or videos
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  Or drag and drop files here · Up to 10 files
                </span>
              </span>
              <span className="ml-auto hidden shrink-0 items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 sm:inline-flex">
                <ImagePlus className="size-4" />
                Browse files
              </span>
            </label>
          </div>

          {existingMediaCount > 0 && (
            <p className="rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
              This post already has {existingMediaCount} media{" "}
              {existingMediaCount === 1 ? "file" : "files"}. New files will be added to it.
            </p>
          )}

          {selectedFiles.length > 0 && (
            <ul className="space-y-2">
              {selectedFiles.map(({ file, type }) => {
                const MediaIcon = type === "video" ? FileVideo : FileImage;
                return (
                  <li
                    key={`${file.name}-${file.lastModified}`}
                    className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                      <MediaIcon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-800">
                        {file.name}
                      </span>
                      <span className="text-xs text-slate-500">
                        {type === "video" ? "Video" : "Image"} · {Math.max(1, Math.round(file.size / 1024))} KB
                      </span>
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${file.name}`}
                      onClick={() =>
                        setSelectedFiles((current) =>
                          current.filter((selected) => selected.file !== file)
                        )
                      }
                      className="grid size-8 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <X className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {(mediaError || error) && (
          <InlineAlert message={mediaError || error} />
        )}

        <button
          type="submit"
          disabled={isSubmitting || !title.trim() || !content.trim()}
          className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-xl disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? (
            <span className="inline-flex items-center justify-center gap-2">
              <Spinner className="size-4 shrink-0" />
              {post ? "Saving..." : "Publishing..."}
            </span>
          ) : submitLabel}
        </button>
      </form>
    </main>
  );
};

export default PostForm;
