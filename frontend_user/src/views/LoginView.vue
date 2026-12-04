<template>
  <div class="container py-5">
    <div class="row justify-content-center">
      <div class="col-12 col-md-8 col-lg-5">
        <div class="lib-card overflow-hidden">
          <div class="p-4 text-center text-white" style="background: linear-gradient(135deg, #0b3963, #1d6fb8)">
            <div class="login-emblem mx-auto mb-2 bg-white p-1 shadow-sm">
              <img :src="logoImg" alt="Logo Thư viện" class="w-100 h-100 object-fit-contain" />
            </div>
            <h4 class="fw-bold mb-1">Đăng nhập Độc giả</h4>
            <p class="small text-white text-opacity-75 mb-0">
              Đăng nhập bằng số điện thoại đã đăng ký với thư viện
            </p>
          </div>

          <form class="p-4" novalidate @submit.prevent="handleSubmit">
            <div v-if="route.query.expired === '1'" class="alert alert-warning small mb-3">
              <i class="fa-solid fa-clock me-1.5"></i>
              Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.
            </div>

            <div v-if="errorMsg" class="alert alert-danger small mb-3">
              <i class="fa-solid fa-circle-exclamation me-1.5"></i>{{ errorMsg }}
            </div>

            <div class="mb-3">
              <label for="loginPhone" class="form-label small fw-semibold">
                Số điện thoại <span class="text-danger">*</span>
              </label>
              <div class="input-group">
                <span class="input-group-text bg-white text-muted">
                  <i class="fa-solid fa-phone"></i>
                </span>
                <input
                  id="loginPhone"
                  v-model.trim="form.DienThoai"
                  type="tel"
                  class="form-control tabular-nums"
                  :class="{ 'is-invalid': fieldErrors.DienThoai }"
                  placeholder="Nhập số điện thoại (VD: 0987654321)"
                  autocomplete="tel"
                />
                <div v-if="fieldErrors.DienThoai" class="invalid-feedback">
                  {{ fieldErrors.DienThoai }}
                </div>
              </div>
            </div>

            <div class="mb-4">
              <label for="loginPassword" class="form-label small fw-semibold">
                Mật khẩu <span class="text-danger">*</span>
              </label>
              <div class="input-group">
                <span class="input-group-text bg-white text-muted">
                  <i class="fa-solid fa-lock"></i>
                </span>
                <input
                  id="loginPassword"
                  v-model="form.MatKhau"
                  :type="showPassword ? 'text' : 'password'"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.MatKhau }"
                  placeholder="Nhập mật khẩu"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary"
                  aria-label="Hiện/ẩn mật khẩu"
                  @click="showPassword = !showPassword"
                >
                  <i class="fa-regular" :class="showPassword ? 'fa-eye-slash' : 'fa-eye'"></i>
                </button>
                <div v-if="fieldErrors.MatKhau" class="invalid-feedback">
                  {{ fieldErrors.MatKhau }}
                </div>
              </div>
            </div>

            <button
              type="submit"
              class="btn btn-library w-100 rounded-pill py-2.5 fw-semibold"
              :disabled="submitting"
            >
              <span v-if="submitting" class="spinner-border spinner-border-sm me-2"></span>
              <i v-else class="fa-solid fa-right-to-bracket me-2"></i>
              Đăng nhập
            </button>

            <div class="text-center mt-4 pt-3 border-top small text-muted">
              Chưa có thẻ độc giả?
              <router-link to="/register" class="text-library fw-semibold ms-1">
                Đăng ký tài khoản mới
              </router-link>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from "vue";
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
  DienThoai: "",
  MatKhau: "",
});

const fieldErrors = reactive({
  DienThoai: "",
  MatKhau: "",
});

const showPassword = ref(false);
const submitting = ref(false);
const errorMsg = ref("");

function validateForm() {
  fieldErrors.DienThoai = "";
  fieldErrors.MatKhau = "";
  let valid = true;

  const phone = form.DienThoai.replace(/\s+/g, "");
  if (!phone) {
    fieldErrors.DienThoai = "Vui lòng nhập số điện thoại.";
    valid = false;
  } else if (!/^\d{9,11}$/.test(phone)) {
    fieldErrors.DienThoai = "Số điện thoại phải gồm 9–11 chữ số.";
    valid = false;
  }

  if (!form.MatKhau) {
    fieldErrors.MatKhau = "Vui lòng nhập mật khẩu.";
    valid = false;
  }

  return valid;
}

async function handleSubmit() {
  errorMsg.value = "";
  if (!validateForm()) return;

  submitting.value = true;
  try {
    const res = await authService.loginReader({
      DienThoai: form.DienThoai.replace(/\s+/g, ""),
      MatKhau: form.MatKhau,
    });
    authStore.setAuth(res.data);
    try {
      await authStore.fetchMe();
    } catch {
      // Login already succeeded
    }
    toast.success(`Chào mừng ${authStore.fullName.value || "độc giả"} quay trở lại!`);
    const redirect = typeof route.query.redirect === "string" ? route.query.redirect : "/";
    router.push(redirect);
  } catch (error) {
    errorMsg.value = extractErrorMessage(error, "Đăng nhập thất bại. Vui lòng kiểm tra lại.");
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.login-emblem {
  width: 64px;
  height: 60px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.py-2\.5 {
  padding-top: 0.65rem;
  padding-bottom: 0.65rem;
}

.me-1\.5 {
  margin-right: 0.35rem;
}
</style>
