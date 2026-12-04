<template>
  <header class="sticky-top bg-white border-bottom shadow-sm" style="z-index: 1030">
    <nav class="navbar navbar-expand-lg py-2">
      <div class="container">
        <router-link to="/" class="navbar-brand d-flex align-items-center gap-2.5 me-4">
          <img :src="logoImg" alt="Logo Thư viện" class="brand-logo" />
          <div class="lh-1">
            <div class="fw-bold text-library fs-6">Thư viện Tri Thức</div>
            <small class="text-muted" style="font-size: 0.72rem">Cổng Độc giả Trực tuyến</small>
          </div>
        </router-link>

        <div class="d-flex align-items-center gap-2 d-lg-none">
          <NotificationBell v-if="isAuthenticated" />
          <button
            class="navbar-toggler border-0 shadow-none"
            type="button"
            aria-label="Mở menu điều hướng"
            @click="mobileMenuOpen = !mobileMenuOpen"
          >
            <i class="fa-solid" :class="mobileMenuOpen ? 'fa-xmark' : 'fa-bars'"></i>
          </button>
        </div>

        <div class="collapse navbar-collapse" :class="{ show: mobileMenuOpen }">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0 gap-1 mt-2 mt-lg-0">
            <li class="nav-item">
              <router-link
                to="/"
                class="nav-link nav-link-lib"
                exact-active-class="router-link-active"
                @click="mobileMenuOpen = false"
              >
                <i class="fa-solid fa-house me-1.5"></i>Trang chủ
              </router-link>
            </li>
            <li class="nav-item">
              <router-link
                to="/history"
                class="nav-link nav-link-lib"
                @click="mobileMenuOpen = false"
              >
                <i class="fa-solid fa-clock-rotate-left me-1.5"></i>Lịch sử mượn
              </router-link>
            </li>
            <li class="nav-item">
              <router-link
                to="/rules"
                class="nav-link nav-link-lib"
                @click="mobileMenuOpen = false"
              >
                <i class="fa-solid fa-scale-balanced me-1.5"></i>Quy định mượn sách
              </router-link>
            </li>
          </ul>

          <div class="d-flex align-items-center gap-2.5 pb-2 pb-lg-0">
            <template v-if="!isAuthenticated">
              <router-link
                to="/login"
                class="btn btn-outline-library px-3 rounded-pill"
                @click="mobileMenuOpen = false"
              >
                <i class="fa-solid fa-right-to-bracket me-1.5"></i>Đăng nhập
              </router-link>
              <router-link
                to="/register"
                class="btn btn-library px-3 rounded-pill"
                @click="mobileMenuOpen = false"
              >
                <i class="fa-solid fa-user-plus me-1.5"></i>Đăng ký
              </router-link>
            </template>

            <template v-else>
              <div class="d-none d-lg-block">
                <NotificationBell />
              </div>

              <div ref="accountMenuRef" class="position-relative">
                <button
                  type="button"
                  class="btn btn-light border rounded-pill d-flex align-items-center gap-2 py-1 ps-1.5 pe-3"
                  @click="accountMenuOpen = !accountMenuOpen"
                >
                  <img
                    :src="displayAvatar"
                    alt="Avatar độc giả"
                    class="rounded-circle object-fit-cover border"
                    width="32"
                    height="32"
                    @error="avatarFailed = true"
                  />
                  <div class="text-start lh-sm">
                    <div class="fw-semibold small text-dark">{{ fullName || user?.MaDocGia }}</div>
                    <div class="text-muted" style="font-size: 0.7rem">{{ user?.MaDocGia }}</div>
                  </div>
                  <i class="fa-solid fa-chevron-down text-muted small ms-1"></i>
                </button>

                <div
                  v-if="accountMenuOpen"
                  class="dropdown-menu dropdown-menu-end show shadow-lg border rounded-4 p-2 mt-2 position-absolute end-0"
                  style="min-width: 240px; z-index: 1050"
                >
                  <div class="px-2.5 py-2 border-bottom mb-1">
                    <div class="fw-bold small text-dark">{{ fullName }}</div>
                    <div class="text-muted small">{{ user?.DienThoai }}</div>
                    <span
                      v-if="cardMeta"
                      class="badge rounded-pill mt-1.5"
                      :class="cardMeta.badgeClass"
                    >
                      <i :class="cardMeta.icon" class="me-1"></i>{{ cardMeta.label }}
                    </span>
                  </div>
                  <router-link
                    to="/profile"
                    class="dropdown-item rounded-3 py-2"
                    @click="closeMenus"
                  >
                    <i class="fa-regular fa-id-card me-2 text-library"></i>Hồ sơ cá nhân
                  </router-link>
                  <router-link
                    to="/history"
                    class="dropdown-item rounded-3 py-2"
                    @click="closeMenus"
                  >
                    <i class="fa-solid fa-book-bookmark me-2 text-library"></i>Lịch sử mượn sách
                  </router-link>
                  <hr class="dropdown-divider my-1" />
                  <button
                    type="button"
                    class="dropdown-item rounded-3 py-2 text-danger fw-medium"
                    @click="handleLogout"
                  >
                    <i class="fa-solid fa-arrow-right-from-bracket me-2"></i>Đăng xuất
                  </button>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </nav>
  </header>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import NotificationBell from "@/components/NotificationBell.vue";
import { useAuthStore } from "@/stores/auth";
import { CARD_STATUS_META, DEFAULT_AVATAR } from "@/utils/format";
import { useToast } from "@/utils/toast";
import logoImg from "@/assets/logo.png";

const router = useRouter();
const authStore = useAuthStore();
const toast = useToast();

const mobileMenuOpen = ref(false);
const accountMenuOpen = ref(false);
const accountMenuRef = ref(null);
const avatarFailed = ref(false);

const isAuthenticated = computed(() => authStore.isAuthenticated.value);
const user = computed(() => authStore.state.user);
const fullName = computed(() => authStore.fullName.value);
const cardMeta = computed(() => CARD_STATUS_META[authStore.cardStatus.value] || null);

const displayAvatar = computed(() => {
  if (avatarFailed.value || !authStore.avatarUrl.value) {
    return DEFAULT_AVATAR;
  }
  return authStore.avatarUrl.value;
});

watch(
  () => authStore.avatarUrl.value,
  () => {
    avatarFailed.value = false;
  }
);

function closeMenus() {
  accountMenuOpen.value = false;
  mobileMenuOpen.value = false;
}

function handleLogout() {
  closeMenus();
  authStore.logout();
  toast.info("Bạn đã đăng xuất khỏi hệ thống.");
  router.push({ name: "home" });
}

function onClickOutside(event) {
  if (accountMenuOpen.value && accountMenuRef.value && !accountMenuRef.value.contains(event.target)) {
    accountMenuOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener("click", onClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", onClickOutside);
});
</script>

<style scoped>
.brand-logo {
  width: 44px;
  height: 42px;
  object-fit: contain;
  flex-shrink: 0;
}

.gap-2\.5 {
  gap: 0.65rem;
}

.me-1\.5 {
  margin-right: 0.4rem;
}

.ps-1\.5 {
  padding-left: 0.4rem;
}

.px-2\.5 {
  padding-left: 0.65rem;
  padding-right: 0.65rem;
}

.mt-1\.5 {
  margin-top: 0.35rem;
}
</style>
