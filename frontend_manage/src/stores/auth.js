import { computed, reactive } from "vue";
import authService from "@/services/auth.service";
import { STAFF_TOKEN_KEY, STAFF_USER_KEY } from "@/services/api.service";
import { resolveAssetUrl } from "@/utils/format";

function readStoredUser() {
    try {
        const raw = localStorage.getItem(STAFF_USER_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !["STAFF", "ADMIN"].includes(parsed.VaiTro || parsed.role)) {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}

const state = reactive({
    token: localStorage.getItem(STAFF_TOKEN_KEY) || "",
    user: readStoredUser(),
    initialized: false,
    loadingProfile: false,
});

function persistAuth(token, user) {
    if (token) {
        localStorage.setItem(STAFF_TOKEN_KEY, token);
    } else {
        localStorage.removeItem(STAFF_TOKEN_KEY);
    }

    if (user) {
        localStorage.setItem(STAFF_USER_KEY, JSON.stringify(user));
    } else {
        localStorage.removeItem(STAFF_USER_KEY);
    }
}

export function useAuthStore() {
    const role = computed(() => state.user?.VaiTro || state.user?.role || "");
    const isAuthenticated = computed(
        () => Boolean(state.token && state.user && ["STAFF", "ADMIN"].includes(role.value))
    );
    const isAdmin = computed(() => role.value === "ADMIN");
    const isStaff = computed(() => role.value === "STAFF");

    const staffName = computed(() => state.user?.HoTenNV || state.user?.MSNV || "Nhân viên");
    const staffCode = computed(() => state.user?.MSNV || "");
    const avatarUrl = computed(() => resolveAssetUrl(state.user?.AnhDaiDien));

    function setAuth({ token, user }) {
        state.token = token || "";
        state.user = user || null;
        state.initialized = true;
        persistAuth(state.token, state.user);
    }

    function setUser(user) {
        state.user = user || null;
        persistAuth(state.token, state.user);
    }

    function logout() {
        state.token = "";
        state.user = null;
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
            const me = res?.data;
            if (!me || !["STAFF", "ADMIN"].includes(me.VaiTro || me.role)) {
                logout();
                return null;
            }
            setUser(me);
            return me;
        } catch (error) {
            if (error?.response?.status === 403 || error?.response?.status === 401) {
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
        role,
        isAuthenticated,
        isAdmin,
        isStaff,
        staffName,
        staffCode,
        avatarUrl,
        setAuth,
        setUser,
        logout,
        fetchMe,
        initAuth,
    };
}
