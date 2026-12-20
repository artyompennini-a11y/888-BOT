//Plugin by Elixir, Punisher & 888 staff

import fs from 'fs'
import path from 'path'
import zlib from 'zlib'
import axios from 'axios'

const DB_PATH = path.join(process.cwd(), 'supgame.json')
const WORLD_PATH = path.join(process.cwd(), 'supgame-world.json')
const WORLD_URLS = [
  'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json',
  'https://unpkg.com/world-atlas@2.0.2/countries-110m.json'
]
const MAX_TIMEOUT = 2 ** 31 - 1

const RES = ['denaro', 'cibo', 'legno', 'acciaio', 'petrolio']
const RES_EMOJI = { denaro: '💰', cibo: '🌾', legno: '🪵', acciaio: '⚙️', petrolio: '🛢️' }
const RES_VALUE = { denaro: 1, cibo: 1.5, legno: 1.2, acciaio: 2.5, petrolio: 3 }
const BASE_PROD = { denaro: 10, cibo: 6, legno: 5, acciaio: 4, petrolio: 3 }
const START_RES = { denaro: 800, cibo: 400, legno: 300, acciaio: 200, petrolio: 100 }
const START_TROOPS = { fanteria: 20, artiglieria: 2 }
const START_BUILDINGS = { caserma: 1 }
const RES_CAP = 50000
const DEFAULT_SPEED = 6
const BATCH = 5
const MAX_LEVEL = 3

const UNITS = {
  fanteria: { name: 'Fanteria', branch: 'terra', att: 2, dif: 3, vel: 4, train: 2, req: null, cost: { denaro: 10, cibo: 5 } },
  cavalleria: { name: 'Cavalleria', branch: 'terra', att: 4, dif: 2, vel: 12, train: 4, req: ['caserma', 1], cost: { denaro: 25, cibo: 10 } },
  autoblindo: { name: 'Autoblindo', branch: 'terra', att: 5, dif: 5, vel: 20, train: 6, req: ['officina', 1], cost: { denaro: 40, acciaio: 15, petrolio: 5 } },
  artiglieria: { name: 'Artiglieria', branch: 'terra', att: 10, dif: 3, vel: 3, train: 8, req: ['officina', 1], cost: { denaro: 60, acciaio: 30 } },
  carroarmato: { name: 'Carro armato', branch: 'terra', att: 12, dif: 10, vel: 8, train: 12, req: ['officina', 2], cost: { denaro: 100, acciaio: 50, petrolio: 20 } },
  caccia: { name: 'Caccia', branch: 'aria', att: 8, dif: 8, vel: 90, train: 10, req: ['aeroporto', 1], cost: { denaro: 90, acciaio: 30, petrolio: 30 } },
  bombardiere: { name: 'Bombardiere', branch: 'aria', att: 20, dif: 4, vel: 70, train: 14, req: ['aeroporto', 2], cost: { denaro: 150, acciaio: 60, petrolio: 40 } },
  sottomarino: { name: 'Sottomarino', branch: 'mare', att: 16, dif: 5, vel: 35, train: 14, req: ['cantiere', 1], cost: { denaro: 140, acciaio: 60, petrolio: 40 } },
  cacciatorpediniere: { name: 'Cacciatorpediniere', branch: 'mare', att: 9, dif: 7, vel: 55, train: 12, req: ['cantiere', 1], cost: { denaro: 120, acciaio: 50, petrolio: 30 } },
  incrociatore: { name: 'Incrociatore', branch: 'mare', att: 14, dif: 12, vel: 45, train: 18, req: ['cantiere', 2], cost: { denaro: 200, acciaio: 90, petrolio: 50 } },
  corazzata: { name: 'Corazzata', branch: 'mare', att: 30, dif: 25, vel: 30, train: 26, req: ['cantiere', 3], cost: { denaro: 400, acciaio: 180, petrolio: 90 } }
}

const BUILDINGS = {
  caserma: { name: 'Caserma', hours: 6, cost: { denaro: 80, legno: 60 }, info: 'sblocca la cavalleria, addestramento -15% per livello' },
  officina: { name: 'Officina', hours: 10, cost: { denaro: 150, legno: 80, acciaio: 60 }, info: 'sblocca autoblindo, artiglieria (liv. 1) e carri armati (liv. 2)' },
  aeroporto: { name: 'Aeroporto', hours: 14, cost: { denaro: 300, acciaio: 150, petrolio: 80 }, info: 'sblocca caccia (liv. 1) e bombardieri (liv. 2)' },
  cantiere: { name: 'Cantiere navale', hours: 14, cost: { denaro: 300, legno: 150, acciaio: 120 }, info: 'solo paesi con il mare: sottomarini e cacciatorpediniere (liv. 1), incrociatori (2), corazzate (3)' },
  industria: { name: 'Industria', hours: 8, cost: { denaro: 200, legno: 100, acciaio: 50 }, info: '+25% produzione per livello' },
  fortezza: { name: 'Fortezza', hours: 12, cost: { denaro: 250, acciaio: 120 }, info: '+20% difesa per livello' }
}

const LANDLOCKED = new Set([
  'Svizzera', 'Austria', 'Ungheria', 'Cechia', 'Slovacchia', 'Lussemburgo', 'Bielorussia', 'Moldavia', 'Serbia',
  'Macedonia del Nord'
])

const COUNTRIES = [
  ['Regno Unito', 51.5, -0.1, 826], ['Irlanda', 53.3, -6.3, 372], ['Francia', 48.9, 2.4, 250], ['Spagna', 40.4, -3.7, 724],
  ['Portogallo', 38.7, -9.1, 620], ['Italia', 41.9, 12.5, 380], ['Germania', 52.5, 13.4, 276], ['Belgio', 50.8, 4.4, 56],
  ['Paesi Bassi', 52.4, 4.9, 528], ['Lussemburgo', 49.6, 6.1, 442], ['Svizzera', 46.9, 7.4, 756], ['Austria', 48.2, 16.4, 40],
  ['Ungheria', 47.5, 19.0, 348], ['Cechia', 50.1, 14.4, 203], ['Slovacchia', 48.1, 17.1, 703], ['Polonia', 52.2, 21.0, 616],
  ['Danimarca', 55.7, 12.6, 208], ['Norvegia', 59.9, 10.7, 578], ['Svezia', 59.3, 18.1, 752], ['Finlandia', 60.2, 24.9, 246],
  ['Islanda', 64.1, -21.9, 352], ['Estonia', 59.4, 24.8, 233], ['Lettonia', 56.9, 24.1, 428], ['Lituania', 54.7, 25.3, 440],
  ['Bielorussia', 53.9, 27.6, 112], ['Ucraina', 50.5, 30.5, 804], ['Moldavia', 47.0, 28.9, 498], ['Romania', 44.4, 26.1, 642],
  ['Bulgaria', 42.7, 23.3, 100], ['Serbia', 44.8, 20.5, 688], ['Croazia', 45.8, 16.0, 191], ['Slovenia', 46.1, 14.5, 705],
  ['Bosnia', 43.9, 18.4, 70], ['Montenegro', 42.4, 19.3, 499], ['Macedonia del Nord', 42.0, 21.4, 807], ['Albania', 41.3, 19.8, 8],
  ['Grecia', 38.0, 23.7, 300], ['Turchia', 39.9, 32.9, 792], ['Russia', 55.8, 37.6, 643]
]

const NAME_FALLBACK = { France: 250, Norway: 578, Somalia: 706, Macedonia: 807, 'North Macedonia': 807 }
const PALETTE = ['#e63946', '#f4a261', '#4361ee', '#b5179e', '#ffd166', '#06d6a0', '#ef476f', '#8338ec', '#118ab2', '#fb8500', '#90be6d', '#c77dff']

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')

function hashString(value) {
  let hash = 2166136261
  for (const ch of String(value)) {
    hash ^= ch.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

const COUNTRY_MAP = {}
for (const [name, lat, lon, iso] of COUNTRIES) {
  const key = norm(name)
  COUNTRY_MAP[key] = { key, name, lat, lon, iso, landlocked: LANDLOCKED.has(name), richness: 0.7 + (hashString(key) % 81) / 100 }
}
const COUNTRY_KEYS = Object.keys(COUNTRY_MAP)

function findCountry(query) {
  const k = norm(query)
  if (!k) return {}
  if (COUNTRY_MAP[k]) return { country: COUNTRY_MAP[k] }
  let hits = COUNTRY_KEYS.filter((x) => x.startsWith(k))
  if (!hits.length) hits = COUNTRY_KEYS.filter((x) => x.includes(k))
  if (hits.length === 1) return { country: COUNTRY_MAP[hits[0]] }
  return { matches: hits.map((x) => COUNTRY_MAP[x].name) }
}

const findUnit = (q) => {
  const k = norm(q)
  if (!k) return null
  return UNITS[k] ? k : Object.keys(UNITS).find((x) => x.startsWith(k)) || null
}

const findBuilding = (q) => {
  const k = norm(q)
  if (!k) return null
  return BUILDINGS[k] ? k : Object.keys(BUILDINGS).find((x) => x.startsWith(k)) || null
}

function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

let db = { games: {} }
if (fs.existsSync(DB_PATH)) {
  try {
    db.games = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')).games || {}
  } catch (e) {
    console.error('[sg] errore nel caricamento del database:', e.message)
  }
}

const saveDB = () => {
  try { fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2)) } catch (e) { console.error('[sg] salvataggio fallito:', e.message) }
}

function getGame(chat) {
  if (!db.games[chat]) {
    db.games[chat] = { speed: DEFAULT_SPEED, players: {}, territories: {}, armies: [], nextArmy: 1, alliances: [], wars: [], proposals: [] }
  }
  const g = db.games[chat]
  g.wars ||= []
  g.alliances ||= []
  g.proposals ||= []
  g.armies ||= []
  return g
}

function getTerritory(game, key) {
  let t = game.territories[key]
  if (!t) t = game.territories[key] = { owner: null, troops: { fanteria: 10 + (hashString(key) % 21) } }
  t.buildings ||= {}
  t.queue ||= []
  if (t.build === undefined) t.build = null
  return t
}

const owned = (game, jid) => Object.keys(game.territories).filter((k) => game.territories[k].owner === jid && COUNTRY_MAP[k])
const tag = (jid) => `@${String(jid).split('@')[0]}`
const pairHas = (list, a, b) => list.some((p) => p.includes(a) && p.includes(b))
const allied = (game, a, b) => pairHas(game.alliances, a, b)
const atWar = (game, a, b) => pairHas(game.wars, a, b)
const level = (t, type) => (t.buildings && t.buildings[type]) || 0

function addUnits(target, units) {
  for (const [u, n] of Object.entries(units)) target[u] = (target[u] || 0) + n
}

function removeUnits(target, units) {
  for (const [u, n] of Object.entries(units)) {
    target[u] = (target[u] || 0) - n
    if (target[u] <= 0) delete target[u]
  }
}

const totalUnits = (units) => Object.values(units).reduce((a, b) => a + b, 0)
const fmtUnits = (units) => Object.entries(units).map(([u, n]) => `${n} ${UNITS[u]?.name || u}`).join(', ') || 'nessuna truppa'
const power = (units, field) => Object.entries(units).reduce((sum, [u, n]) => sum + n * (UNITS[u]?.[field] || 0), 0)
const fmtRes = (obj) => Object.entries(obj).map(([r, v]) => `${RES_EMOJI[r] || ''}${v} ${r}`).join(' · ')
const gameMs = (game, hours) => (hours / game.speed) * 60000

function formatMs(ms) {
  const totalMin = Math.max(0, Math.ceil(ms / 60000))
  if (totalMin < 1) return '<1m'
  const d = Math.floor(totalMin / 1440)
  const h = Math.floor((totalMin % 1440) / 60)
  const m = totalMin % 60
  return [d ? `${d}g` : '', h ? `${h}h` : '', m ? `${m}m` : ''].filter(Boolean).join(' ')
}

function accrue(game, jid) {
  const player = game.players[jid]
  if (!player) return
  const now = Date.now()
  const gameHours = ((now - (player.last || now)) / 60000) * game.speed
  player.last = now
  if (gameHours <= 0) return
  for (const key of owned(game, jid)) {
    const t = getTerritory(game, key)
    const rich = (COUNTRY_MAP[key]?.richness || 1) * (1 + 0.25 * level(t, 'industria'))
    for (const r of RES) player.res[r] = Math.min(RES_CAP, (player.res[r] || 0) + BASE_PROD[r] * rich * gameHours)
  }
}

const resView = (player) => Object.fromEntries(RES.map((r) => [r, Math.floor(player.res[r] || 0)]))

function armySpeed(units) {
  const speeds = Object.keys(units).filter((u) => units[u] > 0).map((u) => UNITS[u].vel)
  return speeds.length ? Math.min(...speeds) : 0
}

function travelMs(game, fromKey, toKey, units) {
  const km = distanceKm(COUNTRY_MAP[fromKey], COUNTRY_MAP[toKey])
  return gameMs(game, km / armySpeed(units))
}

function survivors(units, lossFrac) {
  const out = {}
  const entries = Object.entries(units)
  for (const [u, n] of entries) {
    const s = Math.round(n * (1 - lossFrac))
    if (s > 0) out[u] = s
  }
  if (!Object.keys(out).length && entries.length) {
    const biggest = entries.sort((a, b) => b[1] - a[1])[0]
    out[biggest[0]] = 1
  }
  return out
}

function battle(att, def, fort = 0) {
  const A = power(att, 'att') * (0.85 + Math.random() * 0.3)
  const D = power(def, 'dif') * 1.2 * (1 + 0.2 * fort) * (0.85 + Math.random() * 0.3)
  if (A > D) {
    const loss = A > 0 ? Math.min(0.9, (0.8 * D) / A) : 0
    return { attWins: true, attSurv: survivors(att, loss), defSurv: {}, A: Math.round(A), D: Math.round(D) }
  }
  const loss = D > 0 ? Math.min(0.9, (0.8 * A) / D) : 0
  return { attWins: false, attSurv: {}, defSurv: survivors(def, loss), A: Math.round(A), D: Math.round(D) }
}

function bombard(att, def, fort = 0) {
  const A = power(att, 'att') * (0.85 + Math.random() * 0.3)
  const D = power(def, 'dif') * 1.2 * (1 + 0.2 * fort) * (0.85 + Math.random() * 0.3)
  if (A > D) {
    const defLoss = D > 0 ? Math.min(0.9, (0.6 * A) / D) : 0.9
    const attLoss = A > 0 ? Math.min(0.5, (0.4 * D) / A) : 0
    return { win: true, attSurv: survivors(att, attLoss), defSurv: Object.keys(def).length ? survivors(def, defLoss) : {}, A: Math.round(A), D: Math.round(D) }
  }
  const defLoss = D > 0 ? Math.min(0.5, (0.3 * A) / D) : 0
  return { win: false, attSurv: {}, defSurv: survivors(def, defLoss), A: Math.round(A), D: Math.round(D) }
}

function seize(t, newOwner, troops) {
  t.owner = newOwner
  t.troops = troops
  t.queue = []
  t.build = null
  for (const b of Object.keys(t.buildings)) {
    t.buildings[b] -= 1
    if (t.buildings[b] <= 0) delete t.buildings[b]
  }
}

function resolveArmy(game, army) {
  const dest = COUNTRY_MAP[army.to]
  const owner = army.owner
  const mentions = [owner]
  const player = game.players[owner]
  const homeKey = () => (owned(game, owner).includes(army.from) ? army.from : owned(game, owner)[0])

  if (!dest) return { text: `💀 L'esercito di ${tag(owner)} si è disperso: destinazione non più valida.`, mentions }

  if (!player || !homeKey()) {
    return { text: `💀 L'esercito di ${tag(owner)} diretto in *${dest.name}* si è disperso: non ha più territori.`, mentions }
  }

  const t = getTerritory(game, army.to)
  const goHome = (why) => {
    const home = homeKey()
    addUnits(getTerritory(game, home).troops, army.units)
    return { text: `↩️ ${tag(owner)}: ${why} L'esercito è tornato in *${COUNTRY_MAP[home].name}*.`, mentions }
  }

  if (t.owner === owner) {
    addUnits(t.troops, army.units)
    return { text: `✅ ${tag(owner)}: rinforzi arrivati in *${dest.name}* (${fmtUnits(army.units)}).`, mentions }
  }

  if (t.owner && allied(game, owner, t.owner)) return goHome(`*${dest.name}* appartiene a un alleato.`)
  if (t.owner && !atWar(game, owner, t.owner)) return goHome(`non siete in guerra con ${tag(t.owner)}.`)

  const defender = t.owner
  if (defender) mentions.push(defender)
  const who = defender ? tag(defender) : 'la guarnigione locale'
  const fort = level(t, 'fortezza')
  const navalOnly = Object.keys(army.units).every((u) => UNITS[u].branch === 'mare')

  if (navalOnly) {
    const r = bombard(army.units, t.troops, fort)
    t.troops = r.defSurv
    const stats = `⚔️ Attacco ${r.A} vs Difesa ${r.D}`
    if (r.win) {
      addUnits(getTerritory(game, homeKey()).troops, r.attSurv)
      return {
        text: `🚢 Bombardamento navale su *${dest.name}* di ${tag(owner)} contro ${who}!\n${stats}\nDifensori rimasti: ${fmtUnits(r.defSurv)}\nLa flotta è rientrata (${fmtUnits(r.attSurv)}). Per conquistare servono truppe di terra.`,
        mentions
      }
    }
    return { text: `🌊 La flotta di ${tag(owner)} è stata respinta da *${dest.name}* e distrutta.\n${stats}`, mentions }
  }

  const result = battle(army.units, t.troops, fort)
  const stats = `⚔️ Attacco ${result.A} vs Difesa ${result.D}${fort ? ` (fortezza liv. ${fort})` : ''}`

  if (result.attWins) {
    seize(t, owner, result.attSurv)
    let extra = ''
    if (defender) {
      const left = owned(game, defender)
      if (!left.length) extra = `\n💀 ${tag(defender)} ha perso tutti i territori ed è eliminato.`
      else if (game.players[defender].capital === army.to) game.players[defender].capital = left[0]
    }
    return {
      text: `🏴 *${dest.name}* conquistata da ${tag(owner)} contro ${who}!\n${stats}\nSopravvissuti: ${fmtUnits(result.attSurv)}\nGli edifici hanno perso un livello.${extra}`,
      mentions
    }
  }

  t.troops = result.defSurv
  return {
    text: `🛡️ ${tag(owner)} ha fallito l'attacco a *${dest.name}* contro ${who}.\n${stats}\nL'esercito è stato distrutto. Difensori rimasti: ${fmtUnits(result.defSurv)}`,
    mentions
  }
}

const timers = new Map()
let restored = false

function dueEvents(game, now) {
  const events = []
  for (const key of Object.keys(game.territories)) {
    if (!COUNTRY_MAP[key]) continue
    const t = getTerritory(game, key)
    if (t.build && t.build.finishAt <= now) events.push({ at: t.build.finishAt, type: 'build', key })
    for (const q of t.queue) if (q.finishAt <= now) events.push({ at: q.finishAt, type: 'train', key, q })
  }
  for (const a of game.armies) if (a.arriveAt <= now) events.push({ at: a.arriveAt, type: 'army', army: a })
  return events.sort((a, b) => a.at - b.at)
}

async function settle(conn, chat) {
  const game = db.games[chat]
  if (!game) return
  const now = Date.now()
  const events = dueEvents(game, now)
  const messages = []

  for (const ev of events) {
    if (ev.type === 'build') {
      const t = getTerritory(game, ev.key)
      if (!t.build) continue
      const { type, level: lv } = t.build
      t.buildings[type] = lv
      t.build = null
      if (t.owner) messages.push({ text: `🏗️ ${tag(t.owner)}: *${BUILDINGS[type].name}* livello ${lv} completata in *${COUNTRY_MAP[ev.key].name}*.`, mentions: [t.owner] })
    } else if (ev.type === 'train') {
      const t = getTerritory(game, ev.key)
      const idx = t.queue.indexOf(ev.q)
      if (idx < 0) continue
      t.queue.splice(idx, 1)
      addUnits(t.troops, { [ev.q.unit]: ev.q.n })
      if (t.owner) messages.push({ text: `🪖 ${tag(t.owner)}: addestrati *${ev.q.n} ${UNITS[ev.q.unit].name}* in *${COUNTRY_MAP[ev.key].name}*.`, mentions: [t.owner] })
    } else if (ev.type === 'army') {
      const idx = game.armies.indexOf(ev.army)
      if (idx < 0) continue
      game.armies.splice(idx, 1)
      messages.push(resolveArmy(game, ev.army))
    }
  }

  if (events.length) saveDB()
  for (const msg of messages) {
    try { await conn.sendMessage(chat, { text: msg.text, mentions: msg.mentions }) } catch (e) { console.error('[sg] invio fallito:', e.message) }
  }
  rearm(conn, chat)
}

function rearm(conn, chat) {
  const old = timers.get(chat)
  if (old) clearTimeout(old)
  timers.delete(chat)
  const game = db.games[chat]
  if (!game) return
  const times = game.armies.map((a) => a.arriveAt)
  for (const t of Object.values(game.territories)) {
    if (t.build) times.push(t.build.finishAt)
    for (const q of t.queue || []) times.push(q.finishAt)
  }
  if (!times.length) return
  const delay = Math.min(MAX_TIMEOUT, Math.max(500, Math.min(...times) - Date.now() + 500))
  timers.set(chat, setTimeout(() => settle(conn, chat), delay))
}

function restoreAll(conn) {
  if (restored) return
  restored = true
  for (const chat of Object.keys(db.games)) settle(conn, chat)
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
let workingEndpoint = null

function endpoints() {
  const list = [
    global.browserlessUrl,
    'https://chrome.browserless.io',
    'https://production-sfo.browserless.io',
    'https://production-lon.browserless.io',
    'https://production-ams.browserless.io'
  ].filter(Boolean).map((u) => String(u).replace(/\/+$/, ''))
  const uniq = [...new Set(list)]
  if (workingEndpoint) return [workingEndpoint, ...uniq.filter((u) => u !== workingEndpoint)]
  return uniq
}

let browserlessDownUntil = 0
let browserlessDownReason = ''

async function renderHtml(html, width, height) {
  const key = global.browserless
  if (!key || typeof key !== 'string') throw new Error('global.browserless non è una stringa con la chiave API')
  if (Date.now() < browserlessDownUntil) throw new Error(browserlessDownReason)

  const errors = []
  const statuses = []
  for (const base of endpoints()) {
    try {
      const response = await axios.post(
        `${base}/screenshot?token=${key}`,
        { html, options: { type: 'jpeg', quality: 90 }, viewport: { width, height } },
        { responseType: 'arraybuffer', timeout: 40000 }
      )
      const buffer = Buffer.from(response.data)
      if (buffer.length) {
        workingEndpoint = base
        return buffer
      }
      errors.push(`${base.replace('https://', '')}: risposta vuota`)
    } catch (e) {
      const status = e?.response?.status
      statuses.push(status)
      errors.push(`${base.replace('https://', '')}: ${status || e.message}`)
    }
  }

  console.error('[sg] browserless non disponibile:\n' + errors.join('\n'))
  const all401 = statuses.length && statuses.every((x) => x === 401 || x === 403)
  browserlessDownReason = all401
    ? 'chiave Browserless non valida o scaduta (401): serve un nuovo token da browserless.io'
    : errors.join(' | ').slice(0, 300)
  browserlessDownUntil = Date.now() + 10 * 60 * 1000
  throw new Error(browserlessDownReason)
}

const MAP_W = 1600
const LON_MIN = -25
const LON_MAX = 45
const LAT_MIN = 33
const LAT_MAX = 72
const MAP_H = Math.round((MAP_W * (LAT_MAX - LAT_MIN)) / (LON_MAX - LON_MIN) / Math.cos((53 * Math.PI) / 180))
const HEAD_H = 64

const project = (lon, lat) => [
  ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * MAP_W,
  Math.max(0, Math.min(MAP_H, ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * MAP_H))
]

let world = undefined

function decodeTopology(topo) {
  const [sx, sy] = topo.transform.scale
  const [tx, ty] = topo.transform.translate
  const arcs = topo.arcs.map((arc) => {
    let x = 0
    let y = 0
    return arc.map(([dx, dy]) => {
      x += dx
      y += dy
      return [x * sx + tx, y * sy + ty]
    })
  })

  const toRing = (indexes) => {
    const pts = []
    for (const i of indexes) {
      const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]
      for (let k = pts.length ? 1 : 0; k < a.length; k++) pts.push(a[k])
    }
    let inside = false
    for (let i = 0; i < pts.length; i++) {
      const [lon, lat] = pts[i]
      if (i && Math.abs(lon - pts[i - 1][0]) > 180) return null
      if (lon >= LON_MIN - 5 && lon <= LON_MAX + 5 && lat >= LAT_MIN - 5 && lat <= LAT_MAX + 5) inside = true
    }
    if (!inside) return null
    const ring = []
    for (const [lon, lat] of pts) {
      const [x, y] = project(lon, lat)
      const last = ring[ring.length - 1]
      if (!last || Math.abs(last[0] - x) > 0.05 || Math.abs(last[1] - y) > 0.05) ring.push([x, y])
    }
    return ring.length >= 3 ? ring : null
  }

  const geomRings = (g) => {
    if (g.type === 'Polygon') return g.arcs.map(toRing).filter(Boolean)
    if (g.type === 'MultiPolygon') return g.arcs.flatMap((poly) => poly.map(toRing)).filter(Boolean)
    return []
  }

  const playable = new Set(COUNTRIES.map((c) => c[3]))
  const byIso = new Map()
  const other = []
  for (const g of topo.objects.countries.geometries) {
    let iso = Number(g.id)
    if (!Number.isFinite(iso) || iso < 0) iso = NAME_FALLBACK[g.properties?.name]
    if (iso === 10) continue
    const rings = geomRings(g)
    if (!rings.length) continue
    if (playable.has(iso)) byIso.set(iso, (byIso.get(iso) || []).concat(rings))
    else other.push(...rings)
  }
  return { byIso, other }
}

async function loadWorld() {
  if (world !== undefined) return world
  let topo = null
  try {
    if (fs.existsSync(WORLD_PATH)) topo = JSON.parse(fs.readFileSync(WORLD_PATH, 'utf-8'))
  } catch {
    topo = null
  }
  if (!topo) {
    for (const url of WORLD_URLS) {
      try {
        const res = await axios.get(url, { timeout: 20000 })
        if (res.data?.objects?.countries) {
          topo = res.data
          try { fs.writeFileSync(WORLD_PATH, JSON.stringify(topo)) } catch {}
          break
        }
      } catch (e) {
        console.error('[sg] download mappa fallito:', url, e.message)
      }
    }
  }
  try {
    world = topo ? decodeTopology(topo) : null
  } catch (e) {
    console.error('[sg] mappa non decodificabile:', e.message)
    world = null
  }
  return world
}

const FONT_ROWS = {
  A: '01110,10001,10001,11111,10001,10001,10001', B: '11110,10001,10001,11110,10001,10001,11110',
  C: '01110,10001,10000,10000,10000,10001,01110', D: '11110,10001,10001,10001,10001,10001,11110',
  E: '11111,10000,10000,11110,10000,10000,11111', F: '11111,10000,10000,11110,10000,10000,10000',
  G: '01110,10001,10000,10111,10001,10001,01111', H: '10001,10001,10001,11111,10001,10001,10001',
  I: '01110,00100,00100,00100,00100,00100,01110', J: '00111,00010,00010,00010,00010,10010,01100',
  K: '10001,10010,10100,11000,10100,10010,10001', L: '10000,10000,10000,10000,10000,10000,11111',
  M: '10001,11011,10101,10101,10001,10001,10001', N: '10001,11001,10101,10011,10001,10001,10001',
  O: '01110,10001,10001,10001,10001,10001,01110', P: '11110,10001,10001,11110,10000,10000,10000',
  Q: '01110,10001,10001,10001,10101,10010,01101', R: '11110,10001,10001,11110,10100,10010,10001',
  S: '01111,10000,10000,01110,00001,00001,11110', T: '11111,00100,00100,00100,00100,00100,00100',
  U: '10001,10001,10001,10001,10001,10001,01110', V: '10001,10001,10001,10001,10001,01010,00100',
  W: '10001,10001,10001,10101,10101,11011,10001', X: '10001,10001,01010,00100,01010,10001,10001',
  Y: '10001,10001,01010,00100,00100,00100,00100', Z: '11111,00001,00010,00100,01000,10000,11111',
  0: '01110,10001,10011,10101,11001,10001,01110', 1: '00100,01100,00100,00100,00100,00100,01110',
  2: '01110,10001,00001,00010,00100,01000,11111', 3: '11110,00001,00001,01110,00001,00001,11110',
  4: '00010,00110,01010,10010,11111,00010,00010', 5: '11111,10000,11110,00001,00001,10001,01110',
  6: '00110,01000,10000,11110,10001,10001,01110', 7: '11111,00001,00010,00100,01000,01000,01000',
  8: '01110,10001,10001,01110,10001,10001,01110', 9: '01110,10001,10001,01111,00001,00010,01100',
  '.': '00000,00000,00000,00000,00000,01100,01100', ':': '00000,01100,01100,00000,01100,01100,00000',
  '-': '00000,00000,00000,11111,00000,00000,00000', '/': '00001,00010,00010,00100,01000,01000,10000',
  '+': '00000,00100,00100,11111,00100,00100,00000', '(': '00010,00100,01000,01000,01000,00100,00010',
  ')': '01000,00100,00010,00010,00010,00100,01000', '%': '11001,11010,00010,00100,01000,01011,10011'
}

const hexRgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

class Canvas {
  constructor(w, h, bg) {
    this.w = w
    this.h = h
    this.oy = 0
    this.d = Buffer.alloc(w * h * 3)
    for (let i = 0; i < w * h; i++) {
      this.d[i * 3] = bg[0]
      this.d[i * 3 + 1] = bg[1]
      this.d[i * 3 + 2] = bg[2]
    }
  }

  set(x, y, c) {
    x = Math.round(x)
    y = Math.round(y) + this.oy
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    const i = (y * this.w + x) * 3
    this.d[i] = c[0]
    this.d[i + 1] = c[1]
    this.d[i + 2] = c[2]
  }

  rect(x, y, w, h, c) {
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) this.set(x + xx, y + yy, c)
  }

  circle(cx, cy, r, fill, border) {
    for (let y = -r - 1; y <= r + 1; y++) {
      for (let x = -r - 1; x <= r + 1; x++) {
        const dist = Math.hypot(x, y)
        if (dist <= r) this.set(cx + x, cy + y, fill)
        else if (border && dist <= r + 1.5) this.set(cx + x, cy + y, border)
      }
    }
  }

  line(x1, y1, x2, y2, c, dash = 0, thick = 1) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))))
    for (let i = 0; i <= steps; i++) {
      if (dash && Math.floor(i / dash) % 2 === 1) continue
      const x = x1 + ((x2 - x1) * i) / steps
      const y = y1 + ((y2 - y1) * i) / steps
      for (let t = 0; t < thick; t++) this.set(x, y + t, c)
    }
  }

  polygon(rings, fill, border) {
    let minY = Infinity
    let maxY = -Infinity
    for (const r of rings) for (const p of r) {
      if (p[1] < minY) minY = p[1]
      if (p[1] > maxY) maxY = p[1]
    }
    for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(MAP_H, Math.ceil(maxY)); y++) {
      const yc = y + 0.5
      const xs = []
      for (const r of rings) {
        for (let i = 0, n = r.length; i < n; i++) {
          const a = r[i]
          const b = r[(i + 1) % n]
          if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
        }
      }
      xs.sort((p, q) => p - q)
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.max(0, Math.round(xs[k])); x < Math.min(this.w, Math.round(xs[k + 1])); x++) this.set(x, y, fill)
      }
    }
    if (border) {
      for (const r of rings) for (let i = 0, n = r.length; i < n; i++) {
        const a = r[i]
        const b = r[(i + 1) % n]
        this.line(a[0], a[1], b[0], b[1], border)
      }
    }
  }

  text(str, x, y, scale, color, outline) {
    const clean = String(str ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9.:\-/+()%]/g, ' ')
    const draw = (ox, oy, col) => {
      let cx = x + ox
      for (const ch of clean) {
        const rows = FONT_ROWS[ch]
        if (rows) {
          rows.split(',').forEach((row, ry) => {
            for (let rx = 0; rx < 5; rx++) {
              if (row[rx] === '1') this.rect(cx + rx * scale, y + oy + ry * scale, scale, scale, col)
            }
          })
        }
        cx += 6 * scale
      }
    }
    if (outline) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) draw(ox, oy, outline)
    draw(0, 0, color)
    return clean.length * 6 * scale
  }

  png() {
    const stride = this.w * 3
    const raw = Buffer.alloc((stride + 1) * this.h)
    for (let y = 0; y < this.h; y++) {
      raw[y * (stride + 1)] = 0
      this.d.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
    }
    const ihdr = Buffer.alloc(13)
    ihdr.writeUInt32BE(this.w, 0)
    ihdr.writeUInt32BE(this.h, 4)
    ihdr[8] = 8
    ihdr[9] = 2
    return Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      pngChunk('IHDR', ihdr),
      pngChunk('IDAT', zlib.deflateSync(raw, { level: 6 })),
      pngChunk('IEND', Buffer.alloc(0))
    ])
  }
}

function cardHtml({ title, sub, rows }) {
  const body = rows.map(([k, v]) => `<div class="row"><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></div>`).join('')
  return `<html><head><meta charset="utf-8"/><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 800px; background: #121418; font-family: 'Segoe UI', Arial, sans-serif; color: #fff; }
    .wrap { padding: 36px 44px; background: linear-gradient(135deg, #1b2028, #0e1014); min-height: 100%; }
    .tag { display: inline-block; padding: 6px 14px; border-radius: 14px; background: rgba(201,162,39,0.18); color: #c9a227; font-size: 13px; font-weight: 700; letter-spacing: 1px; }
    h1 { margin-top: 14px; font-size: 38px; }
    .sub { margin-top: 6px; color: #9aa3ad; font-size: 16px; }
    .rows { margin-top: 22px; }
    .row { display: flex; justify-content: space-between; padding: 11px 0; border-bottom: 1px solid rgba(255,255,255,0.08); font-size: 20px; }
    .k { color: #b9c0c8; }
    .v { font-weight: 700; text-align: right; max-width: 480px; }
    .foot { margin-top: 20px; color: #6f7882; font-size: 13px; font-weight: 600; }
  </style></head><body><div class="wrap">
    <span class="tag">SUPREMACY 888</span>
    <h1>${esc(title)}</h1>
    <div class="sub">${esc(sub || '')}</div>
    <div class="rows">${body}</div>
    <div class="foot">888 BOT</div>
  </div></body></html>`
}

async function sendCard(conn, m, card, mentions = []) {
  let reason = ''
  try {
    const buffer = await renderHtml(cardHtml(card), 800, Math.min(1600, 250 + card.rows.length * 50))
    return conn.sendMessage(m.chat, { image: buffer, caption: `🎖️ ${card.title}` }, { quoted: m })
  } catch (e) {
    reason = e?.message || String(e)
  }
  const text = `🎖️ *${card.title}*${card.sub ? `\n_${card.sub}_` : ''}\n\n` + card.rows.map(([k, v]) => `• ${k}: *${v}*`).join('\n') + `\n\n⚠️ _Immagine non disponibile: ${reason.slice(0, 160)}_`
  return conn.sendMessage(m.chat, { text, mentions }, { quoted: m })
}

function playerColor(game, jid) {
  const p = game.players[jid]
  if (p && p.ci === undefined) p.ci = Object.keys(game.players).indexOf(jid)
  return PALETTE[(((p?.ci ?? hashString(jid)) % PALETTE.length) + PALETTE.length) % PALETTE.length]
}

async function displayName(conn, jid) {
  try {
    const n = await conn.getName?.(jid)
    if (n && typeof n === 'string' && !n.includes('@')) return n
  } catch {}
  return `+${String(jid).split('@')[0]}`
}

const SHORT = { 'Macedonia del Nord': 'Macedonia' }
const FREE_GREENS = ['#3f9e6b', '#4aa873', '#379067']

function drawLabel(cv, placed, name, x, y, fg, outline) {
  const label = SHORT[name] || name
  const sc = 2
  const w = label.length * 6 * sc
  const h = 7 * sc
  const spots = [[-w / 2, 9], [-w / 2, -h - 9], [11, -h / 2], [-w - 11, -h / 2], [-w / 2, 24], [-w / 2, -h - 24], [14, 8], [-w - 14, -h - 8]]
  for (const [ox, oy] of spots) {
    const rx = x + ox
    const ry = y + oy
    if (rx < 4 || rx + w > MAP_W - 4 || ry < 4 || ry + h > MAP_H - 4) continue
    if (placed.some((r) => rx < r[0] + r[2] + 4 && rx + w + 4 > r[0] && ry < r[1] + r[3] + 3 && ry + h + 3 > r[1])) continue
    placed.push([rx, ry, w, h])
    cv.text(label, rx, ry, sc, fg, outline)
    return
  }
}

async function buildMapImage(conn, game) {
  const w = await loadWorld()
  const activePlayers = Object.keys(game.players).filter((id) => owned(game, id).length)
  const colorOf = {}
  for (const id of activePlayers) colorOf[id] = hexRgb(playerColor(game, id))

  const names = {}
  for (const id of activePlayers) names[id] = await displayName(conn, id)

  const legendRows = Math.max(1, Math.ceil(activePlayers.length / 4))
  const footH = 56 + legendRows * 34
  const cv = new Canvas(MAP_W, HEAD_H + MAP_H + footH, hexRgb('#0b1520'))

  const taken = COUNTRIES.filter((c) => game.territories[norm(c[0])]?.owner).length
  cv.rect(0, 0, MAP_W, HEAD_H, hexRgb('#121821'))
  cv.rect(0, HEAD_H - 3, MAP_W, 3, hexRgb('#c9a227'))
  cv.text('SUPREMACY 888 - MAPPA', 28, 20, 3, [255, 255, 255])
  const right = `${taken}/${COUNTRIES.length} PAESI OCCUPATI`
  cv.text(right, MAP_W - 28 - right.length * 18, 20, 3, hexRgb('#c9a227'))

  cv.oy = HEAD_H
  for (let y = 0; y < MAP_H; y++) {
    const f = y / MAP_H
    cv.rect(0, y, MAP_W, 1, [Math.round(10 + 8 * f), Math.round(28 + 30 * f), Math.round(46 + 40 * f)])
  }

  const grid = [24, 54, 78]
  for (let lon = -20; lon <= 40; lon += 10) {
    const [gx] = project(lon, 0)
    cv.line(gx, 0, gx, MAP_H, grid, 6)
  }
  for (let lat = 40; lat <= 70; lat += 10) {
    const [, gy] = project(0, lat)
    cv.line(0, gy, MAP_W, gy, grid, 6)
  }

  const border = hexRgb('#0e1a24')
  if (w) {
    cv.polygon(w.other, hexRgb('#39424f'), hexRgb('#242c37'))
    for (const c of COUNTRIES) {
      const rings = w.byIso.get(c[3])
      if (!rings) continue
      const t = game.territories[norm(c[0])]
      const free = hexRgb(FREE_GREENS[hashString(c[0]) % FREE_GREENS.length])
      cv.polygon(rings, t?.owner ? colorOf[t.owner] || [136, 136, 136] : free, border)
    }
  }

  for (const a of game.armies) {
    const from = COUNTRY_MAP[a.from]
    const to = COUNTRY_MAP[a.to]
    if (!from || !to) continue
    const [x1, y1] = project(from.lon, from.lat)
    const [x2, y2] = project(to.lon, to.lat)
    const col = colorOf[a.owner] || [255, 255, 255]
    cv.line(x1, y1, x2, y2, col, 7, 3)
    cv.circle(x2, y2, 6, col, [255, 255, 255])
  }

  for (const c of COUNTRIES) {
    const [x, y] = project(c[2], c[1])
    const t = game.territories[norm(c[0])]
    if (t?.owner) cv.circle(x, y, 5, colorOf[t.owner] || [255, 255, 255], [255, 255, 255])
    else cv.circle(x, y, 3, [235, 250, 240], [11, 21, 32])
  }

  const placed = []
  for (const c of COUNTRIES) {
    const [x, y] = project(c[2], c[1])
    drawLabel(cv, placed, c[0], x, y, [255, 255, 255], [11, 15, 20])
  }

  cv.oy = HEAD_H + MAP_H
  cv.rect(0, 0, MAP_W, footH, hexRgb('#121821'))
  let kx = 28
  for (const [label, col] of [['LIBERO', '#3f9e6b'], ['OCCUPATO', '#e63946'], ['NON GIOCABILE', '#39424f']]) {
    cv.rect(kx, 12, 16, 16, hexRgb(col))
    kx += 26 + cv.text(label, kx + 26, 14, 2, [195, 203, 211]) + 24
  }
  cv.line(kx, 20, kx + 40, 20, [255, 255, 255], 7, 3)
  cv.text('ESERCITO IN MARCIA', kx + 52, 14, 2, [195, 203, 211])

  if (!activePlayers.length) cv.text('NESSUN GIOCATORE: USA .SG SCEGLI', 28, 56, 2, [141, 151, 161])
  activePlayers.forEach((id, i) => {
    const x = 28 + (i % 4) * 392
    const y = 52 + Math.floor(i / 4) * 34
    cv.circle(x + 8, y + 9, 8, colorOf[id], [255, 255, 255])
    const label = `${String(names[id]).slice(0, 14)} ${owned(game, id).length}`
    cv.text(label, x + 26, y + 2, 2, [255, 255, 255])
  })

  return { buffer: cv.png(), taken, hasShapes: Boolean(w), activePlayers }
}

const THEMES = { impero: '#6b5a1f', terra: '#3d5a35', aria: '#35557a', mare: '#1f4c66', edificio: '#5e4a35', militare: '#6a2b2b' }
const WHITE = [233, 238, 243]
const GOLD = [201, 162, 39]

const FLAG_STRIPES = {
  irlanda: ['v', ['#169b62', '#ffffff', '#ff883e']],
  francia: ['v', ['#0055a4', '#ffffff', '#ef4135']],
  spagna: ['h', ['#aa151b', '#f1bf00', '#aa151b'], [1, 2, 1]],
  portogallo: ['v', ['#006600', '#ff0000'], [2, 3]],
  italia: ['v', ['#009246', '#ffffff', '#ce2b37']],
  germania: ['h', ['#000000', '#dd0000', '#ffce00']],
  belgio: ['v', ['#000000', '#fae042', '#ed2939']],
  paesibassi: ['h', ['#ae1c28', '#ffffff', '#21468b']],
  lussemburgo: ['h', ['#ed2939', '#ffffff', '#00a1de']],
  austria: ['h', ['#ed2939', '#ffffff', '#ed2939']],
  ungheria: ['h', ['#ce2939', '#ffffff', '#477050']],
  slovacchia: ['h', ['#ffffff', '#0b4ea2', '#ee1c25']],
  polonia: ['h', ['#ffffff', '#dc143c']],
  estonia: ['h', ['#0072ce', '#000000', '#ffffff']],
  lettonia: ['h', ['#9e3039', '#ffffff', '#9e3039'], [2, 1, 2]],
  lituania: ['h', ['#fdb913', '#006a44', '#c1272d']],
  bielorussia: ['h', ['#c8313e', '#4aa657'], [2, 1]],
  ucraina: ['h', ['#0057b7', '#ffd700']],
  moldavia: ['v', ['#0046ae', '#ffd200', '#cc092f']],
  romania: ['v', ['#002b7f', '#fcd116', '#ce1126']],
  bulgaria: ['h', ['#ffffff', '#00966e', '#d62612']],
  serbia: ['h', ['#c6363c', '#0c4076', '#ffffff']],
  croazia: ['h', ['#ff0000', '#ffffff', '#171796']],
  slovenia: ['h', ['#ffffff', '#005da4', '#ed1c24']],
  russia: ['h', ['#ffffff', '#0039a6', '#d52b1e']]
}

const FLAG_NORDIC = {
  danimarca: ['#c8102e', '#ffffff', null],
  norvegia: ['#ba0c2f', '#ffffff', '#00205b'],
  svezia: ['#006aa7', '#fecc00', null],
  finlandia: ['#ffffff', '#003580', null],
  islanda: ['#02529c', '#ffffff', '#dc1e35']
}

function paintFlag(f, key, w, h) {
  const col = hexRgb
  const poly = (pts, c) => f.polygon([pts], c)
  const star = (cx, cy, ro, ri, c) => {
    const pts = []
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? ri : ro
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
    }
    poly(pts, c)
  }
  const S = FLAG_STRIPES[key]
  const N = FLAG_NORDIC[key]

  if (S) {
    const [dir, cols, wts] = S
    const weights = wts || cols.map(() => 1)
    const tot = weights.reduce((a, b) => a + b, 0)
    let acc = 0
    cols.forEach((c, i) => {
      const a = Math.round((acc / tot) * (dir === 'h' ? h : w))
      acc += weights[i]
      const b = Math.round((acc / tot) * (dir === 'h' ? h : w))
      if (dir === 'h') f.rect(0, a, w, b - a, col(c))
      else f.rect(a, 0, b - a, h, col(c))
    })
    if (key === 'portogallo') f.circle(Math.round(w * 0.4), Math.round(h / 2), Math.round(h * 0.18), col('#ffe000'), col('#ff0000'))
    if (key === 'bielorussia') f.rect(0, 0, Math.round(w * 0.1), h, col('#ffffff'))
  } else if (N) {
    const [bg, cross, inner] = N
    f.rect(0, 0, w, h, col(bg))
    const cx = Math.round(w * 0.36)
    const t = Math.round(h * (inner ? 0.28 : 0.2))
    f.rect(cx - t / 2, 0, t, h, col(cross))
    f.rect(0, Math.round(h / 2 - t / 2), w, t, col(cross))
    if (inner) {
      const t2 = Math.round(h * 0.14)
      f.rect(cx - t2 / 2, 0, t2, h, col(inner))
      f.rect(0, Math.round(h / 2 - t2 / 2), w, t2, col(inner))
    }
  } else if (key === 'regnounito') {
    f.rect(0, 0, w, h, col('#012169'))
    const t = Math.round(h * 0.26)
    const t2 = Math.round(h * 0.1)
    poly([[0, 0], [t, 0], [w, h], [w - t, h]], col('#ffffff'))
    poly([[w, 0], [w - t, 0], [0, h], [t, h]], col('#ffffff'))
    poly([[0, 0], [t2, 0], [w, h], [w - t2, h]], col('#c8102e'))
    poly([[w, 0], [w - t2, 0], [0, h], [t2, h]], col('#c8102e'))
    f.rect(Math.round(w / 2 - h * 0.17), 0, Math.round(h * 0.34), h, col('#ffffff'))
    f.rect(0, Math.round(h / 2 - h * 0.17), w, Math.round(h * 0.34), col('#ffffff'))
    f.rect(Math.round(w / 2 - h * 0.1), 0, Math.round(h * 0.2), h, col('#c8102e'))
    f.rect(0, Math.round(h / 2 - h * 0.1), w, Math.round(h * 0.2), col('#c8102e'))
  } else if (key === 'svizzera') {
    f.rect(0, 0, w, h, col('#da291c'))
    f.rect(Math.round(w / 2 - h * 0.1), Math.round(h * 0.2), Math.round(h * 0.2), Math.round(h * 0.6), col('#ffffff'))
    f.rect(Math.round(w / 2 - h * 0.3), Math.round(h / 2 - h * 0.1), Math.round(h * 0.6), Math.round(h * 0.2), col('#ffffff'))
  } else if (key === 'cechia') {
    f.rect(0, 0, w, h / 2, col('#ffffff'))
    f.rect(0, Math.round(h / 2), w, Math.round(h / 2), col('#d7141a'))
    poly([[0, 0], [w * 0.5, h / 2], [0, h]], col('#11457e'))
  } else if (key === 'bosnia') {
    f.rect(0, 0, w, h, col('#002395'))
    poly([[w * 0.28, 0], [w * 0.74, 0], [w * 0.74, h]], col('#fecb00'))
    for (let i = 0; i < 6; i++) star(w * (0.3 + i * 0.075), h * (0.06 + i * 0.16), 5, 2, col('#ffffff'))
  } else if (key === 'montenegro') {
    f.rect(0, 0, w, h, col('#d3ae3b'))
    const b = Math.round(h * 0.06)
    f.rect(b, b, w - 2 * b, h - 2 * b, col('#c40308'))
    f.circle(Math.round(w / 2), Math.round(h / 2), Math.round(h * 0.16), col('#d3ae3b'))
  } else if (key === 'macedoniadelnord') {
    f.rect(0, 0, w, h, col('#d20000'))
    const cx = w / 2
    const cy = h / 2
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4
      poly([[cx, cy], [cx + w * Math.cos(a - 0.1), cy + w * Math.sin(a - 0.1)], [cx + w * Math.cos(a + 0.1), cy + w * Math.sin(a + 0.1)]], col('#ffe600'))
    }
    f.circle(Math.round(cx), Math.round(cy), Math.round(h * 0.16), col('#ffe600'), col('#d20000'))
  } else if (key === 'albania') {
    f.rect(0, 0, w, h, col('#e41e20'))
    poly([[w * 0.28, h * 0.28], [w * 0.5, h * 0.4], [w * 0.72, h * 0.28], [w * 0.62, h * 0.55], [w * 0.5, h * 0.8], [w * 0.38, h * 0.55]], col('#000000'))
    f.circle(Math.round(w * 0.4), Math.round(h * 0.28), Math.round(h * 0.07), col('#000000'))
    f.circle(Math.round(w * 0.6), Math.round(h * 0.28), Math.round(h * 0.07), col('#000000'))
  } else if (key === 'grecia') {
    for (let i = 0; i < 9; i++) f.rect(0, Math.round((i * h) / 9), w, Math.ceil(h / 9), col(i % 2 ? '#ffffff' : '#0d5eaf'))
    const c = Math.round((h * 5) / 9)
    f.rect(0, 0, c, c, col('#0d5eaf'))
    f.rect(Math.round(c / 2 - c * 0.1), 0, Math.round(c * 0.2), c, col('#ffffff'))
    f.rect(0, Math.round(c / 2 - c * 0.1), c, Math.round(c * 0.2), col('#ffffff'))
  } else if (key === 'turchia') {
    f.rect(0, 0, w, h, col('#e30a17'))
    f.circle(Math.round(w * 0.38), Math.round(h / 2), Math.round(h * 0.25), col('#ffffff'))
    f.circle(Math.round(w * 0.43), Math.round(h / 2), Math.round(h * 0.2), col('#e30a17'))
    star(w * 0.58, h / 2, h * 0.12, h * 0.05, col('#ffffff'))
  } else {
    f.rect(0, 0, w, h, col('#39424f'))
    star(w / 2, h / 2, h * 0.3, h * 0.12, col('#c9a227'))
  }
}

function drawFlag(cv, key, x, y, w, h) {
  const f = new Canvas(w, h, [255, 255, 255])
  paintFlag(f, key, w, h)
  cv.rect(x - 4, y - 4, w + 8, h + 8, [255, 255, 255])
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const i = (yy * w + xx) * 3
      cv.set(x + xx, y + yy, [f.d[i], f.d[i + 1], f.d[i + 2]])
    }
  }
}

function drawIcon(cv, key, cx, cy, bg, flag) {
  const W = WHITE
  const poly = (pts, col) => cv.polygon([pts], col)
  const wheel = (x, y, r) => { cv.circle(x, y, r, W, GOLD); cv.circle(x, y, Math.round(r / 2), bg) }
  const ships = { cacciatorpediniere: 1, incrociatore: 2, corazzata: 3 }

  if (key === 'impero' && flag) {
    drawFlag(cv, flag, cx - 115, cy - 75, 230, 150)
  } else if (key === 'fanteria') {
    cv.circle(cx, cy - 58, 16, W)
    cv.rect(cx - 20, cy - 84, 40, 12, W)
    cv.rect(cx - 22, cy - 38, 44, 70, W)
    cv.rect(cx - 22, cy + 32, 18, 52, W)
    cv.rect(cx + 4, cy + 32, 18, 52, W)
    cv.line(cx + 30, cy - 70, cx + 30, cy + 40, GOLD, 0, 6)
  } else if (key === 'cavalleria') {
    cv.rect(cx - 60, cy - 20, 100, 40, W)
    cv.rect(cx + 28, cy - 62, 22, 50, W)
    cv.rect(cx + 28, cy - 74, 46, 22, W)
    for (const dx of [-56, -32, 14, 34]) cv.rect(cx + dx, cy + 20, 12, 58, W)
    cv.line(cx - 60, cy - 14, cx - 86, cy + 32, GOLD, 0, 6)
  } else if (key === 'artiglieria') {
    wheel(cx - 20, cy + 34, 38)
    cv.line(cx - 20, cy + 14, cx + 90, cy - 40, W, 0, 16)
    cv.rect(cx - 70, cy + 10, 70, 10, W)
  } else if (key === 'carroarmato') {
    cv.rect(cx - 95, cy + 10, 190, 42, W)
    cv.rect(cx - 75, cy - 20, 150, 34, W)
    cv.rect(cx - 32, cy - 54, 74, 36, W)
    cv.line(cx + 42, cy - 38, cx + 130, cy - 38, GOLD, 0, 9)
    for (let dx = -66; dx <= 66; dx += 33) cv.circle(cx + dx, cy + 31, 12, bg)
  } else if (key === 'autoblindo') {
    cv.rect(cx - 85, cy - 20, 170, 46, W)
    cv.rect(cx - 34, cy - 52, 76, 34, W)
    cv.line(cx + 42, cy - 36, cx + 100, cy - 36, GOLD, 0, 7)
    wheel(cx - 55, cy + 30, 22)
    wheel(cx + 55, cy + 30, 22)
  } else if (key === 'caccia') {
    poly([[cx - 100, cy], [cx + 80, cy - 8], [cx + 105, cy], [cx + 80, cy + 8]], W)
    poly([[cx - 10, cy], [cx - 55, cy - 75], [cx - 32, cy - 75], [cx + 35, cy]], W)
    poly([[cx - 10, cy], [cx - 55, cy + 75], [cx - 32, cy + 75], [cx + 35, cy]], W)
    poly([[cx - 100, cy], [cx - 120, cy - 34], [cx - 98, cy - 34], [cx - 62, cy]], GOLD)
  } else if (key === 'bombardiere') {
    cv.rect(cx - 105, cy - 11, 205, 22, W)
    cv.circle(cx + 100, cy, 11, W)
    cv.rect(cx - 25, cy - 85, 42, 170, W)
    cv.rect(cx - 105, cy - 38, 22, 76, GOLD)
  } else if (key === 'sottomarino') {
    cv.rect(cx - 90, cy - 18, 180, 36, W)
    cv.circle(cx - 90, cy, 18, W)
    cv.circle(cx + 90, cy, 18, W)
    cv.rect(cx - 20, cy - 46, 42, 30, W)
    cv.rect(cx + 8, cy - 66, 6, 22, W)
    cv.rect(cx - 122, cy - 22, 8, 44, GOLD)
    cv.line(cx - 120, cy + 52, cx + 120, cy + 52, [90, 160, 200], 8, 4)
  } else if (ships[key]) {
    poly([[cx - 115, cy], [cx + 115, cy], [cx + 82, cy + 38], [cx - 82, cy + 38]], W)
    for (let i = 0; i < ships[key]; i++) {
      cv.rect(cx - 85 + i * 56, cy - 26, 42, 26, W)
      cv.rect(cx - 68 + i * 56, cy - 56, 6, 30, GOLD)
    }
    cv.line(cx + 70, cy - 12, cx + 120, cy - 12, GOLD, 0, 6)
    cv.line(cx - 130, cy + 54, cx + 130, cy + 54, [90, 160, 200], 8, 4)
  } else if (key === 'caserma') {
    cv.rect(cx - 80, cy - 10, 160, 72, W)
    poly([[cx - 96, cy - 10], [cx + 96, cy - 10], [cx, cy - 60]], GOLD)
    cv.rect(cx - 14, cy + 22, 28, 40, bg)
    cv.rect(cx - 2, cy - 104, 4, 44, W)
    cv.rect(cx + 2, cy - 104, 30, 18, GOLD)
  } else if (key === 'officina') {
    cv.rect(cx - 90, cy - 10, 180, 72, W)
    for (let i = 0; i < 3; i++) poly([[cx - 90 + i * 60, cy - 10], [cx - 90 + i * 60, cy - 42], [cx - 30 + i * 60, cy - 10]], W)
    cv.rect(cx + 62, cy - 76, 18, 66, W)
    cv.circle(cx, cy + 28, 18, bg, GOLD)
  } else if (key === 'aeroporto') {
    poly([[cx - 115, cy + 62], [cx + 115, cy + 62], [cx + 80, cy + 20], [cx - 80, cy + 20]], [120, 130, 140])
    cv.line(cx - 70, cy + 41, cx + 70, cy + 41, W, 12, 4)
    cv.rect(cx - 8, cy - 70, 16, 90, W)
    cv.rect(cx - 32, cy - 94, 64, 26, GOLD)
  } else if (key === 'cantiere') {
    cv.rect(cx - 100, cy + 40, 200, 22, W)
    cv.rect(cx - 56, cy - 84, 14, 124, W)
    cv.rect(cx - 56, cy - 84, 140, 12, W)
    cv.line(cx + 74, cy - 72, cx + 74, cy - 8, GOLD, 0, 3)
    cv.rect(cx + 64, cy - 8, 20, 14, GOLD)
  } else if (key === 'industria') {
    cv.rect(cx - 90, cy - 10, 180, 72, W)
    cv.rect(cx - 62, cy - 72, 20, 62, W)
    cv.rect(cx - 22, cy - 52, 20, 42, W)
    for (let i = 0; i < 4; i++) cv.rect(cx - 72 + i * 40, cy + 12, 22, 22, bg)
    cv.circle(cx - 52, cy - 88, 11, [150, 160, 170])
    cv.circle(cx - 36, cy - 104, 9, [130, 140, 150])
  } else if (key === 'fortezza') {
    cv.rect(cx - 80, cy - 20, 160, 82, W)
    for (let i = 0; i < 5; i++) cv.rect(cx - 80 + i * 36, cy - 40, 24, 20, W)
    cv.rect(cx - 104, cy - 54, 32, 116, W)
    cv.rect(cx + 72, cy - 54, 32, 116, W)
    for (const tx of [cx - 104, cx + 72]) for (let i = 0; i < 3; i++) cv.rect(tx + i * 12, cy - 68, 8, 14, W)
    cv.rect(cx - 18, cy + 22, 36, 40, bg)
  } else if (key === 'militare') {
    cv.line(cx - 60, cy - 60, cx + 60, cy + 60, W, 0, 10)
    cv.line(cx + 60, cy - 60, cx - 60, cy + 60, W, 0, 10)
    cv.circle(cx, cy, 14, GOLD)
  } else {
    const pts = []
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 24 : 54
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
    }
    poly(pts, GOLD)
  }
}

function slideCanvas({ key, flag, theme, title, sub }) {
  const W = 800
  const H = 480
  const cv = new Canvas(W, H, hexRgb('#121418'))
  const base = hexRgb(THEMES[theme] || '#243042')
  for (let y = 0; y < 300; y++) {
    const f = 1 - 0.55 * (y / 300)
    cv.rect(0, y, W, 1, [Math.round(base[0] * f), Math.round(base[1] * f), Math.round(base[2] * f)])
  }
  const bg = base.map((v) => Math.round(v * 0.7))
  cv.rect(0, 0, W, 8, GOLD)
  drawIcon(cv, key, 400, 150, bg, flag)
  cv.text(String(title).slice(0, 25), 30, 328, 5, WHITE)
  cv.text(String(sub || '').slice(0, 42), 30, 392, 3, hexRgb('#9aa3ad'))
  cv.rect(30, 436, 120, 4, GOLD)
  return cv.png()
}

const UNIT_EMOJI = {}
const BUILD_EMOJI = {}

function buildStatusSlides(game, jid, player, capKey, p) {
  const keys = owned(game, jid)
  const res = resView(player)
  const slides = [{
    key: 'impero', flag: capKey, theme: 'impero', title: COUNTRY_MAP[capKey].name, sub: `Capitale · ${keys.length} ${keys.length === 1 ? 'territorio' : 'territori'}`,
    lines: [...RES.map((r) => [`${RES_EMOJI[r]} ${r}`, res[r]]), ['⏩ Velocità', `${game.speed} h/min`]]
  }]

  const totals = {}
  const where = {}
  const builds = {}
  for (const k of keys) {
    const t = getTerritory(game, k)
    for (const [u, n] of Object.entries(t.troops)) {
      totals[u] = (totals[u] || 0) + n
      ;(where[u] ||= []).push(`${COUNTRY_MAP[k].name} ${n}`)
    }
    for (const [b, l] of Object.entries(t.buildings)) (builds[b] ||= []).push(`${COUNTRY_MAP[k].name} liv.${l}`)
  }

  for (const [u, n] of Object.entries(totals)) {
    const d = UNITS[u]
    slides.push({
      key: u, theme: d.branch, title: `${d.name} x${n}`, sub: `Truppe di ${d.branch}`,
      lines: [['⚔️ Attacco', d.att], ['🛡️ Difesa', d.dif], ['🚶 Velocità', `${d.vel} km/h`], ['📍 Dove', where[u].slice(0, 2).join(', ')]]
    })
  }

  for (const [b, list] of Object.entries(builds)) {
    slides.push({
      key: b, theme: 'edificio', title: BUILDINGS[b].name, sub: BUILDINGS[b].info.slice(0, 42),
      lines: [['📍 Dove', list.slice(0, 2).join(', ')], ['⏱️ Tempo base', `${BUILDINGS[b].hours}h`]]
    })
  }

  const training = keys.reduce((s, k) => s + getTerritory(game, k).queue.reduce((a, q) => a + q.n, 0), 0)
  const marching = game.armies.filter((a) => a.owner === jid).length
  const wars = game.wars.filter((x) => x.includes(jid)).length
  const allies = game.alliances.filter((x) => x.includes(jid)).length
  const last = {
    key: 'militare', theme: 'militare', title: 'Situazione militare', sub: 'Eserciti e diplomazia',
    lines: [['🪖 In addestramento', training], ['🚩 Eserciti in marcia', marching], ['⚔️ Guerre', wars], ['🤝 Alleanze', allies]]
  }
  const all = [...slides.slice(0, 9), last]
  const capTroops = getTerritory(game, capKey).troops
  for (const sl of all) {
    if (sl.key === 'impero') sl.buttons = [qr('🔄 Aggiorna', `${p}sg stato`), qr('🗺️ Mappa', `${p}sg paesi`)]
    else if (sl.key === 'militare') sl.buttons = [qr('🚩 Eserciti', `${p}sg eserciti`), qr('🏆 Classifica', `${p}sg classifica`)]
    else if (UNITS[sl.key]) {
      sl.buttons = [
        qr('➕ Recluta 10', `${p}sg recluta ${sl.key} 10`),
        capTroops[sl.key] ? qr('🚩 Muovi', `${p}sg muovi ${sl.key} ${capTroops[sl.key]}`) : qr('🪖 Altre unità', `${p}sg recluta`)
      ]
    } else sl.buttons = [qr('⬆️ Migliora', `${p}sg costruisci ${sl.key}`), qr('🏗️ Altri edifici', `${p}sg costruisci`)]
  }
  return all
}

const USE_NATIVE_CAROUSEL = true

const withTimeout = (promise, ms) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))])

const BIZ_NODES = [{
  tag: 'biz',
  attrs: {},
  content: [{
    tag: 'interactive',
    attrs: { type: 'native_flow', v: '1' },
    content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }]
  }]
}]

const qr = (text, id) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: text, id }) })
const selectBtn = (title, sections) => ({ name: 'single_select', buttonParamsJson: JSON.stringify({ title, sections }) })

const chunk = (arr, n) => {
  const out = []
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n))
  return out
}

const pnCache = new Map()
const pnOf = (v) => {
  const x = String(v || '')
  return x.endsWith('@s.whatsapp.net') ? x.split('@')[0].split(':')[0] : null
}

async function realNumber(conn, chat, jid) {
  const id = String(jid || '')
  const user = id.split('@')[0].split(':')[0]
  if (!id.endsWith('@lid')) return user
  if (pnCache.has(id)) return pnCache.get(id)
  let num = null
  try { num = pnOf(await conn.signalRepository?.lidMapping?.getPNForLID?.(id)) } catch {}
  if (!num) {
    try {
      const meta = await conn.groupMetadata(chat)
      const part = (meta.participants || []).find((x) => x.id === id || x.lid === id)
      num = pnOf(part?.phoneNumber) || pnOf(part?.jid) || pnOf(part?.pn)
    } catch {}
  }
  if (!num) num = pnOf(conn.contacts?.[id]?.phoneNumber) || pnOf(conn.contacts?.[id]?.jid)
  if (num) pnCache.set(id, num)
  return num || user
}

async function relayNative(conn, m, build) {
  const mod = await import('@whiskeysockets/baileys')
  const B = mod.proto ? mod : mod.default
  const IM = B.proto.Message.InteractiveMessage
  const interactiveMessage = await build(B, IM)
  const msg = B.generateWAMessageFromContent(m.chat, {
    viewOnceMessage: {
      message: {
        messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
        interactiveMessage
      }
    }
  }, { quoted: m })
  await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id, additionalNodes: BIZ_NODES })
}

async function sendButtons(conn, m, text, buttons, fallbackText) {
  try {
    await withTimeout(relayNative(conn, m, async (B, IM) => IM.create({
      body: IM.Body.create({ text }),
      footer: IM.Footer.create({ text: '888 BOT' }),
      nativeFlowMessage: IM.NativeFlowMessage.create({ buttons })
    })), 30000)
    return true
  } catch (e) {
    console.error('[sg] pulsanti falliti:', e.message)
    await conn.sendMessage(m.chat, { text: fallbackText || text }, { quoted: m })
    return false
  }
}

async function sendCarousel(conn, m, items, intro) {
  const chat = m.chat
  if (USE_NATIVE_CAROUSEL) {
    try {
      await withTimeout(relayNative(conn, m, async (B, IM) => {
        const cards = await Promise.all(items.map(async (it) => {
          const media = await B.prepareWAMessageMedia({ image: it.buffer }, { upload: conn.waUploadToServer })
          return {
            body: IM.Body.create({ text: it.body }),
            footer: IM.Footer.create({ text: '888 BOT' }),
            header: IM.Header.create({ hasMediaAttachment: true, imageMessage: media.imageMessage }),
            nativeFlowMessage: IM.NativeFlowMessage.create({ buttons: it.buttons || [] })
          }
        }))
        return IM.create({
          body: IM.Body.create({ text: intro }),
          footer: IM.Footer.create({ text: '888 BOT' }),
          carouselMessage: IM.CarouselMessage.create({ cards, messageVersion: 1 })
        })
      }), 45000)
      return
    } catch (e) {
      console.error('[sg] carosello nativo fallito, uso le immagini singole:', e.message)
    }
  }
  await conn.sendMessage(chat, { text: intro }, { quoted: m })
  for (const it of items) {
    try { await conn.sendMessage(chat, { image: it.buffer, caption: it.body }) } catch (e) { console.error('[sg] invio slide fallito:', e.message) }
  }
}

function pickCountrySections(game, p) {
  const free = COUNTRIES.filter((c) => !game.territories[norm(c[0])]?.owner)
  return chunk(free, 10).map((list, i) => ({
    title: `Paesi liberi ${i + 1}`,
    rows: list.map(([name]) => ({
      header: '',
      title: name,
      description: COUNTRY_MAP[norm(name)].landlocked ? 'Senza sbocco sul mare' : 'Con sbocco sul mare',
      id: `${p}sg scegli ${name}`
    }))
  }))
}

function unitSections(game, capKey, p) {
  const cap = getTerritory(game, capKey)
  const byBranch = {}
  for (const [k, u] of Object.entries(UNITS)) {
    if (u.req && level(cap, u.req[0]) < u.req[1]) continue
    ;(byBranch[u.branch] ||= []).push({
      header: '',
      title: u.name,
      description: `⚔️${u.att} 🛡️${u.dif} · ${fmtRes(u.cost)}`.slice(0, 72),
      id: `${p}sg recluta ${k} 10`
    })
  }
  return Object.entries(byBranch).map(([b, rows]) => ({ title: `Unità di ${b}`, rows }))
}

function buildingSections(game, capKey, p) {
  const cap = getTerritory(game, capKey)
  const rows = []
  for (const [k, b] of Object.entries(BUILDINGS)) {
    const next = level(cap, k) + 1
    if (next > MAX_LEVEL) continue
    if (k === 'cantiere' && COUNTRY_MAP[capKey].landlocked) continue
    const cost = Object.fromEntries(Object.entries(b.cost).map(([r, v]) => [r, v * next]))
    rows.push({ header: '', title: b.name, description: `Liv. ${next} · ${fmtRes(cost)}`.slice(0, 72), id: `${p}sg costruisci ${k}` })
  }
  return rows.length ? [{ title: 'Edifici', rows }] : []
}

function moveSections(game, jid, capKey, unitsPart, p) {
  const from = COUNTRY_MAP[capKey]
  const list = COUNTRIES
    .filter((c) => game.territories[norm(c[0])]?.owner !== jid)
    .map((c) => ({ name: c[0], key: norm(c[0]), km: Math.round(distanceKm(from, COUNTRY_MAP[norm(c[0])])) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 20)
  return chunk(list, 10).map((part, i) => ({
    title: i === 0 ? 'Più vicini' : 'Più lontani',
    rows: part.map((c) => {
      const owner = game.territories[c.key]?.owner
      const status = !owner ? 'libero' : allied(game, jid, owner) ? 'alleato' : atWar(game, jid, owner) ? 'in guerra' : 'occupato (serve guerra)'
      return { header: '', title: c.name, description: `${c.km} km · ${status}`, id: `${p}sg muovi ${unitsPart} | ${c.name}` }
    })
  }))
}

function helpText(p) {
  return `🎖️ *SUPREMACY 888*
Scegli una nazione, costruisci, addestra, dichiara guerra e conquista l'Europa.

🌍 *Mondo*
${p}sg paesi → mappa con paesi liberi e occupati
${p}sg lista [pagina] → elenco dei paesi europei
${p}sg scegli <paese> · ${p}sg info <paese>

📊 *Impero*
${p}sg stato · ${p}sg truppe · ${p}sg eserciti
${p}sg costruzioni · ${p}sg coda · ${p}sg classifica

🏗️ *Costruzioni*
${p}sg edifici → elenco e costi
${p}sg costruisci officina [| territorio]

🪖 *Truppe*
${p}sg unita → statistiche, costi, requisiti
${p}sg recluta fanteria 20 [| territorio]
${p}sg muovi fanteria 10, cavalleria 5 | Francia [| partenza]

⚔️ *Diplomazia*
${p}sg guerra @utente · ${p}sg pace @utente
${p}sg alleanza @utente · ${p}sg accetta · ${p}sg rompi @utente

🏛️ *Altro*
${p}sg scambia <da> <a> <quantità>
${p}sg velocita <n> · ${p}sg reset → (admin)`
}

const handler = async (m, { conn, text, usedPrefix, isAdmin, isOwner }) => {
  restoreAll(conn)

  const p = usedPrefix || '.'
  const chat = m.chat
  const jid = m.sender
  if (String(jid).endsWith('@lid')) {
    const alt = pnOf(m.key?.participantAlt) || pnOf(m.key?.senderPn) || pnOf(m.senderPn)
    if (alt) pnCache.set(jid, alt)
  }
  const game = getGame(chat)
  const reply = (t, mentions = []) => conn.sendMessage(chat, { text: t, mentions }, { quoted: m })
  const canAdmin = Boolean(isAdmin || isOwner)

  await settle(conn, chat)

  const raw = String(text || '').trim()
  const tokens = raw.split(/\s+/).filter(Boolean)
  const sub = (tokens.shift() || '').toLowerCase()
  const arg = tokens.join(' ')
  const parts = raw.replace(/^\S+\s*/, '').split('|').map((s) => s.trim())
  const player = game.players[jid]
  const hasEmpire = Boolean(player && owned(game, jid).length)
  const target = m.mentionedJid?.[0] || m.quoted?.sender

  if (player) accrue(game, jid)

  const capitalOf = () => (owned(game, jid).includes(player.capital) ? player.capital : owned(game, jid)[0])
  const resolveTerritory = (q) => {
    if (!q) return { key: capitalOf() }
    const r = findCountry(q)
    if (!r.country) return { error: r.matches?.length ? `❓ Intendevi: ${r.matches.slice(0, 8).join(', ')}?` : '❌ Territorio non trovato.' }
    if (game.territories[r.country.key]?.owner !== jid) return { error: `❌ ${r.country.name} non è tuo.` }
    return { key: r.country.key }
  }

  if (!sub) {
    const buttons = hasEmpire
      ? [qr('🎖️ Il mio impero', `${p}sg stato`), qr('🗺️ Mappa', `${p}sg paesi`), qr('🏆 Classifica', `${p}sg classifica`)]
      : [qr('🌍 Scegli il paese', `${p}sg paesi`)]
    const intro = hasEmpire
      ? `🎖️ *SUPREMACY 888*\nUsa i tasti qui sotto. Per tutti i comandi: ${p}sg help`
      : `🎖️ *SUPREMACY 888*\nScegli una nazione e conquista l'Europa.\nTocca *Scegli il paese* per iniziare. Per tutti i comandi: ${p}sg help`
    return sendButtons(conn, m, intro, buttons, helpText(p))
  }
  if (['help', 'aiuto', 'menu'].includes(sub)) return reply(helpText(p))

  if (sub === 'paesi' || sub === 'mappa') {
    await conn.sendMessage(chat, { react: { text: '🗺️', key: m.key } }).catch(() => {})
    try {
      const map = await buildMapImage(conn, game)
      const note = map.hasShapes ? '' : '\n(cartina dei confini non scaricata: mostro i punti sulle capitali)'
      await conn.sendMessage(chat, { image: map.buffer, caption: `🗺️ ${map.taken}/${COUNTRIES.length} paesi occupati${note}` }, { quoted: m })
      const sections = pickCountrySections(game, p)
      if (!hasEmpire && sections.length) {
        return sendButtons(conn, m, '🌍 *Scegli la tua nazione*\nTocca il pulsante qui sotto.', [selectBtn('🌍 Scegli il paese', sections)], `Usa ${p}sg scegli <paese>`)
      }
      return
    } catch (e) {
      console.error('[sg] mappa fallita:', e)
      const ids = Object.keys(game.players).filter((id) => owned(game, id).length)
      const lines = ids.map((id) => `${tag(id)}: ${owned(game, id).map((k) => COUNTRY_MAP[k].name).join(', ')}`)
      return reply(`🗺️ Mappa non disponibile (${String(e.message).slice(0, 120)}).\n\n${lines.join('\n') || 'Nessun giocatore.'}\n\nUsa ${p}sg lista per l'elenco.`, ids)
    }
  }

  if (sub === 'lista') {
    const sections = pickCountrySections(game, p)
    if (!hasEmpire && sections.length) {
      const free = sections.reduce((n, x) => n + x.rows.length, 0)
      return sendButtons(conn, m, `🌍 *Paesi liberi:* ${free}/${COUNTRIES.length}\nTocca il pulsante e scegli la tua nazione.`, [selectBtn('🌍 Scegli il paese', sections)], `Usa ${p}sg scegli <paese>`)
    }
    const perPage = 25
    const pages = Math.ceil(COUNTRIES.length / perPage)
    const page = Math.min(pages, Math.max(1, parseInt(tokens[0], 10) || 1))
    const list = COUNTRIES.slice((page - 1) * perPage, page * perPage).map(([name], i) => {
      const t = game.territories[norm(name)]
      return `${(page - 1) * perPage + i + 1}. ${t?.owner ? '🔴' : '🟢'} ${name}`
    })
    return reply(`🌍 *Paesi* (${page}/${pages})\n\n${list.join('\n')}\n\nPagina successiva: ${p}sg lista ${page < pages ? page + 1 : 1}`)
  }

  if (sub === 'unita' || sub === 'unità') {
    const lines = Object.values(UNITS).map((u) => {
      const req = u.req ? `${BUILDINGS[u.req[0]].name} liv. ${u.req[1]}` : 'nessuno'
      return `*${u.name}* (${u.branch})\n⚔️ ${u.att} · 🛡️ ${u.dif} · 🚶 ${u.vel} km/h · ⏱️ ${u.train}h ogni ${BATCH}\nRichiede: ${req}\n${fmtRes(u.cost)}`
    })
    return reply(`📖 *Unità*\n\n${lines.join('\n\n')}\n\n_Valori del minigioco, non quelli ufficiali. I costi sono per unità._`)
  }

  if (sub === 'edifici') {
    const lines = Object.values(BUILDINGS).map((b) => `*${b.name}* — ${b.info}\nCosto liv. 1: ${fmtRes(b.cost)} (×livello) · ⏱️ ${b.hours}h (×livello)`)
    return reply(`🏗️ *Edifici* (max livello ${MAX_LEVEL})\n\n${lines.join('\n\n')}\n\nUsa ${p}sg costruisci <edificio> [| territorio]`)
  }

  if (sub === 'scegli') {
    if (hasEmpire) return reply(`❌ Hai già una nazione. Usa ${p}sg stato per vederla.`)
    if (!arg) {
      const sections = pickCountrySections(game, p)
      if (sections.length) return sendButtons(conn, m, '🌍 *Scegli la tua nazione*\nTocca il pulsante qui sotto.', [selectBtn('🌍 Scegli il paese', sections)], `Usa ${p}sg scegli <paese>`)
    }
    const { country, matches } = findCountry(arg)
    if (!country) return reply(matches?.length ? `❓ Intendevi: ${matches.slice(0, 8).join(', ')}?` : `❌ Paese non trovato. Usa ${p}sg paesi.`)
    const t = getTerritory(game, country.key)
    if (t.owner) return reply(`❌ *${country.name}* è già occupato da ${tag(t.owner)}.`, [t.owner])

    t.owner = jid
    t.troops = { ...START_TROOPS }
    t.buildings = { ...START_BUILDINGS }
    t.queue = []
    t.build = null
    game.players[jid] = { capital: country.key, res: { ...START_RES }, last: Date.now(), ci: Object.keys(game.players).length }
    saveDB()
    return reply(`🎖️ ${tag(jid)} guida ora *${country.name}*!\nTruppe iniziali: ${fmtUnits(START_TROOPS)}\nEdifici: Caserma liv. 1\nRisorse: ${fmtRes(START_RES)}\n\nUsa ${p}sg stato per il riepilogo.`, [jid])
  }

  if (sub === 'info') {
    const { country, matches } = findCountry(arg)
    if (!country) return reply(matches?.length ? `❓ Intendevi: ${matches.slice(0, 8).join(', ')}?` : '❌ Paese non trovato.')
    const t = getTerritory(game, country.key)
    const prod = Object.fromEntries(RES.map((r) => [r, Math.round(BASE_PROD[r] * country.richness * 10) / 10]))
    let line = `🌍 *${country.name}*${country.landlocked ? ' (senza sbocco sul mare)' : ''}\nProprietario: ${t.owner ? tag(t.owner) : 'nessuno (guarnigione neutrale)'}\nProduzione per ora di gioco: ${fmtRes(prod)}`
    if (!t.owner) line += `\nGuarnigione: ${fmtUnits(t.troops)}`
    if (t.owner === jid) line += `\nEdifici: ${Object.entries(t.buildings).map(([b, l]) => `${BUILDINGS[b].name} ${l}`).join(', ') || 'nessuno'}`
    if (hasEmpire) {
      const from = COUNTRY_MAP[capitalOf()]
      const km = Math.round(distanceKm(from, country))
      line += `\n\nDalla tua capitale: ${km} km\nFanteria: ${formatMs(travelMs(game, from.key, country.key, { fanteria: 1 }))} · Cavalleria: ${formatMs(travelMs(game, from.key, country.key, { cavalleria: 1 }))} · Caccia: ${formatMs(travelMs(game, from.key, country.key, { caccia: 1 }))}`
    }
    return reply(line, t.owner ? [t.owner] : [])
  }

  if (sub === 'classifica') {
    const rows = Object.keys(game.players)
      .map((id) => {
        const keys = owned(game, id)
        const troops = keys.reduce((s, k) => s + totalUnits(game.territories[k].troops), 0)
        return { id, territories: keys.length, troops }
      })
      .filter((x) => x.territories)
      .sort((a, b) => b.territories - a.territories || b.troops - a.troops)
    if (!rows.length) return reply(`ℹ️ Nessun giocatore. Inizia con ${p}sg scegli <paese>`)
    const medals = ['🥇', '🥈', '🥉']
    const lines = rows.slice(0, 10).map((r, i) => `${medals[i] || `${i + 1}.`} ${tag(r.id)} — ${r.territories} territori, ${r.troops} truppe`)
    return reply(`🏆 *Classifica*\n\n${lines.join('\n')}`, rows.map((r) => r.id))
  }

  if (sub === 'velocita' || sub === 'velocità') {
    if (!canAdmin) return reply('👑 Solo gli admin possono usare questo comando.')
    const value = parseFloat(String(tokens[0] || '').replace(',', '.'))
    if (!Number.isFinite(value) || value <= 0 || value > 1000) return reply(`❌ Usa: ${p}sg velocita <ore di gioco per minuto reale> (ora: ${game.speed})`)
    for (const id of Object.keys(game.players)) accrue(game, id)
    game.speed = value
    saveDB()
    return reply(`⏩ Velocità impostata a *${value}* ore di gioco per minuto reale.`)
  }

  if (sub === 'reset') {
    if (!canAdmin) return reply('👑 Solo gli admin possono usare questo comando.')
    delete db.games[chat]
    const timer = timers.get(chat)
    if (timer) clearTimeout(timer)
    timers.delete(chat)
    saveDB()
    return reply('🗑️ Partita azzerata.')
  }

  if (!hasEmpire) return reply(`❌ Non hai una nazione. Scegline una con ${p}sg scegli <paese>`)

  if (['alleanza', 'accetta', 'rompi', 'guerra', 'pace'].includes(sub)) {
    if (sub === 'accetta') {
      const idx = game.proposals.findIndex((x) => x.to === jid)
      if (idx < 0) return reply('ℹ️ Nessuna proposta per te.')
      const [prop] = game.proposals.splice(idx, 1)
      if (prop.type === 'pace') {
        game.wars = game.wars.filter((x) => !(x.includes(prop.from) && x.includes(prop.to)))
        saveDB()
        return reply(`🕊️ Pace firmata tra ${tag(prop.from)} e ${tag(prop.to)}.`, [prop.from, prop.to])
      }
      game.wars = game.wars.filter((x) => !(x.includes(prop.from) && x.includes(prop.to)))
      game.alliances.push([prop.from, prop.to])
      saveDB()
      return reply(`🤝 Alleanza stretta tra ${tag(prop.from)} e ${tag(prop.to)}!`, [prop.from, prop.to])
    }

    if (!target || target === jid || !game.players[target] || !owned(game, target).length) {
      return reply(`❌ Menziona un giocatore con una nazione: ${p}sg ${sub} @utente`)
    }

    if (sub === 'guerra') {
      if (allied(game, jid, target)) return reply(`❌ Siete alleati: prima usa ${p}sg rompi @utente.`)
      if (atWar(game, jid, target)) return reply('ℹ️ Siete già in guerra.')
      game.wars.push([jid, target])
      saveDB()
      return reply(`⚔️ *GUERRA!* ${tag(jid)} dichiara guerra a ${tag(target)}!`, [jid, target])
    }

    if (sub === 'pace') {
      if (!atWar(game, jid, target)) return reply('ℹ️ Non siete in guerra.')
      game.proposals = game.proposals.filter((x) => !(x.from === jid && x.to === target && x.type === 'pace'))
      game.proposals.push({ from: jid, to: target, type: 'pace' })
      saveDB()
      return reply(`🕊️ ${tag(jid)} propone la pace a ${tag(target)}.\n${tag(target)} scrivi ${p}sg accetta.`, [jid, target])
    }

    if (sub === 'rompi') {
      const before = game.alliances.length
      game.alliances = game.alliances.filter((x) => !(x.includes(jid) && x.includes(target)))
      saveDB()
      return reply(before === game.alliances.length ? 'ℹ️ Non siete alleati.' : `💔 Alleanza rotta con ${tag(target)}.`, [target])
    }

    if (allied(game, jid, target)) return reply('ℹ️ Siete già alleati.')
    if (atWar(game, jid, target)) return reply('❌ Siete in guerra: prima fate la pace.')
    game.proposals = game.proposals.filter((x) => !(x.from === jid && x.to === target && x.type === 'alleanza'))
    game.proposals.push({ from: jid, to: target, type: 'alleanza' })
    saveDB()
    return reply(`📨 ${tag(jid)} propone un'alleanza a ${tag(target)}.\n${tag(target)} scrivi ${p}sg accetta.`, [jid, target])
  }

  if (sub === 'stato') {
    await conn.sendMessage(chat, { react: { text: '⏳', key: m.key } }).catch(() => {})
    const slides = buildStatusSlides(game, jid, player, capitalOf(), p)
    const items = slides.map((sl) => ({
      buffer: slideCanvas(sl),
      body: `*${sl.title}*\n${sl.sub || ''}\n\n` + sl.lines.map(([k, v]) => `${k}: ${v}`).join('\n'),
      buttons: sl.buttons
    }))
    const number = await realNumber(conn, chat, jid)
    await sendCarousel(conn, m, items, `🎖️ +${number} · il tuo impero`)
    return conn.sendMessage(chat, { react: { text: '✅', key: m.key } }).catch(() => {})
  }

  if (sub === 'truppe') {
    const lines = owned(game, jid).map((k) => `*${COUNTRY_MAP[k].name}*${k === player.capital ? ' 🏛️' : ''}\n${fmtUnits(game.territories[k].troops)}`)
    return reply(`🪖 *Le tue truppe*\n\n${lines.join('\n\n')}`)
  }

  if (sub === 'eserciti') {
    const mine = game.armies.filter((a) => a.owner === jid)
    if (!mine.length) return reply('ℹ️ Nessun esercito in marcia.')
    const lines = mine.map((a) => `#${a.id} ${fmtUnits(a.units)}\n${COUNTRY_MAP[a.from].name} → *${COUNTRY_MAP[a.to].name}* · arrivo tra ${formatMs(a.arriveAt - Date.now())}`)
    return reply(`🚩 *Eserciti in marcia*\n\n${lines.join('\n\n')}`)
  }

  if (sub === 'costruzioni') {
    const lines = owned(game, jid).map((k) => {
      const t = getTerritory(game, k)
      const built = Object.entries(t.buildings).map(([b, l]) => `${BUILDINGS[b].name} ${l}`).join(', ') || 'nessun edificio'
      const prog = t.build ? `\n🏗️ ${BUILDINGS[t.build.type].name} liv. ${t.build.level}: pronta tra ${formatMs(t.build.finishAt - Date.now())}` : ''
      return `*${COUNTRY_MAP[k].name}*\n${built}${prog}`
    })
    return reply(`🏗️ *Costruzioni*\n\n${lines.join('\n\n')}`)
  }

  if (sub === 'coda') {
    const lines = []
    for (const k of owned(game, jid)) {
      const t = getTerritory(game, k)
      for (const q of t.queue) lines.push(`*${COUNTRY_MAP[k].name}*: ${q.n} ${UNITS[q.unit].name} · pronti tra ${formatMs(q.finishAt - Date.now())}`)
    }
    return reply(lines.length ? `⏱️ *Addestramento*\n\n${lines.join('\n')}` : 'ℹ️ Nessuna unità in addestramento.')
  }

  if (sub === 'costruisci') {
    if (!parts[0]) {
      const sections = buildingSections(game, capitalOf(), p)
      if (!sections.length) return reply('ℹ️ Tutti gli edifici sono al livello massimo.')
      return sendButtons(conn, m, `🏗️ *Costruisci* (${COUNTRY_MAP[capitalOf()].name})\nTocca l'edificio da costruire o migliorare.`, [selectBtn('🏗️ Scegli l\'edificio', sections)], `Usa: ${p}sg costruisci <edificio>`)
    }
    const bKey = findBuilding(parts[0])
    if (!bKey) return reply(`❌ Usa: ${p}sg costruisci <edificio> [| territorio]\nEdifici: ${Object.keys(BUILDINGS).join(', ')}`)
    const where = resolveTerritory(parts[1])
    if (where.error) return reply(where.error)
    const t = getTerritory(game, where.key)
    const b = BUILDINGS[bKey]
    if (bKey === 'cantiere' && COUNTRY_MAP[where.key].landlocked) return reply(`❌ ${COUNTRY_MAP[where.key].name} non ha accesso al mare.`)
    if (t.build) return reply(`❌ In ${COUNTRY_MAP[where.key].name} c'è già una costruzione in corso (${formatMs(t.build.finishAt - Date.now())}).`)
    const next = level(t, bKey) + 1
    if (next > MAX_LEVEL) return reply(`❌ ${b.name} è già al livello massimo (${MAX_LEVEL}).`)

    const cost = Object.fromEntries(Object.entries(b.cost).map(([r, v]) => [r, v * next]))
    const missing = Object.entries(cost).filter(([r, v]) => (player.res[r] || 0) < v).map(([r, v]) => `${r} (${Math.floor(player.res[r] || 0)}/${v})`)
    if (missing.length) return reply(`❌ Risorse insufficienti: ${missing.join(', ')}`)

    for (const [r, v] of Object.entries(cost)) player.res[r] -= v
    const ms = gameMs(game, b.hours * next)
    t.build = { type: bKey, level: next, finishAt: Date.now() + ms }
    saveDB()
    rearm(conn, chat)
    return reply(`🏗️ Costruzione di *${b.name}* livello ${next} avviata in *${COUNTRY_MAP[where.key].name}*.\nCosto: ${fmtRes(cost)}\nPronta tra *${formatMs(ms)}*`)
  }

  if (sub === 'recluta') {
    if (!parts[0]) {
      const sections = unitSections(game, capitalOf(), p)
      return sendButtons(conn, m, `🪖 *Recluta unità* (${COUNTRY_MAP[capitalOf()].name})\nOgni tocco addestra 10 unità. Per altre quantità: ${p}sg recluta <unità> <quantità>`, [selectBtn('🪖 Scegli l\'unità', sections)], `Usa: ${p}sg recluta <unità> <quantità>`)
    }
    const words = parts[0].split(/\s+/).filter(Boolean)
    const n = parseInt(words.pop(), 10)
    const unitKey = findUnit(words.join(' '))
    if (!unitKey || !Number.isFinite(n) || n < 1 || n > 1000) return reply(`❌ Usa: ${p}sg recluta <unità> <quantità> [| territorio]\nEsempio: ${p}sg recluta fanteria 20`)
    const where = resolveTerritory(parts[1])
    if (where.error) return reply(where.error)
    const t = getTerritory(game, where.key)
    const unit = UNITS[unitKey]

    if (unit.req && level(t, unit.req[0]) < unit.req[1]) {
      return reply(`❌ Per ${unit.name} serve *${BUILDINGS[unit.req[0]].name} livello ${unit.req[1]}* in ${COUNTRY_MAP[where.key].name}.\nCostruiscila con ${p}sg costruisci ${unit.req[0]}`)
    }

    const cost = Object.fromEntries(Object.entries(unit.cost).map(([r, v]) => [r, v * n]))
    const missing = Object.entries(cost).filter(([r, v]) => (player.res[r] || 0) < v).map(([r, v]) => `${r} (${Math.floor(player.res[r] || 0)}/${v})`)
    if (missing.length) return reply(`❌ Risorse insufficienti: ${missing.join(', ')}`)

    for (const [r, v] of Object.entries(cost)) player.res[r] -= v
    const bonusLevel = unit.req ? level(t, unit.req[0]) : level(t, 'caserma')
    const factor = Math.max(0.4, 1 - 0.15 * bonusLevel)
    const hours = Math.ceil(n / BATCH) * unit.train * factor
    const ms = gameMs(game, hours)
    const start = Math.max(Date.now(), ...t.queue.map((q) => q.finishAt))
    t.queue.push({ unit: unitKey, n, finishAt: start + ms })
    saveDB()
    rearm(conn, chat)
    return reply(`🪖 Addestramento avviato: *${n} ${unit.name}* in *${COUNTRY_MAP[where.key].name}*\nCosto: ${fmtRes(cost)}\nPronti tra *${formatMs(start + ms - Date.now())}*`)
  }

  if (sub === 'scambia') {
    const qty = parseFloat(String(tokens[2] || '').replace(',', '.'))
    const from = RES.find((r) => r.startsWith(norm(tokens[0])))
    const to = RES.find((r) => r.startsWith(norm(tokens[1])))
    if (!from || !to || from === to || !Number.isFinite(qty) || qty <= 0) {
      return reply(`❌ Usa: ${p}sg scambia <da> <a> <quantità>\nRisorse: ${RES.join(', ')}\nEsempio: ${p}sg scambia cibo denaro 100`)
    }
    if ((player.res[from] || 0) < qty) return reply(`❌ Hai solo ${Math.floor(player.res[from] || 0)} ${from}.`)
    const gained = Math.floor(((qty * RES_VALUE[from]) / RES_VALUE[to]) * 0.9)
    if (gained < 1) return reply('❌ Quantità troppo bassa.')
    player.res[from] -= qty
    player.res[to] = Math.min(RES_CAP, (player.res[to] || 0) + gained)
    saveDB()
    return reply(`🏛️ Scambiati ${qty} ${from} → *${gained} ${to}* (commissione 10%).`)
  }

  if (sub === 'muovi' || sub === 'attacca') {
    const [unitsPart, destPart, originPart] = parts
    if (!unitsPart) return reply(`❌ Usa: ${p}sg muovi fanteria 10, cavalleria 5 | Francia\nOppure: ${p}sg muovi fanteria 10 | Francia | Germania`)

    const units = {}
    for (const item of unitsPart.split(',').map((s) => s.trim()).filter(Boolean)) {
      const words = item.split(/\s+/)
      const n = parseInt(words.pop(), 10)
      const key = findUnit(words.join(' '))
      if (!key || !Number.isFinite(n) || n < 1) return reply(`❌ Unità non valida: "${item}". Esempio: fanteria 10`)
      units[key] = (units[key] || 0) + n
    }

    if (!destPart) {
      const sections = moveSections(game, jid, capitalOf(), unitsPart, p)
      return sendButtons(conn, m, `🚩 *Dove invio* ${fmtUnits(units)}?\nScegli la destinazione (distanze dalla tua capitale).`, [selectBtn('📍 Scegli destinazione', sections)], `Usa: ${p}sg muovi ${unitsPart} | <paese>`)
    }

    const dest = findCountry(destPart)
    if (!dest.country) return reply(dest.matches?.length ? `❓ Destinazione: intendevi ${dest.matches.slice(0, 8).join(', ')}?` : '❌ Paese di destinazione non trovato.')

    const where = resolveTerritory(originPart)
    if (where.error) return reply(where.error)
    const originKey = where.key
    if (originKey === dest.country.key) return reply('❌ Partenza e destinazione coincidono.')

    const hasShips = Object.keys(units).some((u) => UNITS[u].branch === 'mare')
    if (hasShips && (COUNTRY_MAP[originKey].landlocked || dest.country.landlocked)) {
      return reply('❌ Le navi possono partire e arrivare solo in paesi con accesso al mare.')
    }

    const available = getTerritory(game, originKey).troops
    const lacking = Object.entries(units).filter(([u, n]) => (available[u] || 0) < n).map(([u, n]) => `${UNITS[u].name} (${available[u] || 0}/${n})`)
    if (lacking.length) return reply(`❌ Truppe insufficienti in ${COUNTRY_MAP[originKey].name}: ${lacking.join(', ')}`)

    const destTerritory = getTerritory(game, dest.country.key)
    const defender = destTerritory.owner
    if (defender && defender !== jid) {
      if (allied(game, jid, defender)) return reply(`🤝 *${dest.country.name}* appartiene a un tuo alleato.`)
      if (!atWar(game, jid, defender)) return reply(`❌ Non sei in guerra con ${tag(defender)}. Dichiara guerra con ${p}sg guerra @utente`, [defender])
    }

    const duration = travelMs(game, originKey, dest.country.key, units)
    removeUnits(available, units)
    const army = { id: game.nextArmy++, owner: jid, from: originKey, to: dest.country.key, units, departAt: Date.now(), arriveAt: Date.now() + duration }
    game.armies.push(army)
    saveDB()
    rearm(conn, chat)

    const hostile = destTerritory.owner !== jid
    const km = Math.round(distanceKm(COUNTRY_MAP[originKey], dest.country))
    return reply(`${hostile ? '⚔️' : '🚚'} Esercito #${army.id} in marcia\n${fmtUnits(units)}\n${COUNTRY_MAP[originKey].name} → *${dest.country.name}* (${km} km)\nArrivo tra *${formatMs(duration)}*`)
  }

  return reply(helpText(p))
}

handler.command = /^(sg|supgame)$/i
handler.tags = ['fun']
handler.group = true

export default handler
