import axios from "axios";
import { Store, persister } from "../store/Store";
import { logout } from "../store/user/userSlice";

const AUTH_ENDPOINTS = [
    "/api/users/login",
    "/api/users/register",
    "/api/users/verify-account",
    "/api/users/resend-verification"
];

axios.interceptors.response.use(
    (response) => response,
    async (error) => {
        const status = error.response?.status;
        const url = error.config?.url ?? "";

        if (status === 401 && !AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint))) {
            Store.dispatch(logout());
            await persister.purge();
            if (window.location.pathname !== "/login") {
                window.location.replace("/login");
            }
        }

        return Promise.reject(error);
    }
);
