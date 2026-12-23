<template>
  <!-- SuiteApp (base layer) is Nuxt UI's <UApp> plus the theme on <html>. -->
  <SuiteApp>
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </SuiteApp>
</template>

<script setup lang="ts">
// Deliberately bare: the page is behind the family PIN, so nothing about the family goes in the
// tags a link preview or a crawler reads.
useSeoMeta({
  title: 'family.klonow.ski',
  description: 'A family tree. Private.',
  robots: 'noindex, nofollow'
})
</script>
