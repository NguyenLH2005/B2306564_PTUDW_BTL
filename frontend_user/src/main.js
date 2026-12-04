import { createApp } from "vue";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "@/assets/main.css";

import App from "./App.vue";
import router from "./router";
import { setUnauthorizedHandler } from "@/services/api.service";
import { useAuthStore } from "@/stores/auth";

setUnauthorizedHandler(() => {
    const authStore = useAuthStore();
    const hadToken = Boolean(authStore.state.token);
    authStore.logout();

    const currentRoute = router.currentRoute.value;
    if (currentRoute.name !== "login") {
        router
            .push({
                name: "login",
                query: {
                    ...(hadToken ? { expired: "1" } : {}),
                    ...(currentRoute.fullPath && currentRoute.fullPath !== "/login"
                        ? { redirect: currentRoute.fullPath }
                        : {}),
                },
            })
            .catch(() => {});
    }
});

const app = createApp(App);
app.use(router);
app.mount("#app");
