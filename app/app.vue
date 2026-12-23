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
// useSuiteCard (base layer) writes the tags.
const route = useRoute()

useSuiteCard(() => pageCard(pageFor(route.path === '/unlock' ? safeNext(route.query.next) : route.path)))

// A card is not a listing: no crawler is to index even the page that asks for the PIN.
useSeoMeta({ robots: 'noindex, nofollow' })
</script>
