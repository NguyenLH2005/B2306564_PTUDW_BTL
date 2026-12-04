import { computed, reactive } from "vue";
import authService from "@/services/auth.service";
import { resolveAssetUrl } from "@/utils/format";

const TOKEN_KEY = "reader_token";
const USER_KEY = "reader_user";

function readStoredUser() {
    try {
        const raw = localStorage.getItem(USER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

const state = reactive({
    token: localStorage.getItem(TOKEN_KEY) || "",
    user: readStoredUser(),
    unreadNotifications: 0,
    initialized: false,
    loadingProfile: false,
});

function persistAuth(token, user) {
    if (token) {
        localStorage.setItem(TOKEN_KEY, token);
    } else {
        localStorage.removeItem(TOKEN_KEY);
    }

    if (user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
        localStorage.removeItem(USER_KEY);
    }
}

export function useAuthStore() {
    const isAuthenticated = computed(() => Boolean(state.token && state.user));

    const fullName = computed(() => {
        if (!state.user) return "";
        return [state.user.HoLot, state.user.Ten].filter(Boolean).join(" ").trim();
    });

    const avatarUrl = computed(() => resolveAssetUrl(state.user?.AnhDaiDien));

    const cardStatus = computed(() => state.user?.TrangThaiThe || "HoatDong");

    function setAuth({ token, user }) {
        state.token = token || "";
        state.user = user || null;
        state.initialized = true;
        persistAuth(state.token, state.user);
    }

    function setUser(user) {
        state.user = user || null;
        if (typeof user?.unreadNotifications === "number") {
            state.unreadNotifications = user.unreadNotifications;
        }
        persistAuth(state.token, state.user);
    }

    function setUnreadCount(count) {
        state.unreadNotifications = Math.max(0, Number(count) || 0);
    }

    function logout() {
        state.token = "";
        state.user = null;
        state.unreadNotifications = 0;
        state.initialized = true;
        persistAuth("", null);
    }

    async function fetchMe() {
        if (!state.token) {
            state.initialized = true;
            return null;
        }
        state.loadingProfile = true;
        try {
            const res = await authService.getMe();
            if (res?.data) {
                setUser(res.data);
            }
            return res?.data || null;
        } catch (error) {
            if (error?.response?.status === 403) {
                logout();
            }
            throw error;
        } finally {
            state.loadingProfile = false;
            state.initialized = true;
        }
    }

    async function initAuth() {
        if (state.initialized) return;
        if (!state.token) {
            state.initialized = true;
            return;
        }
        try {
            await fetchMe();
        } catch {
            // 401/403 already handled by interceptor or fetchMe
        }
    }

    return {
        state,
        isAuthenticated,
        fullName,
        avatarUrl,
        cardStatus,
        setAuth,
        setUser,
        setUnreadCount,
        logout,
        fetchMe,
        initAuth,
    };
}
