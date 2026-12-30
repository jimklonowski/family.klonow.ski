<template>
  <div class="flex min-h-dvh flex-col">
    <SuiteHeader name="family" />

    <UContainer
      as="main"
      class="flex flex-1 flex-col items-center justify-center py-10"
    >
      <form
        class="w-full max-w-sm border border-line bg-raised p-6"
        @submit.prevent="submit"
      >
        <p class="tui-label">
          Family only
        </p>
        <h1 class="mt-2 font-serif text-figure leading-tight text-hi">
          The Klonowski family
        </h1>
        <p class="mt-2 font-serif text-prose text-body">
          Enter the family PIN to open the tree. You only need to do this once on each device.
        </p>

        <UFormField
          label="PIN"
          class="mt-5"
          :error="error || undefined"
        >
          <UInput
            ref="field"
            v-model="pin"
            type="password"
            inputmode="numeric"
            pattern="\d*"
            maxlength="8"
            size="lg"
            class="w-full"
            autocomplete="off"
            enterkeyhint="go"
            aria-label="Family PIN"
            :disabled="busy"
          />
        </UFormField>

        <UButton
          type="submit"
          size="lg"
          block
          class="mt-4"
          :loading="busy"
          :disabled="!ready"
        >
          Open
        </UButton>
      </form>
    </UContainer>
  </div>
</template>

<script setup lang="ts">
// The one page a visitor without the family cookie can see (shared/utils/access.ts). A right PIN
// earns the cookie from POST /api/unlock; the page then loads the place they first asked for.
// No header nav, search or person panel here: the visitor has not unlocked anything yet.
definePageMeta({ layout: false })

const route = useRoute()

const pin = ref('')
const busy = ref(false)
const error = ref('')
const field = useTemplateRef<{ inputRef?: HTMLInputElement | null }>('field')

const ready = computed(() => isPinShaped(pin.value) && !busy.value)

// The message goes as soon as they start typing again (not when the field is emptied after a
// wrong PIN, which is what puts the message up).
watch(pin, (value) => {
  if (value) error.value = ''
})

onMounted(() => field.value?.inputRef?.focus())

async function submit() {
  if (!ready.value) return
  busy.value = true
  try {
    await $fetch('/api/unlock', { method: 'POST', body: { pin: pin.value } })
    // A full page load, not a client-side route change: the gate reads the new cookie on the
    // server, and the app starts clean with it. It takes this form's place in the browser's
    // history: Back from the page leaves the site, where it would otherwise come back to this
    // form and be sent straight on again.
    window.location.replace(safeNext(route.query.next))
  }
  catch (err) {
    const status = (err as { statusCode?: number }).statusCode
    error.value = status === 429
      ? 'Too many tries. Wait a minute and try again.'
      : status === 401
        ? 'That is not the PIN.'
        : 'Something went wrong. Try again in a moment.'
    pin.value = ''
    busy.value = false
    await nextTick()
    field.value?.inputRef?.focus()
  }
}
</script>
