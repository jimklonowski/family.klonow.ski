<template>
  <UContainer class="py-6">
    <article class="mx-auto max-w-3xl">
      <header class="pt-4">
        <p class="tui-label">
          A family history
        </p>
        <h1 class="mt-2 font-serif text-giant leading-none font-semibold text-hi">
          {{ family.title }}
        </h1>
        <p class="read read-lg mt-3 text-dim">
          {{ family.subtitle }}
        </p>
        <SiblingToggle class="mt-2" />

        <dl class="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div
            v-for="[figure, label] in stats"
            :key="label"
            class="border-t-2 border-hi pt-2"
          >
            <dd class="font-serif text-big leading-tight font-semibold text-hi">
              {{ figure }}
            </dd>
            <dt class="text-small text-dim">
              {{ label }}
            </dt>
          </div>
        </dl>

        <nav
          class="mt-6 flex flex-wrap gap-1.5"
          aria-label="Chapters"
        >
          <a
            v-for="c in family.summary"
            :key="c.id"
            :href="`#chapter-${c.id}`"
            class="tap border border-line bg-raised px-2.5 py-1 text-meta text-dim transition-colors hover:border-line-accent hover:text-accent"
            @click.prevent="go(c.id)"
          >{{ c.title }}</a>
        </nav>

        <PdfDownload
          class="mt-6 border-t border-line pt-4"
          hint="This page as a PDF to keep or print, or the whole site as a book."
        />
      </header>

      <section
        v-for="c in family.summary"
        :id="`chapter-${c.id}`"
        :key="c.id"
        class="mt-11 scroll-mt-4"
        :class="kinClass(c.line ?? 'root')"
      >
        <h2 class="kin-border border-t-3 pt-2.5 font-serif text-display leading-tight font-semibold text-hi">
          {{ c.title }}
        </h2>
        <div class="read read-lg mt-3">
          <FamilyRich :text="c.text" />
        </div>
        <DnaBars
          v-if="c.dna"
          class="my-5"
        />
        <ol
          v-if="c.list?.length"
          class="read mt-3 list-decimal space-y-2 pl-6"
        >
          <li
            v-for="(item, i) in c.list"
            :key="i"
          >
            <FamilyRich
              :text="item"
              inline
            />
          </li>
        </ol>
        <div
          v-if="c.after"
          class="read read-lg mt-3"
        >
          <FamilyRich :text="c.after" />
        </div>
      </section>

      <p class="mt-14 border-t border-line pt-3.5 text-small text-muted">
        Last updated {{ family.updated }}.
        <template v-if="family.updates?.length">
          <NuxtLink
            to="/updates"
            class="text-accent underline underline-offset-2"
          >See what changed</NuxtLink>.
        </template>
        {{ family.stats.wanted }} records are still on the list to collect; see
        <NuxtLink
          to="/artifacts"
          class="text-accent underline underline-offset-2"
        >Artifacts</NuxtLink><template v-if="family.research">
          and
          <NuxtLink
            to="/tasks"
            class="text-accent underline underline-offset-2"
          >Tasks</NuxtLink>
        </template>.
      </p>
    </article>
  </UContainer>
</template>

<script setup lang="ts">
// The family's story written out: what is known on each line, what the DNA says, what is sure
// and what is not, and what to look for next.
const family = useLoadedFamily()

const stats = computed<[number, string][]>(() => {
  const s = family.value.stats
  return [[s.people, 'people'], [s.generations, 'generations'], [s.earliest, 'earliest date'], [s.documents, 'documents in the library']]
})

// A search result leads to a chapter (`?at=chapter-short`).
useArriveAt()

function go(id: string) {
  document.getElementById(`chapter-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>
