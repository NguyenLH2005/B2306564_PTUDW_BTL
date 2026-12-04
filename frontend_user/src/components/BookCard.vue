<template>
  <article class="book-card">
    <router-link :to="detailRoute" class="book-cover-wrapper d-block">
      <img
        :src="coverSrc"
        :alt="book.TenSach"
        loading="lazy"
        @error="onImageError"
      />
    </router-link>

    <div class="book-card-body d-flex flex-column flex-grow-1">
      <div class="mb-1.5">
        <span
          class="badge bg-library-soft text-library rounded-pill text-truncate d-inline-block"
          style="max-width: 100%; font-size: 0.68rem"
        >
          {{ book.TheLoai?.TenTheLoai || "Chưa phân loại" }}
        </span>
      </div>

      <router-link :to="detailRoute" class="text-dark">
        <h6 class="fw-bold mb-1.5 book-title-clamp" :title="book.TenSach">
          {{ book.TenSach }}
        </h6>
      </router-link>

      <div class="text-muted mb-2.5 text-truncate" style="font-size: 0.78rem">
        <i class="fa-solid fa-feather-pointed me-1 text-secondary"></i>
        {{ book.NguonGoc || "Đang cập nhật tác giả" }}
      </div>

      <div class="mt-auto pt-2 border-top d-flex flex-wrap align-items-center justify-content-between gap-1.5">
        <div class="min-w-0">
          <small class="text-muted d-block lh-1 mb-0.5" style="font-size: 0.66rem">Tình trạng kho</small>
          <span
            v-if="book.SoQuyenConLai > 0"
            class="fw-bold text-success tabular-nums d-block text-nowrap"
            style="font-size: 0.76rem"
          >
            Còn {{ book.SoQuyenConLai }} / {{ book.SoQuyen }} quyển
          </span>
          <span v-else class="fw-bold text-danger d-block text-nowrap" style="font-size: 0.76rem">
            Tạm hết sách
          </span>
        </div>
        <router-link
          :to="detailRoute"
          class="btn btn-outline-library btn-sm rounded-pill text-nowrap flex-shrink-0 card-detail-btn"
        >
          Chi tiết <i class="fa-solid fa-arrow-right ms-1"></i>
        </router-link>
      </div>
    </div>
  </article>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { DEFAULT_BOOK_COVER, resolveAssetUrl } from "@/utils/format";

const props = defineProps({
  book: {
    type: Object,
    required: true,
  },
});

const imgFailed = ref(false);

watch(
  () => props.book?.HinhAnh,
  () => {
    imgFailed.value = false;
  }
);

const resolvedCover = computed(() => resolveAssetUrl(props.book?.HinhAnh));
const coverSrc = computed(() =>
  imgFailed.value || !resolvedCover.value ? DEFAULT_BOOK_COVER : resolvedCover.value
);

const detailRoute = computed(() => ({
  name: "book-detail",
  params: { id: props.book.MaSach || props.book._id },
}));

function onImageError() {
  imgFailed.value = true;
}
</script>

<style scoped>
.book-card-body {
  padding: 0.7rem 0.75rem;
}

.card-detail-btn {
  font-size: 0.74rem;
  padding: 0.24rem 0.62rem;
}

.mb-0\.5 {
  margin-bottom: 0.125rem;
}

.mb-2\.5 {
  margin-bottom: 0.625rem;
}
</style>
