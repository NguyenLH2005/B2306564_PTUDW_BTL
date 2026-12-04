import axios from "axios";
import { API_BASE_URL } from "@/utils/format";

export const STAFF_TOKEN_KEY = "staff_token";
export const STAFF_USER_KEY = "staff_user";

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = handler;
}

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 20000,
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem(STAFF_TOKEN_KEY);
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
        const isLoginRequest = requestUrl.includes("/auth/login");

        if (status === 401 && !isLoginRequest) {
            if (typeof unauthorizedHandler === "function") {
                unauthorizedHandler();
            } else {
                localStorage.removeItem(STAFF_TOKEN_KEY);
                localStorage.removeItem(STAFF_USER_KEY);
                if (typeof window !== "undefined" && window.location.pathname !== "/login") {
                    window.location.href = "/login";
                }
            }
        }
        return Promise.reject(error);
    }
);

export default api;
