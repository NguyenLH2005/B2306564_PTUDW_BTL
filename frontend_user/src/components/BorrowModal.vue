<template>
  <div v-if="visible" class="lib-modal-backdrop" @click.self="handleClose">
    <div class="lib-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="borrowModalTitle">
      <div class="d-flex align-items-center justify-content-between px-4 py-3 border-bottom bg-light">
        <div class="d-flex align-items-center gap-2">
          <span class="badge bg-library-soft text-library p-2 rounded-3">
            <i class="fa-solid fa-book-medical"></i>
          </span>
          <h5 id="borrowModalTitle" class="mb-0 fw-bold text-library">Xác nhận đăng ký mượn sách</h5>
        </div>
        <button
          type="button"
          class="btn-close"
          aria-label="Đóng"
          :disabled="submitting"
          @click="handleClose"
        ></button>
      </div>

      <div class="p-4">
        <div class="d-flex gap-3 p-3 rounded-4 border bg-light-subtle mb-3">
          <img
            :src="coverSrc"
            :alt="book.TenSach"
            class="rounded-3 border object-fit-cover flex-shrink-0"
            width="68"
            height="92"
            @error="imgFailed = true"
          />
          <div class="min-w-0 flex-grow-1">
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-library-soft text-library">{{ book.MaSach }}</span>
              <span class="badge bg-success-subtle text-success tabular-nums">
                Còn {{ book.SoQuyenConLai }}/{{ book.SoQuyen }} quyển
              </span>
            </div>
            <h6 class="fw-bold text-dark mb-1">{{ book.TenSach }}</h6>
            <div class="small text-muted">
              Tác giả: <span class="text-dark fw-medium">{{ book.NguonGoc || "Đang cập nhật" }}</span>
            </div>
            <div class="small text-muted">
              Vị trí:
              <span class="text-dark fw-medium">
                {{ book.KeSach?.TenKe || book.MaKe }}
                <template v-if="book.ViTriNgan"> — Ngăn {{ book.ViTriNgan }}</template>
              </span>
            </div>
          </div>
        </div>

        <div class="rounded-4 border border-primary-subtle bg-library-soft p-3 mb-3">
          <div class="fw-bold text-library small mb-2">
            <i class="fa-solid fa-circle-info me-1.5"></i>Tóm tắt quy định mượn sách
          </div>
          <ul class="small text-dark mb-0 ps-3 d-flex flex-column gap-1">
            <li>Mỗi độc giả được giữ tối đa <strong>5 phiếu</strong> (Chờ duyệt, Đã duyệt, Đang mượn) cùng lúc.</li>
            <li>Sau khi thủ thư duyệt, vui lòng đến quầy nhận sách trong vòng <strong>2 ngày</strong>.</li>
            <li>Thời hạn mượn tiêu chuẩn là <strong>14 ngày</strong>; được gia hạn tối đa <strong>1 lần (+7 ngày)</strong> trước khi quá hạn.</li>
            <li>Phí phạt trễ hạn <strong>2.000 đ/ngày</strong>; rách <strong>25%–50%</strong> đơn giá; mất sách phạt <strong>100% đơn giá + 20.000 đ</strong>.</li>
          </ul>
        </div>

        <div v-if="errorMessage" class="alert alert-danger d-flex align-items-start gap-2 small mb-0">
          <i class="fa-solid fa-circle-exclamation mt-0.5"></i>
          <span>{{ errorMessage }}</span>
        </div>
      </div>

      <div class="px-4 py-3 border-top bg-light d-flex justify-content-end gap-2">
        <button
          type="button"
          class="btn btn-outline-secondary rounded-pill px-4"
          :disabled="submitting"
          @click="handleClose"
        >
          Đóng
        </button>
        <button
          type="button"
          class="btn btn-library rounded-pill px-4"
          :disabled="submitting"
          @click="submitBorrow"
        >
          <span v-if="submitting" class="spinner-border spinner-border-sm me-2"></span>
          <i v-else class="fa-solid fa-paper-plane me-2"></i>
          Xác nhận đăng ký
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import borrowService from "@/services/borrow.service";
import { DEFAULT_BOOK_COVER, extractErrorMessage, resolveAssetUrl } from "@/utils/format";
import { useToast } from "@/utils/toast";

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  book: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["close", "success"]);
const toast = useToast();

const submitting = ref(false);
const errorMessage = ref("");
const imgFailed = ref(false);

const coverSrc = computed(() => {
  if (imgFailed.value) return DEFAULT_BOOK_COVER;
  return resolveAssetUrl(props.book?.HinhAnh) || DEFAULT_BOOK_COVER;
});

watch(
  () => props.visible,
  (isVisible) => {
    if (isVisible) {
      errorMessage.value = "";
      imgFailed.value = false;
    }
  }
);

function handleClose() {
  if (submitting.value) return;
  emit("close");
}

async function submitBorrow() {
  if (submitting.value) return;
  submitting.value = true;
  errorMessage.value = "";
  try {
    const res = await borrowService.createBorrow(props.book.MaSach);
    toast.success(res?.message || "Đăng ký mượn sách thành công!");
    emit("success", res?.data);
  } catch (error) {
    errorMessage.value = extractErrorMessage(
      error,
      "Không thể đăng ký mượn sách lúc này."
    );
  } finally {
    submitting.value = false;
  }
}
</script>
