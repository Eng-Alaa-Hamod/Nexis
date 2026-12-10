import { cloudinary } from "../config/cloudinary.config.js";

function publicIdFromUrl(url) {
  const folder = "social-media/";

  if (!url.includes(folder)) return null;

  const cleanUrl = url.split(/[?#]/, 1)[0];
  const afterFolder = cleanUrl.split(folder)[1];

  const dotIndex = afterFolder.lastIndexOf(".");

  const cleanPath = dotIndex !== -1 ? afterFolder.slice(0, dotIndex) : afterFolder;

  return folder + cleanPath;
}

const deleteCloudinaryMedia = async (URL) => {
    if (!URL) return { success: false, message: "No URL provided" };

    const publicId = publicIdFromUrl(URL);
    if (!publicId) {
        return { success: false, skipped: true, message: "URL is not a managed Cloudinary asset" };
    }

    const resourceType = URL.includes("/video/upload/") ? "video" : "image";
    const destroy = async () => {
        const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
        if (result.result !== "ok" && result.result !== "not found") {
            throw new Error(`Cloudinary deletion failed: ${result.result}`);
        }
        return result;
    };

    let result;
    try {
        result = await destroy();
    } catch {
        result = await destroy();
    }

    return { success: true, result };
};

export { deleteCloudinaryMedia };
