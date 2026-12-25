import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { PersistGate } from "redux-persist/integration/react";
import { persister, Store } from "./store/Store";
import { Provider } from "react-redux";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./utils/axiosInterceptor";
import ErrorBoundaryComponent from "./components/error/ErrorBoundary";
import { ImageViewerProvider } from "./utils/imageViewer";

createRoot(document.getElementById("root")).render(
    <ErrorBoundaryComponent>
        <StrictMode>
            <BrowserRouter>
                <Provider store={Store}>
                    <PersistGate loading={null} persistor={persister}>
                        <App />
                        <ImageViewerProvider />
                        <ToastContainer position="top-right" autoClose={3000} />
                    </PersistGate>
                </Provider>
            </BrowserRouter>
        </StrictMode>
    </ErrorBoundaryComponent>,
);
