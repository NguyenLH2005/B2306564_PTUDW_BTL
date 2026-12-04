<template>
  <div class="toast-container position-fixed top-0 end-0 p-3" style="z-index: 1090">
    <div
      v-for="item in toasts"
      :key="item.id"
      class="toast show align-items-center border-0 shadow-lg mb-2"
      :class="toastClass(item.type)"
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
    >
      <div class="d-flex">
        <div class="toast-body d-flex align-items-center gap-2 fw-medium">
          <i :class="toastIcon(item.type)"></i>
          <span>{{ item.message }}</span>
        </div>
        <button
          type="button"
          class="btn-close me-2 m-auto"
          :class="{ 'btn-close-white': item.type !== 'warning' }"
          aria-label="Đóng"
          @click="remove(item.id)"
        ></button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useToast } from "@/utils/toast";

const { toasts, remove } = useToast();

function toastClass(type) {
  const map = {
    success: "text-bg-success",
    danger: "text-bg-danger",
    warning: "text-bg-warning text-dark",
    info: "text-bg-primary",
  };
  return map[type] || "text-bg-primary";
}

function toastIcon(type) {
  const map = {
    success: "fa-solid fa-circle-check",
    danger: "fa-solid fa-circle-exclamation",
    warning: "fa-solid fa-triangle-exclamation",
    info: "fa-solid fa-circle-info",
  };
  return map[type] || "fa-solid fa-circle-info";
}
</script>
