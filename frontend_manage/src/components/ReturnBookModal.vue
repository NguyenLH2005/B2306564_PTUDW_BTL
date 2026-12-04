<template>
  <div v-if="show && borrow" class="lib-modal-backdrop" @click.self="handleClose">
    <div class="lib-modal-dialog modal-lg-custom">
      <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between bg-light">
        <div>
          <h5 class="fw-bold mb-0 text-library">
            <i class="fa-solid fa-rotate-left me-2"></i>Xác nhận nhận trả sách
          </h5>
          <div class="small text-muted">Kiểm tra tình trạng sách và tính phí phạt (nếu có)</div>
        </div>
        <button type="button" class="btn-close" :disabled="submitting" @click="handleClose"></button>
      </div>

      <form class="p-4 modal-body-scroll" @submit.prevent="handleSubmit">
        <!-- Book & Reader summary -->
        <div class="p-3 rounded-3 border bg-light mb-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <img
              :src="resolveAssetUrl(borrow.Sach?.HinhAnh) || DEFAULT_BOOK_COVER"
              alt="Bìa sách"
              class="book-thumb-sm"
              @error="onBookImgError"
            />
            <div class="min-w-0">
              <div class="fw-bold text-dark text-truncate">{{ borrow.Sach?.TenSach || borrow.MaSach }}</div>
              <div class="small text-muted">
                Mã sách: <strong>{{ borrow.MaSach }}</strong> · Đơn giá:
                <strong class="text-library">{{ formatCurrency(donGia) }}</strong>
              </div>
              <div class="small text-muted">
                Độc giả: <strong>{{ readerName }}</strong> ({{ borrow.MaDocGia }})
              </div>
            </div>
          </div>

          <div class="text-end">
            <div class="small text-muted">Hạn trả: {{ formatDate(borrow.HanTra) }}</div>
            <span v-if="overdueDays > 0" class="badge bg-danger mt-1">
              Trễ hạn {{ overdueDays }} ngày
            </span>
            <span v-else class="badge bg-success-subtle text-success border border-success-subtle mt-1">
              Đúng hạn
            </span>
          </div>
        </div>

        <!-- Condition selection -->
        <div class="mb-3">
          <label class="form-label fw-bold small text-uppercase text-muted">Tình trạng sách khi nhận lại</label>
          <div class="row g-2">
            <div class="col-md-4">
              <label
                class="d-block p-3 rounded-3 border h-100"
                :class="form.TinhTrangTra === 'BinhThuong' ? 'border-success bg-success-subtle bg-opacity-25' : 'bg-white'"
                style="cursor: pointer"
              >
                <div class="form-check mb-1">
                  <input
                    v-model="form.TinhTrangTra"
                    class="form-check-input"
                    type="radio"
                    value="BinhThuong"
                  />
                  <span class="form-check-label fw-bold text-success">Bình thường</span>
                </div>
                <div class="small text-muted">Nguyên vẹn, hoàn +1 quyển về kho.</div>
              </label>
            </div>

            <div class="col-md-4">
              <label
                class="d-block p-3 rounded-3 border h-100"
                :class="form.TinhTrangTra === 'Rach' ? 'border-warning bg-warning-subtle bg-opacity-25' : 'bg-white'"
                style="cursor: pointer"
              >
                <div class="form-check mb-1">
                  <input
                    v-model="form.TinhTrangTra"
                    class="form-check-input"
                    type="radio"
                    value="Rach"
                  />
                  <span class="form-check-label fw-bold text-warning-emphasis">Rách / Hư hỏng</span>
                </div>
                <div class="small text-muted">Phạt 25% (Nhẹ) hoặc 50% (Nặng) giá sách.</div>
              </label>
            </div>

            <div class="col-md-4">
              <label
                class="d-block p-3 rounded-3 border h-100"
                :class="form.TinhTrangTra === 'Mat' ? 'border-danger bg-danger-subtle bg-opacity-25' : 'bg-white'"
                style="cursor: pointer"
              >
                <div class="form-check mb-1">
                  <input
                    v-model="form.TinhTrangTra"
                    class="form-check-input"
                    type="radio"
                    value="Mat"
                  />
                  <span class="form-check-label fw-bold text-danger">Mất sách</span>
                </div>
                <div class="small text-muted">Phạt 100% giá sách + 20.000 đ, trừ tổng số quyển.</div>
              </label>
            </div>
          </div>
        </div>

        <!-- Tear Options -->
        <div v-if="form.TinhTrangTra === 'Rach'" class="p-3 rounded-3 border bg-warning-subtle bg-opacity-25 mb-3">
          <div class="fw-bold small mb-2 text-warning-emphasis">Mức độ hư hỏng / rách</div>
          <div class="d-flex flex-wrap gap-3 mb-2">
            <label class="form-check">
              <input v-model="form.MucRach" class="form-check-input" type="radio" value="Nhe" />
              <span class="form-check-label fw-medium">
                Nhẹ (25% giá sách = {{ formatCurrency(Math.round(donGia * 0.25)) }})
              </span>
            </label>
            <label class="form-check">
              <input v-model="form.MucRach" class="form-check-input" type="radio" value="Nang" />
              <span class="form-check-label fw-medium">
                Nặng (50% giá sách = {{ formatCurrency(Math.round(donGia * 0.5)) }})
              </span>
            </label>
          </div>

          <div class="form-check pt-2 border-top border-warning-subtle">
            <input
              id="discardFromStock"
              v-model="form.LoaiBoKhoiKho"
              class="form-check-input"
              type="checkbox"
            />
            <label class="form-check-label small fw-semibold" for="discardFromStock">
              Loại bỏ khỏi kho (sách hư nặng không thể cho mượn tiếp — giảm tổng số quyển -1)
            </label>
          </div>
        </div>

        <!-- Note -->
        <div class="mb-3">
          <label class="form-label fw-semibold small">Ghi chú tình trạng / tiền phạt (tùy chọn)</label>
          <textarea
            v-model="form.GhiChuPhat"
            class="form-control"
            rows="2"
            placeholder="Ví dụ: Rách bìa góc dưới, độc giả hẹn đóng phạt tại quầy..."
          ></textarea>
        </div>

        <!-- Fine Calculation Summary -->
        <div class="p-3 rounded-3 border bg-library-soft">
          <div class="d-flex align-items-center justify-content-between mb-2">
            <span class="fw-bold text-library">
              <i class="fa-solid fa-calculator me-1"></i>Dự kiến tiền phạt & tác động
            </span>
            <span class="fs-5 fw-bold text-danger tabular-nums">{{ formatCurrency(estimatedTotalFine) }}</span>
          </div>

          <div class="small text-secondary d-flex flex-column gap-1">
            <div class="d-flex justify-content-between">
              <span>Phí trễ hạn ({{ overdueDays }} ngày × 2.000 đ, tối đa 100% giá sách):</span>
              <strong class="tabular-nums">{{ formatCurrency(estimatedLateFee) }}</strong>
            </div>
            <div class="d-flex justify-content-between">
              <span>Phí hư hỏng / mất sách:</span>
              <strong class="tabular-nums">{{ formatCurrency(estimatedDamageFee) }}</strong>
            </div>
            <div class="pt-1 mt-1 border-top border-primary-subtle">
              <i class="fa-solid fa-boxes-stacked me-1 text-library"></i>
              <span>Tồn kho sau khi trả: </span>
              <strong v-if="willDiscardBook" class="text-danger">Loại bỏ 1 quyển khỏi tổng kho (không hoàn khả dụng)</strong>
              <strong v-else class="text-success">Hoàn +1 quyển khả dụng vào kho</strong>
            </div>
            <div v-if="willIncreaseViolation" class="text-danger fw-medium">
              <i class="fa-solid fa-triangle-exclamation me-1"></i>
              Vi phạm (+1 lần) do {{ overdueDays > 0 ? "trả sách trễ hạn" : "làm mất sách" }} (tự động vào Danh sách đen khi đủ 3 lần).
            </div>
          </div>
        </div>

        <div class="d-flex justify-content-end gap-2 mt-4">
          <button type="button" class="btn btn-light border" :disabled="submitting" @click="handleClose">
            Hủy
          </button>
          <button type="submit" class="btn btn-library" :disabled="submitting">
            <span v-if="submitting" class="spinner-border spinner-border-sm me-1"></span>
            <i v-else class="fa-solid fa-check me-1"></i>
            Xác nhận nhận trả
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, watch } from "vue";
import {
  DEFAULT_BOOK_COVER,
  calculateOverdueDays,
  formatCurrency,
  formatDate,
  onBookImgError,
  resolveAssetUrl,
} from "@/utils/format";

const props = defineProps({
  show: { type: Boolean, default: false },
  borrow: { type: Object, default: null },
  submitting: { type: Boolean, default: false },
});

const emit = defineEmits(["close", "submit"]);

const form = reactive({
  TinhTrangTra: "BinhThuong",
  MucRach: "Nhe",
  LoaiBoKhoiKho: false,
  GhiChuPhat: "",
});

watch(
  () => [props.show, props.borrow?._id],
  ([isOpen]) => {
    if (isOpen) {
      form.TinhTrangTra = "BinhThuong";
      form.MucRach = "Nhe";
      form.LoaiBoKhoiKho = false;
      form.GhiChuPhat = "";
    }
  }
);

const donGia = computed(() => Number(props.borrow?.Sach?.DonGia || 0));

const readerName = computed(() => {
  const dg = props.borrow?.DocGia;
  if (!dg) return props.borrow?.MaDocGia || "—";
  return `${dg.HoLot || ""} ${dg.Ten || ""}`.trim();
});

const overdueDays = computed(() => calculateOverdueDays(props.borrow?.HanTra, new Date()));

const estimatedLateFee = computed(() => {
  if (overdueDays.value <= 0) return 0;
  return Math.min(overdueDays.value * 2000, donGia.value);
});

const estimatedDamageFee = computed(() => {
  if (form.TinhTrangTra === "Rach") {
    return form.MucRach === "Nhe"
      ? Math.round(donGia.value * 0.25)
      : Math.round(donGia.value * 0.5);
  }
  if (form.TinhTrangTra === "Mat") {
    return donGia.value + 20000;
  }
  return 0;
});

const estimatedTotalFine = computed(() => estimatedLateFee.value + estimatedDamageFee.value);

const willDiscardBook = computed(
  () => form.TinhTrangTra === "Mat" || (form.TinhTrangTra === "Rach" && form.LoaiBoKhoiKho)
);

const willIncreaseViolation = computed(
  () => overdueDays.value > 0 || form.TinhTrangTra === "Mat"
);

function handleClose() {
  if (!props.submitting) {
    emit("close");
  }
}

function handleSubmit() {
  const payload = {
    TinhTrangTra: form.TinhTrangTra,
    GhiChuPhat: form.GhiChuPhat.trim() || undefined,
  };
  if (form.TinhTrangTra === "Rach") {
    payload.MucRach = form.MucRach;
    payload.LoaiBoKhoiKho = form.LoaiBoKhoiKho;
  }
  emit("submit", payload);
}
</script>
