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
// The tab's title, and the card a messaging app shows for a shared link. Whoever fetches a link
// for its preview has no family cookie, so the gate sends them to /unlock?next=<the page>: that is
// the HTML they read, and there the card is the one of the page they were sent from. `next` only
// ever picks an entry of the fixed list (shared/utils/pages.ts); nothing of it is written out.
//
// All of it is public and none of it comes from the family's data: page names and the surname.
const route = useRoute()
const origin = useRequestURL().origin

const card = computed(() => pageCard(pageFor(route.path === '/unlock' ? safeNext(route.query.next) : route.path)))

useSeoMeta({
  title: () => card.value.title,
  description: () => card.value.description,
  robots: 'noindex, nofollow',
  ogType: 'website',
  ogSiteName: 'family.klonow.ski',
  ogTitle: () => card.value.title,
  ogDescription: () => card.value.description,
  ogImage: () => origin + card.value.image,
  ogImageType: 'image/png',
  ogImageWidth: CARD_WIDTH,
  ogImageHeight: CARD_HEIGHT,
  ogImageAlt: () => card.value.alt,
  twitterCard: 'summary_large_image'
})
</script>
