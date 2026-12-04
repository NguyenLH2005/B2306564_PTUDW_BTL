<template>
  <div class="container py-4">
    <div class="row g-4">
      <!-- Left Summary Card -->
      <div class="col-lg-4">
        <div class="lib-card p-4 text-center">
          <div class="position-relative d-inline-block mb-3">
            <img
              :src="previewAvatar"
              alt="Ảnh đại diện độc giả"
              class="rounded-circle object-fit-cover border border-3 border-white shadow"
              width="124"
              height="124"
              @error="avatarFailed = true"
            />
            <label
              for="avatarFileInput"
              class="avatar-upload-btn shadow-sm"
              title="Chọn ảnh đại diện mới"
            >
              <i class="fa-solid fa-camera"></i>
            </label>
          </div>

          <h5 class="fw-bold text-dark mb-1">{{ authStore.fullName.value }}</h5>
          <div class="text-muted small mb-2 tabular-nums">
            Mã độc giả: <strong class="text-library">{{ user?.MaDocGia }}</strong>
          </div>

          <span v-if="cardMeta" class="badge rounded-pill px-3 py-2 mb-3" :class="cardMeta.badgeClass">
            <i :class="cardMeta.icon" class="me-1"></i>{{ cardMeta.label }}
          </span>

          <div class="border-top pt-3 text-start small d-flex flex-column gap-2">
            <div class="d-flex justify-content-between">
              <span class="text-muted">Số điện thoại:</span>
              <strong class="text-dark tabular-nums">{{ user?.DienThoai }}</strong>
            </div>
            <div class="d-flex justify-content-between">
              <span class="text-muted">Email:</span>
              <strong class="text-dark">{{ user?.Email || "Chưa cập nhật" }}</strong>
            </div>
            <div class="d-flex justify-content-between">
              <span class="text-muted">Số lần vi phạm:</span>
              <strong
                class="tabular-nums"
                :class="(user?.SoLanViPham || 0) > 0 ? 'text-danger' : 'text-success'"
              >
                {{ user?.SoLanViPham || 0 }} / 3
              </strong>
            </div>
            <div class="d-flex justify-content-between">
              <span class="text-muted">Ngày tham gia:</span>
              <strong class="text-dark tabular-nums">{{ formatDate(user?.CreatedAt) }}</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Tabs Card -->
      <div class="col-lg-8">
        <div class="lib-card overflow-hidden">
          <div class="px-4 pt-3 border-bottom bg-light d-flex gap-2">
            <button
              type="button"
              class="btn btn-sm rounded-top-3 px-3 py-2.5 fw-semibold border-0"
              :class="activeTab === 'info' ? 'bg-white text-library shadow-sm' : 'text-secondary'"
              @click="activeTab = 'info'"
            >
              <i class="fa-regular fa-id-card me-1.5"></i>Thông tin cá nhân
            </button>
            <button
              type="button"
              class="btn btn-sm rounded-top-3 px-3 py-2.5 fw-semibold border-0"
              :class="activeTab === 'password' ? 'bg-white text-library shadow-sm' : 'text-secondary'"
              @click="activeTab = 'password'"
            >
              <i class="fa-solid fa-key me-1.5"></i>Đổi mật khẩu
            </button>
          </div>

          <!-- Tab 1: Personal Info & Avatar -->
          <form v-if="activeTab === 'info'" class="p-4" @submit.prevent="submitProfile">
            <input
              id="avatarFileInput"
              ref="fileInputRef"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.gif"
              class="d-none"
              @change="handleAvatarChange"
            />

            <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 p-3 rounded-3 bg-light border mb-4">
              <div class="small">
                <div class="fw-semibold text-dark">Ảnh đại diện</div>
                <div class="text-muted">
                  Hỗ trợ JPG, JPEG, PNG, WEBP, GIF (tối đa 5MB).
                  <span v-if="selectedFile" class="text-library fw-semibold d-block mt-1">
                    Đã chọn: {{ selectedFile.name }}
                  </span>
                </div>
              </div>
              <div class="d-flex gap-2">
                <label for="avatarFileInput" class="btn btn-sm btn-outline-library rounded-pill px-3 mb-0">
                  <i class="fa-solid fa-upload me-1"></i>Chọn ảnh
                </label>
                <button
                  v-if="selectedFile"
                  type="button"
                  class="btn btn-sm btn-outline-secondary rounded-pill"
                  @click="clearSelectedFile"
                >
                  Hủy chọn
                </button>
              </div>
            </div>

            <div v-if="profileError" class="alert alert-danger small mb-3">
              <i class="fa-solid fa-circle-exclamation me-2"></i>{{ profileError }}
            </div>

            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label fw-semibold small">
                  Họ lót <span class="text-danger">*</span>
                </label>
                <input
                  v-model.trim="profileForm.HoLot"
                  type="text"
                  class="form-control"
                  required
                />
              </div>

              <div class="col-md-6">
                <label class="form-label fw-semibold small">
                  Tên <span class="text-danger">*</span>
                </label>
                <input
                  v-model.trim="profileForm.Ten"
                  type="text"
                  class="form-control"
                  required
                />
              </div>

              <div class="col-md-6">
                <label class="form-label fw-semibold small">
                  Số điện thoại <span class="text-danger">*</span>
                </label>
                <input
                  v-model.trim="profileForm.DienThoai"
                  type="tel"
                  class="form-control tabular-nums"
                  required
                />
              </div>

              <div class="col-md-6">
                <label class="form-label fw-semibold small">Email</label>
                <input
                  v-model.trim="profileForm.Email"
                  type="email"
                  class="form-control"
                  placeholder="example@email.com"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label fw-semibold small">Ngày sinh</label>
                <input
                  v-model="profileForm.NgaySinh"
                  type="date"
                  class="form-control"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label fw-semibold small">Giới tính</label>
                <select v-model="profileForm.Phai" class="form-select">
                  <option value="Nam">Nam</option>
                  <option value="Nu">Nữ</option>
                  <option value="Khac">Khác</option>
                </select>
              </div>

              <div class="col-12">
                <label class="form-label fw-semibold small">Địa chỉ</label>
                <textarea
                  v-model.trim="profileForm.DiaChi"
                  rows="2"
                  class="form-control"
                  placeholder="Nhập địa chỉ liên hệ..."
                ></textarea>
              </div>
            </div>

            <div class="mt-4 d-flex justify-content-end">
              <button
                type="submit"
                class="btn btn-library rounded-pill px-4"
                :disabled="savingProfile"
              >
                <span v-if="savingProfile" class="spinner-border spinner-border-sm me-2"></span>
                <i v-else class="fa-solid fa-floppy-disk me-2"></i>
                Lưu thay đổi
              </button>
            </div>
          </form>

          <!-- Tab 2: Change Password -->
          <form v-else class="p-4" @submit.prevent="submitPassword">
            <div v-if="passwordError" class="alert alert-danger small mb-3">
              <i class="fa-solid fa-circle-exclamation me-2"></i>{{ passwordError }}
            </div>

            <div class="row g-3" style="max-width: 480px">
              <div class="col-12">
                <label class="form-label fw-semibold small">
                  Mật khẩu hiện tại <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <input
                    v-model="passwordForm.currentPassword"
                    :type="showCurrentPwd ? 'text' : 'password'"
                    class="form-control"
                    required
                  />
                  <button
                    type="button"
                    class="btn btn-outline-secondary"
                    @click="showCurrentPwd = !showCurrentPwd"
                  >
                    <i class="fa-regular" :class="showCurrentPwd ? 'fa-eye-slash' : 'fa-eye'"></i>
                  </button>
                </div>
              </div>

              <div class="col-12">
                <label class="form-label fw-semibold small">
                  Mật khẩu mới <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <input
                    v-model="passwordForm.newPassword"
                    :type="showNewPwd ? 'text' : 'password'"
                    class="form-control"
                    minlength="6"
                    placeholder="Ít nhất 6 ký tự"
                    required
                  />
                  <button
                    type="button"
                    class="btn btn-outline-secondary"
                    @click="showNewPwd = !showNewPwd"
                  >
                    <i class="fa-regular" :class="showNewPwd ? 'fa-eye-slash' : 'fa-eye'"></i>
                  </button>
                </div>
              </div>

              <div class="col-12">
                <label class="form-label fw-semibold small">
                  Xác nhận mật khẩu mới <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <input
                    v-model="passwordForm.confirmPassword"
                    :type="showConfirmPwd ? 'text' : 'password'"
                    class="form-control"
                    required
                  />
                  <button
                    type="button"
                    class="btn btn-outline-secondary"
                    @click="showConfirmPwd = !showConfirmPwd"
                  >
                    <i class="fa-regular" :class="showConfirmPwd ? 'fa-eye-slash' : 'fa-eye'"></i>
                  </button>
                </div>
              </div>
            </div>

            <div class="mt-4">
              <button
                type="submit"
                class="btn btn-library rounded-pill px-4"
                :disabled="savingPassword"
              >
                <span v-if="savingPassword" class="spinner-border spinner-border-sm me-2"></span>
                <i v-else class="fa-solid fa-shield-halved me-2"></i>
                Cập nhật mật khẩu
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import authService from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth";
import {
  CARD_STATUS_META,
  DEFAULT_AVATAR,
  extractErrorMessage,
  formatDate,
  formatDateInput,
} from "@/utils/format";
import { useToast } from "@/utils/toast";

const authStore = useAuthStore();
const toast = useToast();

const activeTab = ref("info");
const fileInputRef = ref(null);
const selectedFile = ref(null);
const objectPreviewUrl = ref("");
const avatarFailed = ref(false);

const savingProfile = ref(false);
const profileError = ref("");

const savingPassword = ref(false);
const passwordError = ref("");
const showCurrentPwd = ref(false);
const showNewPwd = ref(false);
const showConfirmPwd = ref(false);

const user = computed(() => authStore.state.user);
const cardMeta = computed(() => CARD_STATUS_META[authStore.cardStatus.value] || null);

const profileForm = reactive({
  HoLot: "",
  Ten: "",
  DienThoai: "",
  Email: "",
  NgaySinh: "",
  Phai: "Khac",
  DiaChi: "",
});

const passwordForm = reactive({
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
});

const previewAvatar = computed(() => {
  if (objectPreviewUrl.value) return objectPreviewUrl.value;
  if (avatarFailed.value || !authStore.avatarUrl.value) return DEFAULT_AVATAR;
  return authStore.avatarUrl.value;
});

function syncFormFromUser(u) {
  if (!u) return;
  profileForm.HoLot = u.HoLot || "";
  profileForm.Ten = u.Ten || "";
  profileForm.DienThoai = u.DienThoai || "";
  profileForm.Email = u.Email || "";
  profileForm.NgaySinh = formatDateInput(u.NgaySinh);
  profileForm.Phai = u.Phai || "Khac";
  profileForm.DiaChi = u.DiaChi || "";
}

watch(
  user,
  (val) => {
    syncFormFromUser(val);
    avatarFailed.value = false;
  },
  { immediate: true }
);

function handleAvatarChange(event) {
  const file = event.target.files?.[0];
  profileError.value = "";
  if (!file) return;

  const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
  if (!validTypes.includes(file.type)) {
    profileError.value = "Chỉ chấp nhận tệp ảnh JPG, JPEG, PNG, WEBP hoặc GIF.";
    clearSelectedFile();
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    profileError.value = "Kích thước ảnh đại diện tối đa là 5MB.";
    clearSelectedFile();
    return;
  }

  if (objectPreviewUrl.value) {
    URL.revokeObjectURL(objectPreviewUrl.value);
  }
  selectedFile.value = file;
  objectPreviewUrl.value = URL.createObjectURL(file);
}

function clearSelectedFile() {
  selectedFile.value = null;
  if (objectPreviewUrl.value) {
    URL.revokeObjectURL(objectPreviewUrl.value);
    objectPreviewUrl.value = "";
  }
  if (fileInputRef.value) {
    fileInputRef.value.value = "";
  }
}

async function submitProfile() {
  profileError.value = "";
  if (!profileForm.HoLot || !profileForm.Ten) {
    profileError.value = "Họ lót và tên không được để trống.";
    return;
  }
  const normalizedPhone = profileForm.DienThoai.replace(/\s+/g, "");
  if (!/^\d{9,11}$/.test(normalizedPhone)) {
    profileError.value = "Số điện thoại phải gồm 9–11 chữ số.";
    return;
  }
  if (profileForm.Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.Email)) {
    profileError.value = "Định dạng email không hợp lệ.";
    return;
  }

  savingProfile.value = true;
  try {
    const formData = new FormData();
    formData.append("HoLot", profileForm.HoLot);
    formData.append("Ten", profileForm.Ten);
    formData.append("DienThoai", normalizedPhone);
    formData.append("Email", profileForm.Email || "");
    formData.append("NgaySinh", profileForm.NgaySinh || "");
    formData.append("Phai", profileForm.Phai);
    formData.append("DiaChi", profileForm.DiaChi || "");
    if (selectedFile.value) {
      formData.append("AnhDaiDien", selectedFile.value);
    }

    const res = await authService.updateProfile(formData);
    if (res?.data) {
      authStore.setUser({
        ...res.data,
        unreadNotifications: authStore.state.unreadNotifications,
      });
    }
    clearSelectedFile();
    toast.success(res?.message || "Cập nhật thông tin cá nhân thành công.");
  } catch (error) {
    profileError.value = extractErrorMessage(error, "Không thể cập nhật hồ sơ.");
  } finally {
    savingProfile.value = false;
  }
}

async function submitPassword() {
  passwordError.value = "";
  if (!passwordForm.currentPassword || !passwordForm.newPassword) {
    passwordError.value = "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.";
    return;
  }
  if (passwordForm.newPassword.length < 6) {
    passwordError.value = "Mật khẩu mới phải có ít nhất 6 ký tự.";
    return;
  }
  if (passwordForm.newPassword === passwordForm.currentPassword) {
    passwordError.value = "Mật khẩu mới phải khác mật khẩu hiện tại.";
    return;
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    passwordError.value = "Xác nhận mật khẩu mới không khớp.";
    return;
  }

  savingPassword.value = true;
  try {
    const res = await authService.changePassword({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });
    passwordForm.currentPassword = "";
    passwordForm.newPassword = "";
    passwordForm.confirmPassword = "";
    toast.success(res?.message || "Đổi mật khẩu thành công.");
  } catch (error) {
    passwordError.value = extractErrorMessage(error, "Không thể đổi mật khẩu.");
  } finally {
    savingPassword.value = false;
  }
}

onMounted(async () => {
  try {
    await authStore.fetchMe();
  } catch {
    // Handled by interceptor
  }
});

onBeforeUnmount(() => {
  if (objectPreviewUrl.value) {
    URL.revokeObjectURL(objectPreviewUrl.value);
  }
});
</script>

<style scoped>
.avatar-upload-btn {
  position: absolute;
  bottom: 4px;
  right: 4px;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #0f4c81;
  color: #ffffff;
  border: 2px solid #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.15s ease;
}

.avatar-upload-btn:hover {
  transform: scale(1.06);
  background: #0a355c;
}

.py-2\.5 {
  padding-top: 0.65rem;
  padding-bottom: 0.65rem;
}

.me-1\.5 {
  margin-right: 0.35rem;
}
</style>
