/**
 * EREN BOT - friendly message instead of a raw stack when a package is missing.
 * Note: if index.js is started directly with no node_modules at all, Node fails
 * while linking the imports, before any statement here can run. start.js is the
 * documented entry point and checks/installs up front.
 */
const friendly = (err) => {
  if (err && err.code === 'ERR_MODULE_NOT_FOUND') {
    console.error('[boot] missing package:', err.message || err)
    console.error('[boot] run `node start.js` (installs automatically) or `npm install --omit=dev`.')
    process.exit(1)
  }
}

process.on('uncaughtException', friendly)
process.on('unhandledRejection', friendly)
