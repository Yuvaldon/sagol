// Gives a project a key pair of its own to sign pushes with, once (D-574): run by the Staging workflow, never by hand. With
// both secrets there it does nothing, so a key a browser subscribed with is never replaced. The private key is printed
// nowhere: it goes from here to the project's function secrets, over the management API, and the public half is told by the
// function itself to any app that asks.
//
//   PROJECT_REF, SUPABASE_ACCESS_TOKEN and APP_ORIGINS (the app's addresses, comma-separated) in the environment.

import { z } from 'zod'

const API = 'https://api.supabase.com/v1/projects'
const KEY = 'PUSH_VAPID_PRIVATE_KEY'
const SUBJECT = 'PUSH_VAPID_SUBJECT'

function required(name: string): string {
  const value = process.env[name]
  if (value === undefined || value === '') throw new Error(`${name} is not set`)
  return value
}

const secrets = `${API}/${required('PROJECT_REF')}/secrets`
const headers = { authorization: `Bearer ${required('SUPABASE_ACCESS_TOKEN')}`, 'content-type': 'application/json' }

const listed = await fetch(secrets, { headers })
if (!listed.ok) throw new Error(`GET /secrets answered ${String(listed.status)}`)
const names = new Set(z.array(z.object({ name: z.string() })).parse(await listed.json()).map(({ name }) => name))

if (names.has(KEY) && names.has(SUBJECT)) {
  console.log('The project has its push key.')
} else {
  // A push service may reach the operator through the subject: the app's own address, or the project's where the app's are
  // only patterns; never a person's.
  const whole = required('APP_ORIGINS').split(',').map((origin) => origin.trim()).find((origin) => origin.startsWith('https://') && !origin.includes('*'))
  const subject = whole ?? `https://${required('PROJECT_REF')}.supabase.co`
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const { kty, crv, x, y, d } = await crypto.subtle.exportKey('jwk', pair.privateKey)
  const set = await fetch(secrets, {
    method: 'POST',
    headers,
    body: JSON.stringify([
      { name: KEY, value: JSON.stringify({ kty, crv, x, y, d }) },
      { name: SUBJECT, value: subject },
    ]),
  })
  if (!set.ok) throw new Error(`POST /secrets answered ${String(set.status)}`)
  console.log('The project got a push key of its own.')
}
