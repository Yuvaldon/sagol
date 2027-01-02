// The `commands` server function (D-201): the data layer's command gateway, served over HTTP on
// Supabase Edge Functions. This file only wires the environment in: the database connection, the
// auth server and the app's origins. Every rule runs in the data layer it imports.
import {
  CATALOG_QUERY,
  catalogOf,
  createCommandGateway,
  createCommandHandler,
  createGoogleSheet,
  createPushDispatch,
  createPushSummary,
  createReadsGateway,
  createSheetRun,
  createWebPushSender,
  onceRetrying,
  pushPublicKeyOf,
  supabaseTokenVerifier,
  type CommittedCall,
  type SqlClient,
  type StoreCatalog,
} from '@data/server'
import postgres from 'postgres'

function required(name: string): string {
  const value = Deno.env.get(name)
  if (value === undefined || value === '') throw new Error(`commands: ${name} is not set`)
  return value
}

// Supabase provides the first three; APP_ORIGINS lists the app's deployments, comma-separated, an
// entry with `*` admitting preview deployments (D-209);
// BOOTSTRAP_OWNER_EMAIL names the one identity that may claim the empty organization (D-005).
const sql = postgres(required('SUPABASE_DB_URL'), { max: 2, prepare: false, onnotice: () => undefined, connection: { TimeZone: 'UTC' } })
const bootstrapOwnerEmail = required('BOOTSTRAP_OWNER_EMAIL')
const origins = required('APP_ORIGINS').split(',').map((origin) => origin.trim()).filter((origin) => origin !== '')

const clientOf = (connection: postgres.Sql | postgres.TransactionSql): SqlClient => ({
  query: (text, params) => connection.unsafe(text, params),
})

/** One SERIALIZABLE transaction per request; the result travels boxed, as `begin` unwraps arrays. */
async function transact<T>(work: (client: SqlClient) => Promise<T>): Promise<T> {
  const { value } = await sql.begin('isolation level serializable', async (tx) => ({ value: await work(clientOf(tx)) }))
  return value
}

// Loaded on first use; a failed load is tried again on the next request (OI-352).
const catalogOnce: () => Promise<StoreCatalog> = onceRetrying(() => sql.unsafe(CATALOG_QUERY).then(catalogOf))

const log = (line: string) => {
  console.info(line)
}
const time = { now: () => new Date().toISOString() }

// Pushes (D-354) need both VAPID secrets. Without them no push is sent, and the app, told of no key, offers none (D-076, D-574).
const vapidPrivateKey = Deno.env.get('PUSH_VAPID_PRIVATE_KEY') ?? ''
const vapidSubject = Deno.env.get('PUSH_VAPID_SUBJECT') ?? ''
const pushEnabled = vapidPrivateKey !== '' && vapidSubject !== ''
if (!pushEnabled) log(JSON.stringify({ push: { code: 'push_not_configured' } }))
const pushOnce = onceRetrying(() =>
  Promise.all([catalogOnce(), createWebPushSender({ privateJwk: vapidPrivateKey, subject: vapidSubject, fetch, time })]).then(([loaded, sender]) => {
    const dependencies = { transact, catalog: loaded, time, sender, log }
    return { dispatch: createPushDispatch({ ...dependencies, wait }), summarize: createPushSummary(dependencies) }
  }),
)

/** Within what the runtime gives a call's work after its answer. */
const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, milliseconds)
  })

/** The push runs after the answer is sent; the runtime keeps the worker alive until it settles. */
const runtime: { waitUntil(work: Promise<unknown>): void } | undefined = Reflect.get(globalThis, 'EdgeRuntime')
const inBackground = (work: Promise<unknown>, of: 'push' | 'sheet' = 'push') => {
  runtime?.waitUntil(
    work.catch(() => {
      log(JSON.stringify({ [of]: { code: 'dispatch_failed' } }))
    }),
  )
}

// The company's sheet (D-600) needs both: the file, and the key of the account it was shared with. Without them there is no
// sync, nothing of it is offered, and no run reads or writes anything.
const sheetId = Deno.env.get('SHEET_ID') ?? ''
const sheetKey = Deno.env.get('SHEET_KEY') ?? ''
const sheet = sheetId !== '' && sheetKey !== '' ? { sheet_id: sheetId } : null
const sheetOnce = onceRetrying(async () =>
  createSheetRun({ transact, catalog: await catalogOnce(), time, sheet_id: sheetId, service: createGoogleSheet({ sheetId, key: sheetKey, fetch, time, wait }), wait, log }),
)
const onSheetKnock = () => {
  inBackground(sheetOnce().then((run) => run.onKnock()), 'sheet')
}

const afterCommit = (call: CommittedCall) => {
  if (pushEnabled) inBackground(pushOnce().then(({ dispatch }) => dispatch(call)))
  if (sheet !== null) inBackground(sheetOnce().then((run) => run.onChange(call.changes)), 'sheet')
}
// The hourly job's knock (D-572): the summary decides by itself whether it is the hour.
const onKnock = () => {
  inBackground(pushOnce().then(({ summarize }) => summarize()))
}

// Looking at the app as another soldier, for administrators (D-507): offered only where this is set, on staging. Production
// sets nothing, and a call that asks for it there is refused.
const offersViewAs = Deno.env.get('VIEW_AS') === 'on'

const settings = async () => ({ transact, catalog: await catalogOnce(), time, bootstrapOwnerEmail, offersViewAs, ...(sheet === null ? {} : { sheet }) })

const serve = createCommandHandler({
  verify: supabaseTokenVerifier({ url: required('SUPABASE_URL'), apiKey: required('SUPABASE_ANON_KEY'), fetch }),
  origins,
  log,
  gateway: async (identity, body, origin, viewAs) =>
    createCommandGateway({ ...(await settings()), ...(pushEnabled || sheet !== null ? { afterCommit } : {}) })(identity, body, origin, viewAs),
  ...(pushEnabled ? { pushPublicKey: pushPublicKeyOf(vapidPrivateKey), onKnock } : {}),
  ...(sheet === null ? {} : { onSheetKnock }),
  reads: async (identity, reads, viewAs) => createReadsGateway(await settings())(identity, reads, viewAs),
})

Deno.serve(serve)
