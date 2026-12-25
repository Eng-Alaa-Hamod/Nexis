const VIEWER_ID = "image-viewer";
let activeKeyHandler = null;

export function closeImageViewer() {
    const viewer = document.getElementById(VIEWER_ID);
    if (!viewer) return;

    if (activeKeyHandler) {
        document.removeEventListener("keydown", activeKeyHandler);
        activeKeyHandler = null;
    }
    viewer.remove();
    document.body.style.overflow = viewer.dataset.previousOverflow || "";
}

export function openImageViewer(src, alt = "") {
    if (!src) return;

    closeImageViewer();

    const previousOverflow = document.body.style.overflow;
    const viewer = document.createElement("div");
    viewer.id = VIEWER_ID;
    viewer.dataset.previousOverflow = previousOverflow;
    viewer.setAttribute("role", "dialog");
    viewer.setAttribute("aria-modal", "true");
    viewer.setAttribute("aria-label", "Image viewer");
    viewer.style.cssText =
        "position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.92);padding:24px;";

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Close image viewer");
    closeButton.textContent = "\u00d7";
    closeButton.style.cssText =
        "position:absolute;top:16px;right:16px;width:44px;height:44px;border:0;border-radius:9999px;background:rgba(255,255,255,.16);color:white;font-size:32px;line-height:1;cursor:pointer;";

    const image = document.createElement("img");
    image.src = src;
    image.alt = alt;
    image.style.cssText =
        "max-width:calc(100vw - 48px);max-height:calc(100vh - 48px);object-fit:contain;border-radius:8px;";

    const close = () => closeImageViewer();
    const handleKeyDown = (event) => {
        if (event.key === "Escape") close();
    };
    activeKeyHandler = handleKeyDown;

    viewer.addEventListener("click", (event) => {
        if (event.target === viewer) close();
    });
    closeButton.addEventListener("click", close);
    document.addEventListener("keydown", handleKeyDown);

    viewer.append(closeButton, image);
    document.body.appendChild(viewer);
    document.body.style.overflow = "hidden";
    closeButton.focus();
}
