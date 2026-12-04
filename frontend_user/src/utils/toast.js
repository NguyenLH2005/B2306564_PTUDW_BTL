import { reactive } from "vue";

const state = reactive({
    items: [],
});

let counter = 0;

export function useToast() {
    function show(message, type = "info", duration = 4000) {
        const id = ++counter;
        state.items.push({ id, message, type });
        if (duration > 0) {
            setTimeout(() => {
                remove(id);
            }, duration);
        }
        return id;
    }

    function remove(id) {
        const idx = state.items.findIndex((item) => item.id === id);
        if (idx !== -1) {
            state.items.splice(idx, 1);
        }
    }

    return {
        toasts: state.items,
        show,
        remove,
        success: (msg, duration = 3800) => show(msg, "success", duration),
        error: (msg, duration = 5000) => show(msg, "danger", duration),
        warning: (msg, duration = 4500) => show(msg, "warning", duration),
        info: (msg, duration = 3800) => show(msg, "info", duration),
    };
}
