<template>
  <div
    class="admin-card p-3 h-100 d-flex flex-column justify-content-between"
    :class="{ 'admin-card-hover cursor-pointer': clickable }"
    :style="clickable ? 'cursor: pointer' : ''"
    @click="clickable && $emit('click')"
  >
    <div class="d-flex align-items-start justify-content-between gap-3">
      <div class="min-w-0">
        <div class="text-muted fw-semibold small mb-1 text-truncate">{{ title }}</div>
        <div class="fs-3 fw-bold tabular-nums lh-sm" :class="valueClass">{{ value }}</div>
      </div>
      <div
        class="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
        :style="{ width: '46px', height: '46px', backgroundColor: iconBg, color: iconColor }"
      >
        <i :class="icon" class="fs-5"></i>
      </div>
    </div>

    <div v-if="subtitle || badgeText" class="mt-3 pt-2 border-top d-flex align-items-center justify-content-between gap-2 small">
      <span class="text-muted text-truncate">{{ subtitle }}</span>
      <span v-if="badgeText" class="badge rounded-pill" :class="badgeClass">{{ badgeText }}</span>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true,
  },
  value: {
    type: [String, Number],
    required: true,
  },
  subtitle: {
    type: String,
    default: "",
  },
  badgeText: {
    type: String,
    default: "",
  },
  badgeClass: {
    type: String,
    default: "bg-library-soft text-library",
  },
  valueClass: {
    type: String,
    default: "text-dark",
  },
  icon: {
    type: String,
    default: "fa-solid fa-chart-simple",
  },
  iconBg: {
    type: String,
    default: "#eaf3fb",
  },
  iconColor: {
    type: String,
    default: "#0f4c81",
  },
  clickable: {
    type: Boolean,
    default: false,
  },
});

defineEmits(["click"]);
</script>
