<template>
  <div class="min-vh-100 d-flex align-items-center justify-content-center p-3" style="background: linear-gradient(135deg, #0a355c 0%, #0f4c81 50%, #eaf3fb 100%)">
    <div class="admin-card shadow-lg overflow-hidden" style="max-width: 920px; width: 100%">
      <div class="row g-0">
        <!-- Left Brand Panel -->
        <div
          class="col-lg-5 d-none d-lg-flex flex-column justify-content-between p-4 text-white"
          style="background: linear-gradient(160deg, #0a355c 0%, #0f4c81 65%, #1d6fb8 100%)"
        >
          <div>
            <div class="d-flex align-items-center gap-3 mb-4">
              <div
                class="rounded-3 bg-white p-1 shadow-sm d-flex align-items-center justify-content-center"
                style="width: 52px; height: 50px; flex-shrink: 0"
              >
                <img :src="logoImg" alt="Logo Thư viện" class="w-100 h-100 object-fit-contain" />
              </div>
              <div>
                <div class="fw-bold">Thư viện Tri Thức</div>
                <div class="small text-white-50">Hệ thống Quản trị (CT449)</div>
              </div>
            </div>

            <h2 class="h4 fw-bold mb-3">Cổng Quản trị Thủ thư & Quản trị viên</h2>
            <p class="small text-white-50 lh-base">
              Quản lý toàn diện kho sách, vị trí kệ, danh mục, vòng đời phiếu mượn – trả, thu tiền phạt và hồ sơ độc giả.
            </p>
          </div>

          <div class="p-3 rounded-3 bg-white bg-opacity-10 small">
            <div class="fw-semibold mb-1"><i class="fa-solid fa-circle-info me-1"></i>Tài khoản mẫu (Seed):</div>
            <div class="text-white-50">Admin: <span class="text-white">0901234567</span> / Admin@123</div>
            <div class="text-white-50">Thủ thư: <span class="text-white">0912345678</span> / Staff@123</div>
          </div>
        </div>

        <!-- Right Login Form -->
        <div class="col-lg-7 bg-white p-4 p-sm-5">
          <div class="d-flex d-lg-none align-items-center gap-2 mb-3 text-library">
            <img :src="logoImg" alt="Logo Thư viện" style="width: 40px; height: 38px; object-fit: contain" />
            <span class="fw-bold fs-5">Thư viện Tri Thức — Quản trị</span>
          </div>

          <h3 class="fw-bold mb-1" style="color: var(--lib-text)">Đăng nhập hệ thống</h3>
          <p class="text-muted small mb-4">Sử dụng số điện thoại (hoặc MSNV) và mật khẩu nhân viên để tiếp tục.</p>

          <div v-if="expiredNotice" class="alert alert-warning py-2 small mb-3">
            <i class="fa-solid fa-clock me-1"></i>Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.
          </div>

          <div v-if="errorMsg" class="alert alert-danger py-2 small mb-3" role="alert">
            <i class="fa-solid fa-circle-exclamation me-1"></i>{{ errorMsg }}
          </div>

          <form @submit.prevent="handleLogin">
            <div class="mb-3">
              <label for="phone" class="form-label fw-semibold small">Số điện thoại / MSNV</label>
              <div class="input-group">
                <span class="input-group-text bg-light text-muted">
                  <i class="fa-solid fa-phone"></i>
                </span>
                <input
                  id="phone"
                  v-model.trim="form.SoDienThoai"
                  type="text"
                  class="form-control"
                  placeholder="Ví dụ: 0901234567 hoặc NV001"
                  required
                  autocomplete="username"
                />
              </div>
            </div>

            <div class="mb-4">
              <label for="password" class="form-label fw-semibold small">Mật khẩu</label>
              <div class="input-group">
                <span class="input-group-text bg-light text-muted">
                  <i class="fa-solid fa-lock"></i>
                </span>
                <input
                  id="password"
                  v-model="form.Password"
                  :type="showPassword ? 'text' : 'password'"
                  class="form-control"
                  placeholder="Nhập mật khẩu"
                  required
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary"
                  @click="showPassword = !showPassword"
                >
                  <i :class="showPassword ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                </button>
              </div>
            </div>

            <button
              type="submit"
              class="btn btn-library w-100 py-2"
              :disabled="loading"
            >
              <span v-if="loading" class="spinner-border spinner-border-sm me-2"></span>
              <i v-else class="fa-solid fa-right-to-bracket me-2"></i>
              Đăng nhập Quản trị
            </button>
          </form>

          <div class="mt-4 pt-3 border-top d-flex flex-wrap justify-content-between align-items-center gap-2 small text-muted">
            <span>Dành riêng cho Thủ thư & Quản trị viên</span>
            <a href="http://localhost:3001" target="_blank" rel="noopener" class="text-library fw-semibold">
              Cổng Độc giả <i class="fa-solid fa-arrow-up-right-from-square ms-1"></i>
            </a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import authService from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth";
import { extractErrorMessage } from "@/utils/format";
import { useToast } from "@/utils/toast";
import logoImg from "@/assets/logo.png";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const toast = useToast();

const form = reactive({
  SoDienThoai: "",
  Password: "",
});

const loading = ref(false);
const showPassword = ref(false);
const errorMsg = ref("");

const expiredNotice = computed(() => route.query.expired === "1");

async function handleLogin() {
  errorMsg.value = "";
  if (!form.SoDienThoai || !form.Password) {
    errorMsg.value = "Vui lòng nhập đầy đủ số điện thoại và mật khẩu.";
    return;
  }

  loading.value = true;
  try {
    const res = await authService.loginStaff({
      SoDienThoai: form.SoDienThoai,
      Password: form.Password,
    });
    const { token, user } = res.data || {};
    if (!token || !user || !["STAFF", "ADMIN"].includes(user.VaiTro)) {
      errorMsg.value = "Tài khoản không có quyền truy cập cổng quản trị.";
      return;
    }

    authStore.setAuth({ token, user });
    toast.success(`Chào mừng ${user.HoTenNV} (${user.VaiTro})!`);

    const redirectPath = typeof route.query.redirect === "string" ? route.query.redirect : "/";
    router.push(redirectPath || "/");
  } catch (error) {
    errorMsg.value = extractErrorMessage(
      error,
      "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin."
    );
  } finally {
    loading.value = false;
  }
}
</script>
