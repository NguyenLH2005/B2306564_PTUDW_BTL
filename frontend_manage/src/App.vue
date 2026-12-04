<template>
  <AppToast />

  <template v-if="isPublicLayout">
    <router-view />
  </template>

  <div v-else class="admin-layout">
    <Sidebar :open="mobileSidebarOpen" @close="mobileSidebarOpen = false" />

    <div class="admin-main-wrapper">
      <Topbar @toggle-sidebar="mobileSidebarOpen = !mobileSidebarOpen" />

      <main class="admin-content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import Sidebar from "@/components/Sidebar.vue";
import Topbar from "@/components/Topbar.vue";
import AppToast from "@/components/AppToast.vue";

const route = useRoute();
const mobileSidebarOpen = ref(false);

const isPublicLayout = computed(() => Boolean(route.meta?.public));

watch(
  () => route.fullPath,
  () => {
    mobileSidebarOpen.value = false;
  }
);
</script>
