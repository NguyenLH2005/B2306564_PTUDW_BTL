<template>
  <div class="container py-5">
    <div class="row justify-content-center">
      <div class="col-12 col-lg-7">
        <div class="lib-card overflow-hidden">
          <div class="p-4 text-center text-white" style="background: linear-gradient(135deg, #0b3963, #1d6fb8)">
            <div
              class="mx-auto mb-2 bg-white rounded-4 p-1 shadow-sm d-flex align-items-center justify-content-center"
              style="width: 64px; height: 60px"
            >
              <img :src="logoImg" alt="Logo Thư viện" class="w-100 h-100 object-fit-contain" />
            </div>
            <h4 class="fw-bold mb-1">Đăng ký Thẻ Độc giả Trực tuyến</h4>
            <p class="small text-white text-opacity-75 mb-0">
              Hệ thống tự động cấp mã độc giả và kích hoạt quyền mượn sách ngay sau khi đăng ký
            </p>
          </div>

          <form class="p-4 p-md-5" novalidate @submit.prevent="handleSubmit">
            <div v-if="errorMsg" class="alert alert-danger small mb-4">
              <i class="fa-solid fa-circle-exclamation me-1.5"></i>{{ errorMsg }}
            </div>

            <div class="row g-3">
              <div class="col-md-6">
                <label for="regHoLot" class="form-label small fw-semibold">
                  Họ lót <span class="text-danger">*</span>
                </label>
                <input
                  id="regHoLot"
                  v-model.trim="form.HoLot"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.HoLot }"
                  placeholder="VD: Nguyễn Văn"
                />
                <div v-if="fieldErrors.HoLot" class="invalid-feedback">{{ fieldErrors.HoLot }}</div>
              </div>

              <div class="col-md-6">
                <label for="regTen" class="form-label small fw-semibold">
                  Tên <span class="text-danger">*</span>
                </label>
                <input
                  id="regTen"
                  v-model.trim="form.Ten"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.Ten }"
                  placeholder="VD: Minh"
                />
                <div v-if="fieldErrors.Ten" class="invalid-feedback">{{ fieldErrors.Ten }}</div>
              </div>

              <div class="col-md-6">
                <label for="regPhone" class="form-label small fw-semibold">
                  Số điện thoại (dùng đăng nhập) <span class="text-danger">*</span>
                </label>
                <input
                  id="regPhone"
                  v-model.trim="form.DienThoai"
                  type="tel"
                  class="form-control tabular-nums"
                  :class="{ 'is-invalid': fieldErrors.DienThoai }"
                  placeholder="9–11 chữ số (VD: 0912345678)"
                />
                <div v-if="fieldErrors.DienThoai" class="invalid-feedback">
                  {{ fieldErrors.DienThoai }}
                </div>
              </div>

              <div class="col-md-6">
                <label for="regEmail" class="form-label small fw-semibold">Email</label>
                <input
                  id="regEmail"
                  v-model.trim="form.Email"
                  type="email"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.Email }"
                  placeholder="example@library.vn (không bắt buộc)"
                />
                <div v-if="fieldErrors.Email" class="invalid-feedback">{{ fieldErrors.Email }}</div>
              </div>

              <div class="col-md-6">
                <label for="regDob" class="form-label small fw-semibold">Ngày sinh</label>
                <input
                  id="regDob"
                  v-model="form.NgaySinh"
                  type="date"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.NgaySinh }"
                />
                <div v-if="fieldErrors.NgaySinh" class="invalid-feedback">
                  {{ fieldErrors.NgaySinh }}
                </div>
              </div>

              <div class="col-md-6">
                <label for="regPhai" class="form-label small fw-semibold">Giới tính</label>
                <select id="regPhai" v-model="form.Phai" class="form-select">
                  <option value="Nam">Nam</option>
                  <option value="Nu">Nữ</option>
                  <option value="Khac">Khác</option>
                </select>
              </div>

              <div class="col-12">
                <label for="regAddress" class="form-label small fw-semibold">Địa chỉ</label>
                <input
                  id="regAddress"
                  v-model.trim="form.DiaChi"
                  type="text"
                  class="form-control"
                  placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố"
                />
              </div>

              <div class="col-md-6">
                <label for="regPwd" class="form-label small fw-semibold">
                  Mật khẩu <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <input
                    id="regPwd"
                    v-model="form.MatKhau"
                    :type="showPwd ? 'text' : 'password'"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.MatKhau }"
                    placeholder="Ít nhất 6 ký tự"
                  />
                  <button
                    type="button"
                    class="btn btn-outline-secondary"
                    @click="showPwd = !showPwd"
                  >
                    <i class="fa-regular" :class="showPwd ? 'fa-eye-slash' : 'fa-eye'"></i>
                  </button>
                  <div v-if="fieldErrors.MatKhau" class="invalid-feedback">
                    {{ fieldErrors.MatKhau }}
                  </div>
                </div>
              </div>

              <div class="col-md-6">
                <label for="regConfirmPwd" class="form-label small fw-semibold">
                  Xác nhận mật khẩu <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <input
                    id="regConfirmPwd"
                    v-model="form.confirmPassword"
                    :type="showConfirmPwd ? 'text' : 'password'"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.confirmPassword }"
                    placeholder="Nhập lại mật khẩu"
                  />
                  <button
                    type="button"
                    class="btn btn-outline-secondary"
                    @click="showConfirmPwd = !showConfirmPwd"
                  >
                    <i class="fa-regular" :class="showConfirmPwd ? 'fa-eye-slash' : 'fa-eye'"></i>
                  </button>
                  <div v-if="fieldErrors.confirmPassword" class="invalid-feedback">
                    {{ fieldErrors.confirmPassword }}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              class="btn btn-library w-100 rounded-pill py-2.5 fw-semibold mt-4"
              :disabled="submitting"
            >
              <span v-if="submitting" class="spinner-border spinner-border-sm me-2"></span>
              <i v-else class="fa-solid fa-user-plus me-2"></i>
              Hoàn tất đăng ký
            </button>

            <div class="text-center mt-4 pt-3 border-top small text-muted">
              Đã có tài khoản độc giả?
              <router-link to="/login" class="text-library fw-semibold ms-1">
                Đăng nhập ngay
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
import { useRouter } from "vue-router";
import authService from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth";
import { extractErrorMessage } from "@/utils/format";
import { useToast } from "@/utils/toast";
import logoImg from "@/assets/logo.png";

const router = useRouter();
const authStore = useAuthStore();
const toast = useToast();

const form = reactive({
  HoLot: "",
  Ten: "",
  DienThoai: "",
  Email: "",
  NgaySinh: "",
  Phai: "Nam",
  DiaChi: "",
  MatKhau: "",
  confirmPassword: "",
});

const fieldErrors = reactive({
  HoLot: "",
  Ten: "",
  DienThoai: "",
  Email: "",
  NgaySinh: "",
  MatKhau: "",
  confirmPassword: "",
});

const showPwd = ref(false);
const showConfirmPwd = ref(false);
const submitting = ref(false);
const errorMsg = ref("");

function validateForm() {
  Object.keys(fieldErrors).forEach((k) => {
    fieldErrors[k] = "";
  });

  let valid = true;

  if (!form.HoLot) {
    fieldErrors.HoLot = "Họ lót không được để trống.";
    valid = false;
  }
  if (!form.Ten) {
    fieldErrors.Ten = "Tên không được để trống.";
    valid = false;
  }

  const phone = form.DienThoai.replace(/\s+/g, "");
  if (!phone) {
    fieldErrors.DienThoai = "Số điện thoại không được để trống.";
    valid = false;
  } else if (!/^\d{9,11}$/.test(phone)) {
    fieldErrors.DienThoai = "Số điện thoại không hợp lệ (cần 9–11 chữ số).";
    valid = false;
  }

  if (form.Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.Email)) {
    fieldErrors.Email = "Định dạng email không hợp lệ.";
    valid = false;
  }

  if (form.NgaySinh) {
    const dob = new Date(form.NgaySinh);
    if (Number.isNaN(dob.getTime()) || dob > new Date()) {
      fieldErrors.NgaySinh = "Ngày sinh không hợp lệ.";
      valid = false;
    }
  }

  if (!form.MatKhau || form.MatKhau.length < 6) {
    fieldErrors.MatKhau = "Mật khẩu phải có ít nhất 6 ký tự.";
    valid = false;
  }

  if (form.confirmPassword !== form.MatKhau) {
    fieldErrors.confirmPassword = "Xác nhận mật khẩu không khớp.";
    valid = false;
  }

  return valid;
}

async function handleSubmit() {
  errorMsg.value = "";
  if (!validateForm()) return;

  submitting.value = true;
  try {
    const payload = {
      HoLot: form.HoLot,
      Ten: form.Ten,
      DienThoai: form.DienThoai.replace(/\s+/g, ""),
      Email: form.Email || "",
      NgaySinh: form.NgaySinh || null,
      Phai: form.Phai,
      DiaChi: form.DiaChi || "",
      MatKhau: form.MatKhau,
    };
    const res = await authService.register(payload);
    authStore.setAuth(res.data);
    toast.success(`Đăng ký thành công! Mã thẻ độc giả của bạn: ${res.data?.user?.MaDocGia}`);
    router.push({ name: "home" });
  } catch (error) {
    errorMsg.value = extractErrorMessage(error, "Không thể đăng ký tài khoản. Vui lòng thử lại.");
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.py-2\.5 {
  padding-top: 0.65rem;
  padding-bottom: 0.65rem;
}

.me-1\.5 {
  margin-right: 0.35rem;
}
</style>
