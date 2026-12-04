<template>
  <header class="admin-topbar">
    <div class="d-flex align-items-center gap-3 min-w-0">
      <button
        type="button"
        class="btn btn-light border d-lg-none px-2 py-1"
        aria-label="Mở menu"
        @click="$emit('toggle-sidebar')"
      >
        <i class="fa-solid fa-bars text-library"></i>
      </button>

      <div class="min-w-0">
        <h1 class="h5 fw-bold mb-0 text-truncate" style="color: var(--lib-text)">
          {{ route.meta?.title || "Bảng điều khiển" }}
        </h1>
        <p v-if="route.meta?.subtitle" class="text-muted small mb-0 d-none d-sm-block text-truncate">
          {{ route.meta.subtitle }}
        </p>
      </div>
    </div>

    <div class="d-flex align-items-center gap-2 flex-shrink-0">
      <router-link
        to="/borrows?status=ChoDuyet"
        class="btn btn-sm btn-outline-library d-none d-md-inline-flex align-items-center gap-1"
      >
        <i class="fa-regular fa-clock"></i>
        <span>Phiếu chờ duyệt</span>
      </router-link>

      <div class="dropdown">
        <button
          class="btn btn-light border rounded-pill px-2 py-1 d-flex align-items-center gap-2 dropdown-toggle"
          type="button"
          data-bs-toggle="dropdown"
          aria-expanded="false"
        >
          <img
            :src="authStore.avatarUrl.value || DEFAULT_AVATAR"
            alt="Nhân viên"
            class="rounded-circle object-fit-cover"
            style="width: 30px; height: 30px"
            @error="onAvatarImgError"
          />
          <div class="text-start d-none d-sm-block lh-1">
            <div class="fw-semibold text-dark" style="font-size: 0.82rem">
              {{ authStore.staffName.value }}
            </div>
            <span
              class="badge mt-1"
              :class="authStore.isAdmin.value ? 'bg-primary-subtle text-primary' : 'bg-info-subtle text-info-emphasis'"
              style="font-size: 0.68rem"
            >
              {{ authStore.isAdmin.value ? "ADMIN" : "STAFF" }}
            </span>
          </div>
        </button>

        <ul class="dropdown-menu dropdown-menu-end shadow-lg border-0 mt-2" style="min-width: 230px">
          <li class="px-3 py-2 border-bottom">
            <div class="fw-bold small text-dark">{{ authStore.staffName.value }}</div>
            <div class="text-muted" style="font-size: 0.78rem">
              Mã NV: {{ authStore.staffCode.value }} · {{ authStore.state.user?.ChucVu || "Nhân viên" }}
            </div>
            <div class="text-muted" style="font-size: 0.78rem">
              SĐT: {{ authStore.state.user?.SoDienThoai || "—" }}
            </div>
          </li>
          <li>
            <button type="button" class="dropdown-item py-2 d-flex align-items-center gap-2" @click="openPasswordModal">
              <i class="fa-solid fa-key text-library"></i>
              <span>Đổi mật khẩu</span>
            </button>
          </li>
          <li><hr class="dropdown-divider my-1" /></li>
          <li>
            <button
              type="button"
              class="dropdown-item py-2 text-danger d-flex align-items-center gap-2"
              @click="handleLogout"
            >
              <i class="fa-solid fa-right-from-bracket"></i>
              <span>Đăng xuất</span>
            </button>
          </li>
        </ul>
      </div>
    </div>
  </header>

  <!-- Change Password Modal -->
  <div v-if="showPasswordModal" class="lib-modal-backdrop" @click.self="closePasswordModal">
    <div class="lib-modal-dialog" style="max-width: 440px">
      <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
        <h5 class="fw-bold mb-0 text-library">
          <i class="fa-solid fa-key me-2"></i>Đổi mật khẩu tài khoản
        </h5>
        <button type="button" class="btn-close" @click="closePasswordModal"></button>
      </div>

      <form class="p-4" @submit.prevent="submitChangePassword">
        <div v-if="pwdError" class="alert alert-danger py-2 small mb-3">
          <i class="fa-solid fa-circle-exclamation me-1"></i>{{ pwdError }}
        </div>

        <div class="mb-3">
          <label class="form-label fw-semibold small">Mật khẩu hiện tại</label>
          <input
            v-model="pwdForm.currentPassword"
            type="password"
            class="form-control"
            required
            placeholder="Nhập mật khẩu hiện tại"
          />
        </div>

        <div class="mb-3">
          <label class="form-label fw-semibold small">Mật khẩu mới</label>
          <input
            v-model="pwdForm.newPassword"
            type="password"
            class="form-control"
            required
            minlength="6"
            placeholder="Tối thiểu 6 ký tự"
          />
        </div>

        <div class="mb-3">
          <label class="form-label fw-semibold small">Xác nhận mật khẩu mới</label>
          <input
            v-model="pwdForm.confirmPassword"
            type="password"
            class="form-control"
            required
            minlength="6"
            placeholder="Nhập lại mật khẩu mới"
          />
        </div>

        <div class="d-flex justify-content-end gap-2 pt-2">
          <button type="button" class="btn btn-light border" @click="closePasswordModal">Hủy</button>
          <button type="submit" class="btn btn-library" :disabled="submittingPwd">
            <span v-if="submittingPwd" class="spinner-border spinner-border-sm me-1"></span>
            Lưu mật khẩu
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import authService from "@/services/auth.service";
import { DEFAULT_AVATAR, extractErrorMessage, onAvatarImgError } from "@/utils/format";
import { useToast } from "@/utils/toast";

defineEmits(["toggle-sidebar"]);

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const toast = useToast();

const showPasswordModal = ref(false);
const submittingPwd = ref(false);
const pwdError = ref("");
const pwdForm = reactive({
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
});

function openPasswordModal() {
  pwdError.value = "";
  pwdForm.currentPassword = "";
  pwdForm.newPassword = "";
  pwdForm.confirmPassword = "";
  showPasswordModal.value = true;
}

function closePasswordModal() {
  if (!submittingPwd.value) {
    showPasswordModal.value = false;
  }
}

async function submitChangePassword() {
  pwdError.value = "";
  if (pwdForm.newPassword !== pwdForm.confirmPassword) {
    pwdError.value = "Mật khẩu xác nhận không khớp.";
    return;
  }
  submittingPwd.value = true;
  try {
    await authService.changePassword({
      currentPassword: pwdForm.currentPassword,
      newPassword: pwdForm.newPassword,
    });
    toast.success("Đổi mật khẩu thành công.");
    showPasswordModal.value = false;
  } catch (error) {
    pwdError.value = extractErrorMessage(error, "Không thể đổi mật khẩu.");
  } finally {
    submittingPwd.value = false;
  }
}

function handleLogout() {
  authStore.logout();
  toast.info("Đã đăng xuất khỏi cổng quản trị.");
  router.push({ name: "login" });
}
</script>
