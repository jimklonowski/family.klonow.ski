// POST /api/unlock { pin } → 204 and the family cookie, or 401. Open to anyone (it is how a
// visitor gets the cookie), so it is rate limited (server/utils/rateLimit.ts) and tells a wrong
// PIN nothing more than that it was wrong. Each wrong PIN and each unlock leaves a line in the
// Worker's log, with the address it came from and never with what was typed.
export default defineEventHandler(async (event) => {
  await enforcePinLimit(event)

  const { familyPin, sessionSecret } = gateSecrets(event)
  // Fails closed: an unset PIN must not be matched by an empty one, and a cookie signed with an
  // empty key would be one anybody could make.
  if (!isPinShaped(familyPin) || sessionSecret.length < 16) {
    console.error('[gate] NUXT_FAMILY_PIN or NUXT_SESSION_SECRET is not set: nobody can unlock')
    throw createError({ statusCode: 503, statusMessage: 'Not configured', message: 'The site is not set up yet.' })
  }

  const body = await readBody<{ pin?: unknown }>(event).catch(() => null)
  const pin = body?.pin
  if (!isPinShaped(pin) || !sameSecret(pin, familyPin)) {
    logGate(event, 'warn', 'wrong PIN')
    throw createError({ statusCode: 401, statusMessage: 'Wrong PIN', message: 'That is not the PIN.' })
  }

  startFamilySession(event)
  logGate(event, 'log', 'unlocked a device')
  setResponseStatus(event, 204)
  return null
})
