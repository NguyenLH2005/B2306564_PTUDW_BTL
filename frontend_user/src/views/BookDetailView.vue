<template>
  <div class="container py-4">
    <nav aria-label="breadcrumb" class="mb-3">
      <ol class="breadcrumb small mb-0">
        <li class="breadcrumb-item">
          <router-link to="/" class="text-library fw-medium">Trang chủ</router-link>
        </li>
        <li v-if="book?.TheLoai?.TenTheLoai" class="breadcrumb-item text-muted">
          {{ book.TheLoai.TenTheLoai }}
        </li>
        <li class="breadcrumb-item active text-truncate" style="max-width: 280px" aria-current="page">
          {{ book?.TenSach || "Chi tiết sách" }}
        </li>
      </ol>
    </nav>

    <div v-if="loading" class="lib-card p-5 text-center">
      <div class="spinner-border text-primary mb-2"></div>
      <div class="text-muted small">Đang tải thông tin sách...</div>
    </div>

    <div v-else-if="errorMsg" class="lib-card p-5 text-center">
      <div class="mb-3 d-flex justify-content-center">
        <i class="fa-solid fa-circle-exclamation text-danger fs-1"></i>
      </div>
      <h5 class="fw-bold">{{ errorMsg }}</h5>
      <router-link to="/" class="btn btn-library rounded-pill px-4 mt-2">
        <i class="fa-solid fa-arrow-left me-2"></i>Quay lại kho sách
      </router-link>
    </div>

    <template v-else-if="book">
      <div class="lib-card p-3 p-md-4 p-lg-5 mb-4">
        <div class="row g-4 g-lg-5 align-items-start">
          <!-- Cover Image -->
          <div class="col-12 col-md-5 col-lg-4">
            <div class="detail-cover-box rounded-4 overflow-hidden border shadow-sm position-relative">
              <img
                :src="coverSrc"
                :alt="book.TenSach"
                class="w-100 h-100 object-fit-cover"
                @error="imgFailed = true"
              />
              <div v-if="usingPlaceholder" class="detail-placeholder-caption">
                <span class="badge bg-white bg-opacity-25 mb-1">{{ book.MaSach }}</span>
                <div class="fw-bold">{{ book.TenSach }}</div>
              </div>
            </div>
          </div>

          <!-- Book Info -->
          <div class="col-12 col-md-7 col-lg-8">
            <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span class="badge bg-library-soft text-library px-3 py-2 rounded-pill fw-semibold tabular-nums">
                Mã sách: {{ book.MaSach }}
              </span>
              <span
                v-if="book.TheLoai?.TenTheLoai"
                class="badge bg-primary-subtle text-primary px-3 py-2 rounded-pill fw-semibold"
              >
                {{ book.TheLoai.TenTheLoai }}
              </span>
              <span
                class="badge px-3 py-2 rounded-pill fw-semibold tabular-nums"
                :class="book.SoQuyenConLai > 0 ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                <i
                  class="fa-solid me-1"
                  :class="book.SoQuyenConLai > 0 ? 'fa-circle-check' : 'fa-circle-xmark'"
                ></i>
                {{ book.SoQuyenConLai > 0 ? "Còn sách trong kho" : "Đã hết bản khả dụng" }}
              </span>
            </div>

            <h2 class="fw-bold text-dark mb-2">{{ book.TenSach }}</h2>
            <p class="text-muted mb-4">
              Tác giả / Nguồn gốc:
              <strong class="text-dark">{{ book.NguonGoc || "Đang cập nhật" }}</strong>
            </p>

            <!-- Info Grid -->
            <div class="row g-3 mb-4">
              <div class="col-sm-6">
                <div class="info-tile p-3 rounded-3 border bg-light-subtle h-100">
                  <small class="text-muted d-block mb-1">
                    <i class="fa-regular fa-building me-1.5 text-library"></i>Nhà xuất bản
                  </small>
                  <div class="fw-semibold text-dark">
                    {{ book.NhaXuatBan?.TenNXB || book.MaNXB }}
                  </div>
                  <small v-if="book.NhaXuatBan?.DiaChi" class="text-muted d-block mt-1">
                    {{ book.NhaXuatBan.DiaChi }}
                  </small>
                </div>
              </div>

              <div class="col-sm-6">
                <div class="info-tile p-3 rounded-3 border bg-light-subtle h-100">
                  <small class="text-muted d-block mb-1">
                    <i class="fa-solid fa-layer-group me-1.5 text-library"></i>Vị trí kệ & Ngăn
                  </small>
                  <div class="fw-semibold text-dark">
                    {{ book.KeSach?.TenKe || book.MaKe }} — Ngăn {{ book.ViTriNgan }}
                  </div>
                  <small v-if="book.KeSach?.KhuVuc" class="text-muted d-block mt-1">
                    Khu vực: {{ book.KeSach.KhuVuc }}
                  </small>
                </div>
              </div>

              <div class="col-6 col-sm-4">
                <div class="info-tile p-3 rounded-3 border bg-light-subtle h-100">
                  <small class="text-muted d-block mb-1">
                    <i class="fa-regular fa-calendar me-1.5 text-library"></i>Năm xuất bản
                  </small>
                  <div class="fw-bold text-dark tabular-nums">{{ book.NamXuatBan }}</div>
                </div>
              </div>

              <div class="col-6 col-sm-4">
                <div class="info-tile p-3 rounded-3 border bg-light-subtle h-100">
                  <small class="text-muted d-block mb-1">
                    <i class="fa-solid fa-tag me-1.5 text-library"></i>Đơn giá sách
                  </small>
                  <div class="fw-bold text-library tabular-nums">{{ formatCurrency(book.DonGia) }}</div>
                </div>
              </div>

              <div class="col-12 col-sm-4">
                <div class="info-tile p-3 rounded-3 border bg-light-subtle h-100">
                  <small class="text-muted d-block mb-1">
                    <i class="fa-solid fa-cubes-stacked me-1.5 text-library"></i>Tồn kho khả dụng
                  </small>
                  <div class="fw-bold tabular-nums" :class="book.SoQuyenConLai > 0 ? 'text-success' : 'text-danger'">
                    {{ book.SoQuyenConLai }} / {{ book.SoQuyen }} quyển
                  </div>
                </div>
              </div>
            </div>

            <!-- Description -->
            <div class="mb-4">
              <h6 class="fw-bold text-dark mb-2">
                <i class="fa-solid fa-align-left me-1.5 text-library"></i>Mô tả nội dung
              </h6>
              <p class="text-secondary lh-lg mb-0">
                {{ book.MoTa || "Hiện chưa có mô tả chi tiết cho đầu sách này." }}
              </p>
            </div>

            <!-- Reader Eligibility Notices -->
            <div v-if="isAuthenticated && cardStatus !== 'HoatDong'" class="alert alert-danger small mb-3">
              <i class="fa-solid fa-triangle-exclamation me-2"></i>
              <strong>Thẻ độc giả không thể mượn sách:</strong>
              <span v-if="cardStatus === 'DanhSachDen'">
                Tài khoản đang thuộc danh sách đen do vi phạm từ 3 lần trở lên. Vui lòng liên hệ quản trị viên để được hỗ trợ.
              </span>
              <span v-else>
                Thẻ độc giả hiện đang bị khóa. Vui lòng liên hệ thủ thư.
              </span>
            </div>

            <div v-else-if="existingActiveBorrow" class="alert alert-info small mb-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div>
                <i class="fa-solid fa-circle-info me-2"></i>
                Bạn đang có một phiếu ở trạng thái
                <strong>{{ statusLabel(existingActiveBorrow.TrangThai) }}</strong> cho cuốn sách này.
              </div>
              <router-link to="/history" class="btn btn-sm btn-outline-primary rounded-pill">
                Xem phiếu mượn
              </router-link>
            </div>

            <!-- Action Buttons -->
            <div class="d-flex flex-wrap align-items-center gap-3 pt-2 border-top">
              <button
                v-if="!isAuthenticated"
                type="button"
                class="btn btn-library btn-lg rounded-pill px-4"
                @click="redirectToLogin"
              >
                <i class="fa-solid fa-right-to-bracket me-2"></i>Đăng nhập để đăng ký mượn
              </button>

              <button
                v-else
                type="button"
                class="btn btn-library btn-lg rounded-pill px-4"
                :disabled="!canOpenBorrowModal"
                @click="showBorrowModal = true"
              >
                <i class="fa-solid fa-book-bookmark me-2"></i>
                {{
                  book.SoQuyenConLai <= 0
                    ? "Hết sách trong kho"
                    : existingActiveBorrow
                    ? "Đã có phiếu giữ chỗ"
                    : "Đăng ký mượn sách"
                }}
              </button>

              <router-link to="/rules" class="btn btn-outline-library rounded-pill px-4">
                <i class="fa-solid fa-circle-question me-1.5"></i>Xem quy định mượn
              </router-link>
            </div>
          </div>
        </div>
      </div>

      <!-- Related Books -->
      <section v-if="relatedBooks.length > 0" class="mt-4">
        <h5 class="fw-bold text-dark mb-3">
          <i class="fa-solid fa-layer-group text-library me-2"></i>Sách cùng thể loại
        </h5>
        <div class="row row-cols-2 row-cols-sm-3 row-cols-md-4 row-cols-lg-5 g-2 g-md-3">
          <div v-for="item in relatedBooks" :key="item._id" class="col">
            <BookCard :book="item" />
          </div>
        </div>
      </section>

      <BorrowModal
        :visible="showBorrowModal"
        :book="book"
        @close="showBorrowModal = false"
        @success="handleBorrowSuccess"
      />
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import BookCard from "@/components/BookCard.vue";
import BorrowModal from "@/components/BorrowModal.vue";
import bookService from "@/services/book.service";
import borrowService from "@/services/borrow.service";
import { useAuthStore } from "@/stores/auth";
import {
  BORROW_STATUS_META,
  DEFAULT_BOOK_COVER,
  extractErrorMessage,
  formatCurrency,
  resolveAssetUrl,
} from "@/utils/format";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const book = ref(null);
const relatedBooks = ref([]);
const myActiveBorrows = ref([]);
const loading = ref(true);
const errorMsg = ref("");
const imgFailed = ref(false);
const showBorrowModal = ref(false);

const isAuthenticated = computed(() => authStore.isAuthenticated.value);
const cardStatus = computed(() => authStore.cardStatus.value);

const resolvedCover = computed(() => resolveAssetUrl(book.value?.HinhAnh));
const usingPlaceholder = computed(() => imgFailed.value || !resolvedCover.value);
const coverSrc = computed(() =>
  usingPlaceholder.value ? DEFAULT_BOOK_COVER : resolvedCover.value
);

const existingActiveBorrow = computed(() => {
  if (!book.value) return null;
  return (
    myActiveBorrows.value.find(
      (b) =>
        b.MaSach === book.value.MaSach &&
        ["ChoDuyet", "DaDuyet", "DangMuon"].includes(b.TrangThai)
    ) || null
  );
});

const canOpenBorrowModal = computed(
  () =>
    Boolean(book.value) &&
    book.value.SoQuyenConLai > 0 &&
    cardStatus.value === "HoatDong" &&
    !existingActiveBorrow.value
);

function statusLabel(status) {
  return BORROW_STATUS_META[status]?.label || status;
}

function redirectToLogin() {
  router.push({
    name: "login",
    query: { redirect: route.fullPath },
  });
}

async function fetchMyActiveBorrows() {
  if (!isAuthenticated.value) {
    myActiveBorrows.value = [];
    return;
  }
  try {
    const res = await borrowService.getMyBorrows({
      TrangThai: "ChoDuyet,DaDuyet,DangMuon",
      all: true,
    });
    myActiveBorrows.value = res?.data || [];
  } catch {
    myActiveBorrows.value = [];
  }
}

async function loadBookDetail(idOrCode) {
  loading.value = true;
  errorMsg.value = "";
  imgFailed.value = false;
  try {
    const res = await bookService.getBookById(idOrCode);
    book.value = res?.data || null;

    if (book.value?.MaTheLoai) {
      const relRes = await bookService.getBooks({
        MaTheLoai: book.value.MaTheLoai,
        limit: 6,
      });
      relatedBooks.value = (relRes?.data || [])
        .filter((item) => item.MaSach !== book.value.MaSach)
        .slice(0, 5);
    } else {
      relatedBooks.value = [];
    }

    await fetchMyActiveBorrows();
  } catch (error) {
    book.value = null;
    errorMsg.value = extractErrorMessage(error, "Không tìm thấy thông tin sách.");
  } finally {
    loading.value = false;
  }
}

async function handleBorrowSuccess() {
  showBorrowModal.value = false;
  await loadBookDetail(route.params.id);
}

watch(
  () => route.params.id,
  (newId) => {
    if (newId) loadBookDetail(newId);
  },
  { immediate: true }
);
</script>

<style scoped>
.detail-cover-box {
  aspect-ratio: 3 / 4;
  background-color: #eef4fa;
  max-height: 460px;
}

.detail-placeholder-caption {
  position: absolute;
  inset: auto 0 0 0;
  padding: 2.5rem 1.25rem 1.25rem;
  background: linear-gradient(180deg, rgba(10, 53, 92, 0) 0%, rgba(10, 53, 92, 0.9) 65%);
  color: #ffffff;
}

.me-1\.5 {
  margin-right: 0.35rem;
}
</style>
