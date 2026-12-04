<template>
  <div class="d-flex flex-column gap-3">
    <div class="d-flex align-items-center justify-content-between">
      <router-link to="/books" class="btn btn-sm btn-light border">
        <i class="fa-solid fa-arrow-left me-1"></i>Quay lại danh sách sách
      </router-link>
      <span v-if="isEdit && existingBook?.MaSach" class="badge bg-library-soft text-library px-3 py-2">
        Mã sách: {{ existingBook.MaSach }}
      </span>
    </div>

    <div v-if="loadingData" class="admin-card p-5 text-center">
      <div class="spinner-border text-library"></div>
      <div class="small text-muted mt-2">Đang tải dữ liệu sách và danh mục...</div>
    </div>

    <form v-else class="admin-card p-4" @submit.prevent="handleSubmit">
      <div v-if="formError" class="alert alert-danger py-2 small mb-4">
        <i class="fa-solid fa-circle-exclamation me-1"></i>{{ formError }}
      </div>

      <div class="row g-4">
        <!-- Left: Cover Image Upload -->
        <div class="col-lg-4">
          <div class="p-3 rounded-3 border bg-light text-center">
            <div class="fw-bold small text-library mb-2">Ảnh bìa sách</div>
            <div
              class="mx-auto mb-3 rounded-3 overflow-hidden border bg-white shadow-sm"
              style="width: 190px; aspect-ratio: 3 / 4"
            >
              <img
                :src="previewUrl || DEFAULT_BOOK_COVER"
                alt="Xem trước bìa sách"
                class="w-100 h-100 object-fit-cover"
                @error="onBookImgError"
              />
            </div>

            <input
              ref="fileInputRef"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              class="d-none"
              @change="onFileSelected"
            />

            <div class="d-flex flex-wrap justify-content-center gap-2">
              <button
                type="button"
                class="btn btn-sm btn-outline-library"
                @click="fileInputRef?.click()"
              >
                <i class="fa-solid fa-upload me-1"></i>Chọn ảnh bìa
              </button>

              <button
                v-if="selectedFile || (isEdit && existingBook?.HinhAnh && !removeImage)"
                type="button"
                class="btn btn-sm btn-outline-danger"
                @click="clearCoverImage"
              >
                <i class="fa-solid fa-xmark me-1"></i>Xóa ảnh
              </button>
            </div>

            <div class="small text-muted mt-2">
              Định dạng JPG, PNG, WEBP, GIF (tối đa 5MB).
            </div>
          </div>
        </div>

        <!-- Right: Book Fields -->
        <div class="col-lg-8">
          <div class="row g-3">
            <div class="col-12">
              <label class="form-label fw-semibold small">
                Tên sách <span class="text-danger">*</span>
              </label>
              <input
                v-model.trim="form.TenSach"
                type="text"
                class="form-control"
                required
                placeholder="Nhập tên đầu sách"
              />
            </div>

            <div class="col-md-6">
              <label class="form-label fw-semibold small">Tác giả / Nguồn gốc</label>
              <input
                v-model.trim="form.NguonGoc"
                type="text"
                class="form-control"
                placeholder="Tên tác giả hoặc nguồn xuất xứ"
              />
            </div>

            <div class="col-md-6">
              <label class="form-label fw-semibold small">
                Năm xuất bản <span class="text-danger">*</span>
              </label>
              <input
                v-model.number="form.NamXuatBan"
                type="number"
                class="form-control"
                min="1800"
                :max="maxYear"
                required
              />
            </div>

            <div class="col-md-4">
              <label class="form-label fw-semibold small">
                Đơn giá (VNĐ) <span class="text-danger">*</span>
              </label>
              <input
                v-model.number="form.DonGia"
                type="number"
                class="form-control"
                min="0"
                step="500"
                required
              />
            </div>

            <div class="col-md-4">
              <label class="form-label fw-semibold small">
                Tổng số quyển <span class="text-danger">*</span>
              </label>
              <input
                v-model.number="form.SoQuyen"
                type="number"
                class="form-control"
                min="0"
                required
              />
            </div>

            <div class="col-md-4">
              <label class="form-label fw-semibold small">
                Số quyển còn lại
                <span v-if="!isEdit" class="text-muted fw-normal">(mặc định bằng tổng)</span>
              </label>
              <input
                v-model.number="form.SoQuyenConLai"
                type="number"
                class="form-control"
                min="0"
                :max="form.SoQuyen"
              />
            </div>

            <div class="col-md-6">
              <label class="form-label fw-semibold small">
                Nhà xuất bản <span class="text-danger">*</span>
              </label>
              <select v-model="form.MaNXB" class="form-select" required>
                <option value="" disabled>-- Chọn nhà xuất bản --</option>
                <option v-for="pub in publishers" :key="pub.MaNXB" :value="pub.MaNXB">
                  {{ pub.TenNXB }} ({{ pub.MaNXB }})
                </option>
              </select>
            </div>

            <div class="col-md-6">
              <label class="form-label fw-semibold small">
                Thể loại <span class="text-danger">*</span>
              </label>
              <select v-model="form.MaTheLoai" class="form-select" required>
                <option value="" disabled>-- Chọn thể loại --</option>
                <option v-for="cat in categories" :key="cat.MaTheLoai" :value="cat.MaTheLoai">
                  {{ cat.TenTheLoai }} ({{ cat.MaTheLoai }})
                </option>
              </select>
            </div>

            <div class="col-md-7">
              <label class="form-label fw-semibold small">
                Kệ sách <span class="text-danger">*</span>
              </label>
              <select v-model="form.MaKe" class="form-select" required @change="onShelfChange">
                <option value="" disabled>-- Chọn kệ sách --</option>
                <option v-for="sh in shelves" :key="sh.MaKe" :value="sh.MaKe">
                  {{ sh.TenKe }} — {{ sh.KhuVuc }} ({{ sh.SoNgan }} ngăn)
                </option>
              </select>
            </div>

            <div class="col-md-5">
              <label class="form-label fw-semibold small">
                Vị trí ngăn <span class="text-danger">*</span>
              </label>
              <select v-model.number="form.ViTriNgan" class="form-select" required :disabled="!selectedShelf">
                <option v-for="slot in shelfSlots" :key="slot" :value="slot">
                  Ngăn {{ slot }} / {{ selectedShelf?.SoNgan }}
                </option>
              </select>
            </div>

            <div class="col-12">
              <label class="form-label fw-semibold small">Mô tả nội dung</label>
              <textarea
                v-model.trim="form.MoTa"
                class="form-control"
                rows="4"
                placeholder="Giới thiệu tóm tắt nội dung sách..."
              ></textarea>
            </div>
          </div>

          <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
            <router-link to="/books" class="btn btn-light border">Hủy bỏ</router-link>
            <button type="submit" class="btn btn-library px-4" :disabled="submitting">
              <span v-if="submitting" class="spinner-border spinner-border-sm me-2"></span>
              <i v-else class="fa-solid fa-floppy-disk me-2"></i>
              {{ isEdit ? "Lưu thay đổi" : "Thêm đầu sách" }}
            </button>
          </div>
        </div>
      </div>
    </form>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import bookService from "@/services/book.service";
import publisherService from "@/services/publisher.service";
import categoryService from "@/services/category.service";
import shelfService from "@/services/shelf.service";
import {
  DEFAULT_BOOK_COVER,
  extractErrorMessage,
  onBookImgError,
  resolveAssetUrl,
} from "@/utils/format";
import { useToast } from "@/utils/toast";

const route = useRoute();
const router = useRouter();
const toast = useToast();

const isEdit = computed(() => Boolean(route.params.id));
const maxYear = new Date().getFullYear() + 1;

const loadingData = ref(true);
const submitting = ref(false);
const formError = ref("");

const publishers = ref([]);
const categories = ref([]);
const shelves = ref([]);
const existingBook = ref(null);

const fileInputRef = ref(null);
const selectedFile = ref(null);
const objectPreviewUrl = ref("");
const removeImage = ref(false);

const form = reactive({
  TenSach: "",
  NguonGoc: "",
  NamXuatBan: new Date().getFullYear(),
  DonGia: 50000,
  SoQuyen: 5,
  SoQuyenConLai: 5,
  MaNXB: "",
  MaTheLoai: "",
  MaKe: "",
  ViTriNgan: 1,
  MoTa: "",
});

const selectedShelf = computed(() => shelves.value.find((s) => s.MaKe === form.MaKe) || null);
const shelfSlots = computed(() => {
  const count = selectedShelf.value?.SoNgan || 1;
  return Array.from({ length: count }, (_, idx) => idx + 1);
});

const previewUrl = computed(() => {
  if (objectPreviewUrl.value) return objectPreviewUrl.value;
  if (removeImage.value) return "";
  return resolveAssetUrl(existingBook.value?.HinhAnh);
});

function onShelfChange() {
  const maxSlot = selectedShelf.value?.SoNgan || 1;
  if (!form.ViTriNgan || form.ViTriNgan > maxSlot) {
    form.ViTriNgan = 1;
  }
}

function onFileSelected(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  if (objectPreviewUrl.value) {
    URL.revokeObjectURL(objectPreviewUrl.value);
  }
  selectedFile.value = file;
  objectPreviewUrl.value = URL.createObjectURL(file);
  removeImage.value = false;
}

function clearCoverImage() {
  if (objectPreviewUrl.value) {
    URL.revokeObjectURL(objectPreviewUrl.value);
    objectPreviewUrl.value = "";
  }
  selectedFile.value = null;
  if (fileInputRef.value) {
    fileInputRef.value.value = "";
  }
  if (isEdit.value && existingBook.value?.HinhAnh) {
    removeImage.value = true;
  }
}

async function init() {
  loadingData.value = true;
  try {
    const [pubRes, catRes, shRes] = await Promise.all([
      publisherService.list({ all: true }),
      categoryService.list({ all: true }),
      shelfService.list({ all: true }),
    ]);

    publishers.value = pubRes?.data || [];
    categories.value = catRes?.data || [];
    shelves.value = shRes?.data || [];

    if (isEdit.value) {
      const bookRes = await bookService.getById(route.params.id);
      const book = bookRes?.data;
      if (!book) {
        toast.error("Không tìm thấy thông tin sách.");
        router.replace("/books");
        return;
      }
      existingBook.value = book;
      form.TenSach = book.TenSach || "";
      form.NguonGoc = book.NguonGoc || "";
      form.NamXuatBan = book.NamXuatBan || new Date().getFullYear();
      form.DonGia = book.DonGia ?? 0;
      form.SoQuyen = book.SoQuyen ?? 0;
      form.SoQuyenConLai = book.SoQuyenConLai ?? 0;
      form.MaNXB = book.MaNXB || "";
      form.MaTheLoai = book.MaTheLoai || "";
      form.MaKe = book.MaKe || "";
      form.ViTriNgan = book.ViTriNgan || 1;
      form.MoTa = book.MoTa || "";
    } else {
      if (publishers.value[0]) form.MaNXB = publishers.value[0].MaNXB;
      if (categories.value[0]) form.MaTheLoai = categories.value[0].MaTheLoai;
      if (shelves.value[0]) form.MaKe = shelves.value[0].MaKe;
      form.ViTriNgan = 1;
    }
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể tải dữ liệu biểu mẫu sách."));
  } finally {
    loadingData.value = false;
  }
}

async function handleSubmit() {
  formError.value = "";
  if (Number(form.SoQuyenConLai) > Number(form.SoQuyen)) {
    formError.value = "Số quyển còn lại không được lớn hơn tổng số quyển.";
    return;
  }

  const fd = new FormData();
  fd.append("TenSach", form.TenSach);
  fd.append("NguonGoc", form.NguonGoc || "");
  fd.append("NamXuatBan", String(form.NamXuatBan));
  fd.append("DonGia", String(form.DonGia));
  fd.append("SoQuyen", String(form.SoQuyen));
  if (form.SoQuyenConLai !== "" && form.SoQuyenConLai !== null && form.SoQuyenConLai !== undefined) {
    fd.append("SoQuyenConLai", String(form.SoQuyenConLai));
  }
  fd.append("MaNXB", form.MaNXB);
  fd.append("MaTheLoai", form.MaTheLoai);
  fd.append("MaKe", form.MaKe);
  fd.append("ViTriNgan", String(form.ViTriNgan));
  fd.append("MoTa", form.MoTa || "");

  if (selectedFile.value) {
    fd.append("HinhAnh", selectedFile.value);
  } else if (isEdit.value && removeImage.value) {
    fd.append("removeImage", "true");
  }

  submitting.value = true;
  try {
    if (isEdit.value) {
      await bookService.update(route.params.id, fd);
      toast.success("Cập nhật thông tin sách thành công.");
    } else {
      await bookService.create(fd);
      toast.success("Thêm đầu sách mới thành công.");
    }
    router.push("/books");
  } catch (error) {
    formError.value = extractErrorMessage(error, "Không thể lưu thông tin sách.");
  } finally {
    submitting.value = false;
  }
}

onMounted(init);
</script>
