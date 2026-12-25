import { createElement, useSyncExternalStore } from "react";
import { PhotoSlider } from "react-photo-view";
import "react-photo-view/dist/react-photo-view.css";

let viewerState = null;
const listeners = new Set();

function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

function getViewerSnapshot() {
    return viewerState;
}

function updateViewer(nextViewer) {
    viewerState = nextViewer;
    listeners.forEach((listener) => listener());
}

export function useImageViewer() {
    return useSyncExternalStore(subscribe, getViewerSnapshot, getViewerSnapshot);
}

export function closeImageViewer() {
    if (viewerState) updateViewer(null);
}

export function openImageViewer(src, alt = "", options = {}, height) {
    if (!src) return;

    const normalizedOptions =
        typeof options === "number" || typeof options === "string"
            ? { width: options, height }
            : options;

    updateViewer({ src, alt, options: normalizedOptions });
}

export function ImageViewerProvider() {
    const viewer = useImageViewer();

    if (!viewer) return null;

    const { src, alt, options = {} } = viewer;
    const image = {
        key: src,
        src,
        render: ({ attrs }) =>
            createElement("img", {
                ...attrs,
                src,
                alt,
                style: {
                    ...attrs.style,
                    width: options.width,
                    height: options.height,
                    maxWidth: "calc(100vw - 48px)",
                    maxHeight: "calc(100vh - 48px)",
                    objectFit: "contain",
                    borderRadius: "8px",
                },
            }),
    };

    return createElement(PhotoSlider, {
        images: [image],
        visible: true,
        index: 0,
        onClose: closeImageViewer,
        maskOpacity: 0.78,
        bannerVisible: false,
    });
}
