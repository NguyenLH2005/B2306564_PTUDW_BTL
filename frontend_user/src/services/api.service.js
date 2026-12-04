import axios from "axios";
import { API_BASE_URL } from "@/utils/format";

const TOKEN_STORAGE_KEY = "reader_token";

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = handler;
}

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 15000,
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem(TOKEN_STORAGE_KEY);
        if (token) {
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${token}`;
        }
        if (config.data instanceof FormData && config.headers) {
            delete config.headers["Content-Type"];
        }
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error?.response?.status;
        const requestUrl = String(error?.config?.url || "");
        const isAuthCredentialRequest =
            requestUrl.includes("/auth/login") || requestUrl.includes("/auth/register");

        if (status === 401 && !isAuthCredentialRequest) {
            if (typeof unauthorizedHandler === "function") {
                unauthorizedHandler();
            } else {
                localStorage.removeItem(TOKEN_STORAGE_KEY);
                localStorage.removeItem("reader_user");
                if (typeof window !== "undefined" && window.location.pathname !== "/login") {
                    window.location.href = "/login";
                }
            }
        }
        return Promise.reject(error);
    }
);

export default api;
