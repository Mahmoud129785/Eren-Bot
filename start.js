/**
 * EREN BOT - entry point: check the packages, then boot the bot.
 * Nothing here needs a manual npm install: missing packages are installed once.
 */
import { ensureDependencies } from './boot-deps.mjs'

ensureDependencies()
await import('./index.js')
