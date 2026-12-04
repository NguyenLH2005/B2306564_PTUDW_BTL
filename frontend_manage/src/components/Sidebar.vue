<template>
  <div v-if="open" class="admin-sidebar-backdrop d-lg-none" @click="$emit('close')"></div>

  <aside class="admin-sidebar" :class="{ 'is-open': open }">
    <!-- Brand -->
    <div
      class="d-flex align-items-center justify-content-between px-3 border-bottom"
      style="height: var(--lib-topbar-height); border-color: #e2eaf4 !important"
    >
      <router-link to="/" class="d-flex align-items-center gap-2 text-dark">
        <div
          class="rounded-3 d-flex align-items-center justify-content-center shadow-sm bg-white p-1"
          style="width: 42px; height: 42px; flex-shrink: 0; border: 1px solid #cfe0f5"
        >
          <img :src="logoImg" alt="Logo Thư viện" class="w-100 h-100 object-fit-contain" />
        </div>
        <div class="lh-sm">
          <div class="fw-bold text-library" style="font-size: 0.98rem">Thư viện Tri Thức</div>
          <div class="text-muted" style="font-size: 0.74rem">
            {{ authStore.isAdmin.value ? "Cổng Quản trị viên" : "Cổng Thủ thư" }}
          </div>
        </div>
      </router-link>

      <button
        type="button"
        class="btn btn-sm btn-soft-neutral d-lg-none"
        aria-label="Đóng menu"
        @click="$emit('close')"
      >
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>

    <!-- Navigation -->
    <nav class="flex-grow-1 overflow-y-auto py-2 sidebar-nav-scroll">
      <div class="sidebar-section-label">Tổng quan</div>
      <router-link to="/" class="sidebar-nav-link" exact-active-class="is-active">
        <i class="fa-solid fa-chart-line"></i>
        <span>Bảng điều khiển</span>
      </router-link>

      <div class="sidebar-section-label">Nghiệp vụ thư viện</div>
      <router-link
        to="/borrows"
        class="sidebar-nav-link"
        :class="{ 'is-active': route.path.startsWith('/borrows') }"
      >
        <i class="fa-solid fa-arrow-right-arrow-left"></i>
        <span>Mượn – Trả sách</span>
      </router-link>

      <router-link
        to="/books"
        class="sidebar-nav-link"
        :class="{ 'is-active': route.path.startsWith('/books') }"
      >
        <i class="fa-solid fa-book"></i>
        <span>Quản lý Sách</span>
      </router-link>

      <router-link
        to="/readers"
        class="sidebar-nav-link"
        :class="{ 'is-active': route.path.startsWith('/readers') }"
      >
        <i class="fa-solid fa-users"></i>
        <span>Quản lý Độc giả</span>
      </router-link>

      <div class="sidebar-section-label">Danh mục kho sách</div>
      <router-link
        to="/publishers"
        class="sidebar-nav-link"
        :class="{ 'is-active': route.path.startsWith('/publishers') }"
      >
        <i class="fa-solid fa-building"></i>
        <span>Nhà xuất bản</span>
      </router-link>

      <router-link
        to="/categories"
        class="sidebar-nav-link"
        :class="{ 'is-active': route.path.startsWith('/categories') }"
      >
        <i class="fa-solid fa-tags"></i>
        <span>Thể loại sách</span>
      </router-link>

      <router-link
        to="/shelves"
        class="sidebar-nav-link"
        :class="{ 'is-active': route.path.startsWith('/shelves') }"
      >
        <i class="fa-solid fa-layer-group"></i>
        <span>Kệ sách</span>
      </router-link>

      <template v-if="authStore.isAdmin.value">
        <div class="sidebar-section-label">Quản trị hệ thống</div>
        <router-link
          to="/staffs"
          class="sidebar-nav-link"
          :class="{ 'is-active': route.path.startsWith('/staffs') }"
        >
          <i class="fa-solid fa-user-shield"></i>
          <span>Quản lý Nhân viên</span>
        </router-link>
      </template>
    </nav>

    <!-- Bottom Staff Card -->
    <div class="p-3 border-top" style="border-color: #e2eaf4 !important">
      <div
        class="rounded-3 p-2 bg-white d-flex align-items-center gap-2"
        style="border: 1px solid #dbe6f3"
      >
        <img
          :src="authStore.avatarUrl.value || DEFAULT_AVATAR"
          alt="Avatar"
          class="rounded-circle object-fit-cover bg-light border"
          style="width: 36px; height: 36px; flex-shrink: 0"
          @error="onAvatarImgError"
        />
        <div class="min-w-0 flex-grow-1">
          <div class="text-dark fw-semibold text-truncate" style="font-size: 0.84rem">
            {{ authStore.staffName.value }}
          </div>
          <div class="text-muted text-truncate" style="font-size: 0.72rem">
            {{ authStore.staffCode.value }} ·
            {{ authStore.isAdmin.value ? "Quản trị viên" : "Thủ thư" }}
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { useRoute } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { DEFAULT_AVATAR, onAvatarImgError } from "@/utils/format";
import logoImg from "@/assets/logo.png";

defineProps({
  open: {
    type: Boolean,
    default: false,
  },
});

defineEmits(["close"]);

const route = useRoute();
const authStore = useAuthStore();
</script>
