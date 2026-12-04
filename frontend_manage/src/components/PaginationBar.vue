<template>
  <div
    v-if="pagination && pagination.totalPages > 1"
    class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3"
  >
    <div class="small text-muted">
      Trang <strong class="text-dark">{{ pagination.page }}</strong> / {{ pagination.totalPages }}
      <span v-if="typeof pagination.total === 'number'" class="ms-1">
        ({{ pagination.total }} kết quả)
      </span>
    </div>

    <nav aria-label="Phân trang">
      <ul class="pagination pagination-sm mb-0">
        <li class="page-item" :class="{ disabled: pagination.page <= 1 }">
          <button
            class="page-link"
            type="button"
            :disabled="pagination.page <= 1"
            @click="$emit('change', pagination.page - 1)"
          >
            <i class="fa-solid fa-chevron-left"></i>
          </button>
        </li>

        <li
          v-for="p in pageNumbers"
          :key="p"
          class="page-item"
          :class="{ active: p === pagination.page, disabled: p === '...' }"
        >
          <span v-if="p === '...'" class="page-link">...</span>
          <button v-else class="page-link" type="button" @click="$emit('change', p)">
            {{ p }}
          </button>
        </li>

        <li class="page-item" :class="{ disabled: pagination.page >= pagination.totalPages }">
          <button
            class="page-link"
            type="button"
            :disabled="pagination.page >= pagination.totalPages"
            @click="$emit('change', pagination.page + 1)"
          >
            <i class="fa-solid fa-chevron-right"></i>
          </button>
        </li>
      </ul>
    </nav>
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  pagination: {
    type: Object,
    default: null,
  },
});

defineEmits(["change"]);

const pageNumbers = computed(() => {
  const total = props.pagination?.totalPages || 0;
  const current = props.pagination?.page || 1;
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  if (current > 3) pages.push("...");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) pages.push(i);
  if (current < total - 2) pages.push("...");
  pages.push(total);
  return pages;
});
</script>
