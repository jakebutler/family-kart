// Linux private service only. Missing configuration must never start the LAN listener.
if (!process.env.KART_REMOTE_ORIGIN || !process.env.KART_HOST_KEY)
  throw Error(
    'Set KART_REMOTE_ORIGIN and KART_HOST_KEY before starting private play.',
  )
await import('../../dist/server.mjs')
