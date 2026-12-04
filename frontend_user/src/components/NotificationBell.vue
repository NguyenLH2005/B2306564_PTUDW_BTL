<template>
  <div ref="rootRef" class="position-relative">
    <button
      type="button"
      class="btn btn-light border position-relative rounded-circle d-flex align-items-center justify-content-center"
      style="width: 40px; height: 40px"
      aria-label="Thông báo"
      @click="toggleDropdown"
    >
      <i class="fa-regular fa-bell text-library fs-6"></i>
      <span
        v-if="unreadCount > 0"
        class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger tabular-nums"
        style="font-size: 0.65rem; min-width: 18px"
      >
        {{ unreadCount > 99 ? "99+" : unreadCount }}
      </span>
    </button>

    <div
      v-if="isOpen"
      class="dropdown-menu dropdown-menu-end show shadow-lg border rounded-4 p-0 mt-2 notification-dropdown"
    >
      <div
        class="d-flex align-items-center justify-content-between px-3 py-2.5 border-bottom bg-light rounded-top-4"
      >
        <div class="d-flex align-items-center gap-2">
          <i class="fa-solid fa-bell text-library"></i>
          <span class="fw-bold small text-dark">Thông báo</span>
          <span v-if="unreadCount > 0" class="badge rounded-pill bg-primary-subtle text-primary">
            {{ unreadCount }} mới
          </span>
        </div>
        <button
          type="button"
          class="btn btn-link btn-sm text-decoration-none p-0 fw-semibold"
          :disabled="unreadCount === 0 || markingAll"
          @click="handleMarkAllRead"
        >
          <span v-if="markingAll" class="spinner-border spinner-border-sm me-1"></span>
          Đánh dấu đã đọc tất cả
        </button>
      </div>

      <div class="notification-list">
        <div v-if="loading && items.length === 0" class="text-center py-4 text-muted small">
          <div class="spinner-border spinner-border-sm text-primary mb-2"></div>
          <div>Đang tải thông báo...</div>
        </div>

        <div v-else-if="items.length === 0" class="text-center py-4 px-3 text-muted small">
          <div class="mb-2 d-flex justify-content-center">
            <i class="fa-regular fa-bell-slash fs-4 text-secondary"></i>
          </div>
          Bạn chưa có thông báo nào.
        </div>

        <button
          v-for="item in items"
          :key="item._id"
          type="button"
          class="dropdown-item notification-item text-wrap px-3 py-2.5 border-bottom"
          :class="{ 'notification-unread': !item.DaDoc }"
          @click="handleClickItem(item)"
        >
          <div class="d-flex align-items-start gap-2.5">
            <div class="notification-icon flex-shrink-0 mt-1" :class="typeIconBg(item.Loai)">
              <i :class="typeIconClass(item.Loai)"></i>
            </div>
            <div class="flex-grow-1 min-w-0">
              <div class="d-flex align-items-center justify-content-between gap-2">
                <span class="fw-semibold small text-dark text-truncate">{{ item.TieuDe }}</span>
                <span v-if="!item.DaDoc" class="unread-dot flex-shrink-0" title="Chưa đọc"></span>
              </div>
              <p class="mb-1 text-secondary small lh-sm" style="font-size: 0.8rem">
                {{ item.NoiDung }}
              </p>
              <span class="text-muted" style="font-size: 0.72rem">
                <i class="fa-regular fa-clock me-1"></i>{{ formatRelativeTime(item.ThoiGian) }}
              </span>
            </div>
          </div>
        </button>
      </div>

      <div class="px-3 py-2 text-center bg-white rounded-bottom-4">
        <router-link
          to="/history"
          class="small fw-semibold text-library text-decoration-none"
          @click="isOpen = false"
        >
          Xem lịch sử mượn sách <i class="fa-solid fa-arrow-right ms-1"></i>
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import notificationService from "@/services/notification.service";
import { useAuthStore } from "@/stores/auth";
import { extractErrorMessage, formatRelativeTime } from "@/utils/format";
import { useToast } from "@/utils/toast";

const router = useRouter();
const authStore = useAuthStore();
const toast = useToast();

const rootRef = ref(null);
const isOpen = ref(false);
const loading = ref(false);
const markingAll = ref(false);
const items = ref([]);

const unreadCount = computed(() => authStore.state.unreadNotifications);

let pollTimer = null;

async function fetchNotifications({ silent = true } = {}) {
  if (!authStore.isAuthenticated.value) {
    items.value = [];
    return;
  }
  if (!silent) loading.value = true;
  try {
    const res = await notificationService.getNotifications({ limit: 15 });
    items.value = res?.data || [];
    authStore.setUnreadCount(res?.unreadCount ?? 0);
  } catch (error) {
    if (!silent) {
      toast.error(extractErrorMessage(error, "Không thể tải thông báo."));
    }
  } finally {
    loading.value = false;
  }
}

function toggleDropdown() {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    fetchNotifications({ silent: false });
  }
}

async function handleClickItem(item) {
  if (!item.DaDoc) {
    try {
      await notificationService.markAsRead(item._id);
      item.DaDoc = true;
      authStore.setUnreadCount(Math.max(0, unreadCount.value - 1));
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  }
  isOpen.value = false;
  if (item.MaPhieuMuon) {
    router.push({ name: "history" });
  }
}

async function handleMarkAllRead() {
  if (unreadCount.value === 0 || markingAll.value) return;
  markingAll.value = true;
  try {
    await notificationService.markAllAsRead();
    items.value = items.value.map((n) => ({ ...n, DaDoc: true }));
    authStore.setUnreadCount(0);
    toast.success("Đã đánh dấu tất cả thông báo là đã đọc.");
  } catch (error) {
    toast.error(extractErrorMessage(error));
  } finally {
    markingAll.value = false;
  }
}

function typeIconClass(loai) {
  if (loai === "ThanhCong") return "fa-solid fa-circle-check text-success";
  if (loai === "CanhBao") return "fa-solid fa-triangle-exclamation text-warning";
  return "fa-solid fa-circle-info text-primary";
}

function typeIconBg(loai) {
  if (loai === "ThanhCong") return "bg-success-subtle";
  if (loai === "CanhBao") return "bg-warning-subtle";
  return "bg-primary-subtle";
}

function handleOutsideClick(event) {
  if (isOpen.value && rootRef.value && !rootRef.value.contains(event.target)) {
    isOpen.value = false;
  }
}

watch(
  () => authStore.isAuthenticated.value,
  (loggedIn) => {
    if (loggedIn) {
      fetchNotifications({ silent: true });
    } else {
      items.value = [];
      isOpen.value = false;
    }
  }
);

onMounted(() => {
  document.addEventListener("click", handleOutsideClick);
  if (authStore.isAuthenticated.value) {
    fetchNotifications({ silent: true });
  }
  pollTimer = setInterval(() => {
    if (authStore.isAuthenticated.value) {
      fetchNotifications({ silent: true });
    }
  }, 45000);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleOutsideClick);
  if (pollTimer) clearInterval(pollTimer);
});

defineExpose({ fetchNotifications });
</script>

<style scoped>
.notification-dropdown {
  width: min(370px, 92vw);
  position: absolute;
  right: 0;
  left: auto;
  z-index: 1050;
}

.notification-list {
  max-height: 360px;
  overflow-y: auto;
}

.notification-item {
  white-space: normal;
  transition: background-color 0.15s ease;
}

.notification-item:hover {
  background-color: #f8fafc;
}

.notification-unread {
  background-color: #f0f7ff;
}

.notification-icon {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85rem;
}

.unread-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #0f4c81;
}

.py-2\.5 {
  padding-top: 0.65rem;
  padding-bottom: 0.65rem;
}

.gap-2\.5 {
  gap: 0.65rem;
}
</style>
