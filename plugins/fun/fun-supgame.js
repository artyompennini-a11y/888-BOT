//Plugin by Elixir, Punisher & 888 staff

import fs from 'fs'
import path from 'path'
import axios from 'axios'

const BROWSERLESS_KEY = global.browserless
const DB_PATH = path.join(process.cwd(), 'supgame.json')
const MAX_TIMEOUT = 2 ** 31 - 1

const RES = ['denaro', 'cibo', 'legno', 'acciaio', 'petrolio']
const RES_EMOJI = { denaro: '💰', cibo: '🌾', legno: '🪵', acciaio: '⚙️', petrolio: '🛢️' }
const RES_VALUE = { denaro: 1, cibo: 1.5, legno: 1.2, acciaio: 2.5, petrolio: 3 }
const BASE_PROD = { denaro: 10, cibo: 6, legno: 5, acciaio: 4, petrolio: 3 }
const START_RES = { denaro: 600, cibo: 300, legno: 200, acciaio: 150, petrolio: 80 }
const START_TROOPS = { fanteria: 20, artiglieria: 2 }
const RES_CAP = 50000
const DEFAULT_SPEED = 6

const UNITS = {
  fanteria: { name: 'Fanteria', att: 2, dif: 3, vel: 4, cost: { denaro: 10, cibo: 5 } },
  cavalleria: { name: 'Cavalleria', att: 4, dif: 2, vel: 12, cost: { denaro: 25, cibo: 10 } },
  autoblindo: { name: 'Autoblindo', att: 5, dif: 5, vel: 20, cost: { denaro: 40, acciaio: 15, petrolio: 5 } },
  artiglieria: { name: 'Artiglieria', att: 10, dif: 3, vel: 3, cost: { denaro: 60, acciaio: 30 } },
  carroarmato: { name: 'Carro armato', att: 12, dif: 10, vel: 8, cost: { denaro: 100, acciaio: 50, petrolio: 20 } },
  caccia: { name: 'Caccia', att: 8, dif: 8, vel: 90, cost: { denaro: 90, acciaio: 30, petrolio: 30 } },
  bombardiere: { name: 'Bombardiere', att: 20, dif: 4, vel: 70, cost: { denaro: 150, acciaio: 60, petrolio: 40 } }
}

const COUNTRIES = [
  ['Regno Unito', 51.5, -0.1], ['Irlanda', 53.3, -6.3], ['Francia', 48.9, 2.4], ['Spagna', 40.4, -3.7],
  ['Portogallo', 38.7, -9.1], ['Italia', 41.9, 12.5], ['Germania', 52.5, 13.4], ['Belgio', 50.8, 4.4],
  ['Paesi Bassi', 52.4, 4.9], ['Lussemburgo', 49.6, 6.1], ['Svizzera', 46.9, 7.4], ['Austria', 48.2, 16.4],
  ['Ungheria', 47.5, 19.0], ['Cechia', 50.1, 14.4], ['Slovacchia', 48.1, 17.1], ['Polonia', 52.2, 21.0],
  ['Danimarca', 55.7, 12.6], ['Norvegia', 59.9, 10.7], ['Svezia', 59.3, 18.1], ['Finlandia', 60.2, 24.9],
  ['Islanda', 64.1, -21.9], ['Estonia', 59.4, 24.8], ['Lettonia', 56.9, 24.1], ['Lituania', 54.7, 25.3],
  ['Bielorussia', 53.9, 27.6], ['Ucraina', 50.5, 30.5], ['Moldavia', 47.0, 28.9], ['Romania', 44.4, 26.1],
  ['Bulgaria', 42.7, 23.3], ['Serbia', 44.8, 20.5], ['Croazia', 45.8, 16.0], ['Slovenia', 46.1, 14.5],
  ['Bosnia', 43.9, 18.4], ['Montenegro', 42.4, 19.3], ['Macedonia del Nord', 42.0, 21.4], ['Albania', 41.3, 19.8],
  ['Grecia', 38.0, 23.7], ['Turchia', 39.9, 32.9], ['Russia', 55.8, 37.6],
  ['Arabia Saudita', 24.7, 46.7], ['Iraq', 33.3, 44.4], ['Iran', 35.7, 51.4], ['Siria', 33.5, 36.3],
  ['Israele', 31.8, 35.2], ['Egitto', 30.0, 31.2], ['Yemen', 15.4, 44.2], ['Oman', 23.6, 58.4],
  ['Emirati Arabi', 24.5, 54.4],
  ['Afghanistan', 34.5, 69.2], ['Pakistan', 33.7, 73.1], ['India', 28.6, 77.2], ['Bangladesh', 23.8, 90.4],
  ['Sri Lanka', 6.9, 79.9], ['Nepal', 27.7, 85.3], ['Cina', 39.9, 116.4], ['Giappone', 35.7, 139.7],
  ['Corea del Sud', 37.6, 127.0], ['Corea del Nord', 39.0, 125.8], ['Mongolia', 47.9, 106.9],
  ['Kazakistan', 51.2, 71.4], ['Uzbekistan', 41.3, 69.2], ['Thailandia', 13.8, 100.5], ['Vietnam', 21.0, 105.8],
  ['Indonesia', -6.2, 106.8], ['Filippine', 14.6, 121.0], ['Malesia', 3.1, 101.7], ['Birmania', 19.8, 96.1],
  ['Marocco', 34.0, -6.8], ['Algeria', 36.8, 3.1], ['Tunisia', 36.8, 10.2], ['Libia', 32.9, 13.2],
  ['Sudan', 15.6, 32.5], ['Etiopia', 9.0, 38.7], ['Kenya', -1.3, 36.8], ['Tanzania', -6.8, 39.3],
  ['Nigeria', 9.1, 7.5], ['Ghana', 5.6, -0.2], ["Costa d'Avorio", 6.8, -5.3], ['Senegal', 14.7, -17.5],
  ['Mali', 12.6, -8.0], ['Congo', -4.3, 15.3], ['Angola', -8.8, 13.2], ['Sudafrica', -25.7, 28.2],
  ['Mozambico', -25.97, 32.6], ['Madagascar', -18.9, 47.5], ['Camerun', 3.9, 11.5], ['Somalia', 2.0, 45.3],
  ['Stati Uniti', 38.9, -77.0], ['Canada', 45.4, -75.7], ['Messico', 19.4, -99.1], ['Cuba', 23.1, -82.4],
  ['Brasile', -15.8, -47.9], ['Argentina', -34.6, -58.4], ['Cile', -33.4, -70.7], ['Perù', -12.0, -77.0],
  ['Colombia', 4.7, -74.1], ['Venezuela', 10.5, -66.9], ['Bolivia', -16.5, -68.1],
  ['Australia', -35.3, 149.1], ['Nuova Zelanda', -41.3, 174.8]
]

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
for (const [name, lat, lon] of COUNTRIES) {
  const key = norm(name)
  COUNTRY_MAP[key] = { key, name, lat, lon, richness: 0.7 + (hashString(key) % 81) / 100 }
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

function findUnit(query) {
  const k = norm(query)
  if (!k) return null
  if (UNITS[k]) return k
  return Object.keys(UNITS).find((x) => x.startsWith(k)) || null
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
    db.games[chat] = { speed: DEFAULT_SPEED, players: {}, territories: {}, armies: [], nextArmy: 1, alliances: [], proposals: [] }
  }
  return db.games[chat]
}

function getTerritory(game, key) {
  if (!game.territories[key]) {
    game.territories[key] = { owner: null, troops: { fanteria: 10 + (hashString(key) % 21) } }
  }
  return game.territories[key]
}

const owned = (game, jid) => Object.keys(game.territories).filter((k) => game.territories[k].owner === jid)
const tag = (jid) => `@${String(jid).split('@')[0]}`
const allied = (game, a, b) => game.alliances.some((p) => p.includes(a) && p.includes(b))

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
    const rich = COUNTRY_MAP[key]?.richness || 1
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
  return (km / armySpeed(units) / game.speed) * 60000
}

function survivors(units, lossFrac) {
  const out = {}
  for (const [u, n] of Object.entries(units)) {
    const s = Math.round(n * (1 - lossFrac))
    if (s > 0) out[u] = s
  }
  if (!Object.keys(out).length) {
    const biggest = Object.entries(units).sort((a, b) => b[1] - a[1])[0]
    if (biggest) out[biggest[0]] = 1
  }
  return out
}

function battle(att, def) {
  const A = power(att, 'att') * (0.85 + Math.random() * 0.3)
  const D = power(def, 'dif') * 1.2 * (0.85 + Math.random() * 0.3)
  if (A > D) {
    const loss = A > 0 ? Math.min(0.9, (0.8 * D) / A) : 0
    return { attWins: true, attSurv: survivors(att, loss), defSurv: {}, A: Math.round(A), D: Math.round(D) }
  }
  const loss = D > 0 ? Math.min(0.9, (0.8 * A) / D) : 0
  return { attWins: false, attSurv: {}, defSurv: survivors(def, loss), A: Math.round(A), D: Math.round(D) }
}

function resolveArmy(game, army) {
  const dest = COUNTRY_MAP[army.to]
  const owner = army.owner
  const mentions = [owner]
  const player = game.players[owner]
  const home = () => owned(game, owner)[0]

  if (!player || !home()) return { text: `💀 L'esercito di ${tag(owner)} diretto in *${dest.name}* si è disperso: non ha più territori.`, mentions }

  const t = getTerritory(game, army.to)

  if (t.owner === owner) {
    addUnits(t.troops, army.units)
    return { text: `✅ ${tag(owner)}: rinforzi arrivati in *${dest.name}* (${fmtUnits(army.units)}).`, mentions }
  }

  if (t.owner && allied(game, owner, t.owner)) {
    addUnits(getTerritory(game, home()).troops, army.units)
    return { text: `🤝 ${tag(owner)}: *${dest.name}* appartiene a un alleato, l'esercito è tornato a casa.`, mentions }
  }

  const defender = t.owner
  const result = battle(army.units, t.troops)
  const who = defender ? tag(defender) : 'la guarnigione locale'
  if (defender) mentions.push(defender)
  const stats = `⚔️ Attacco ${result.A} vs Difesa ${result.D}`

  if (result.attWins) {
    t.owner = owner
    t.troops = result.attSurv
    let extra = ''
    if (defender) {
      const left = owned(game, defender)
      if (!left.length) extra = `\n💀 ${tag(defender)} ha perso tutti i territori ed è eliminato.`
      else if (game.players[defender].capital === army.to) game.players[defender].capital = left[0]
    }
    return {
      text: `🏴 *${dest.name}* conquistata da ${tag(owner)} contro ${who}!\n${stats}\nSopravvissuti: ${fmtUnits(result.attSurv)}${extra}`,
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

async function settle(conn, chat) {
  const game = db.games[chat]
  if (!game) return
  const now = Date.now()
  const due = game.armies.filter((a) => a.arriveAt <= now).sort((a, b) => a.arriveAt - b.arriveAt)
  if (due.length) {
    game.armies = game.armies.filter((a) => a.arriveAt > now)
    const messages = due.map((army) => resolveArmy(game, army))
    saveDB()
    for (const msg of messages) {
      try { await conn.sendMessage(chat, { text: msg.text, mentions: msg.mentions }) } catch (e) { console.error('[sg] invio fallito:', e.message) }
    }
  }
  rearm(conn, chat)
}

function rearm(conn, chat) {
  const old = timers.get(chat)
  if (old) clearTimeout(old)
  timers.delete(chat)
  const game = db.games[chat]
  if (!game || !game.armies.length) return
  const next = Math.min(...game.armies.map((a) => a.arriveAt))
  const delay = Math.min(MAX_TIMEOUT, Math.max(500, next - Date.now() + 500))
  timers.set(chat, setTimeout(() => settle(conn, chat), delay))
}

function restoreAll(conn) {
  if (restored) return
  restored = true
  for (const chat of Object.keys(db.games)) settle(conn, chat)
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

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
  if (BROWSERLESS_KEY) {
    try {
      const response = await axios.post(
        `https://chrome.browserless.io/screenshot?token=${BROWSERLESS_KEY}`,
        {
          html: cardHtml(card),
          options: { type: 'jpeg', quality: 92 },
          viewport: { width: 800, height: Math.min(1600, 250 + card.rows.length * 50) }
        },
        { responseType: 'arraybuffer', timeout: 30000 }
      )
      const buffer = Buffer.from(response.data)
      if (buffer.length) return conn.sendMessage(m.chat, { image: buffer, caption: `🎖️ ${card.title}` }, { quoted: m })
    } catch (e) {
      console.error('[sg] browserless fallito, invio testo:', e?.message || e)
    }
  }
  const text = `🎖️ *${card.title}*${card.sub ? `\n_${card.sub}_` : ''}\n\n` + card.rows.map(([k, v]) => `• ${k}: *${v}*`).join('\n')
  return conn.sendMessage(m.chat, { text, mentions }, { quoted: m })
}

function helpText(p) {
  return `🎖️ *SUPREMACY 888*
Scegli una nazione, produci risorse, recluta truppe e conquista il mondo.

🌍 *Paesi*
${p}sg paesi [pagina] → i 100 paesi (🟢 liberi, 🔴 occupati)
${p}sg scegli <paese> → inizia la partita
${p}sg info <paese> → distanza, produzione, proprietario

📊 *Il tuo impero*
${p}sg stato → risorse e riepilogo
${p}sg truppe → truppe per territorio
${p}sg eserciti → eserciti in marcia
${p}sg classifica

⚔️ *Truppe*
${p}sg unita → statistiche e costi
${p}sg recluta <unità> <n>
${p}sg muovi fanteria 10, cavalleria 5 | Francia
${p}sg muovi fanteria 10 | Francia | Germania (da un territorio preciso)

🏛️ *Altro*
${p}sg scambia <da> <a> <quantità> → mercato
${p}sg alleanza @utente · ${p}sg accetta · ${p}sg rompi @utente
${p}sg velocita <n> · ${p}sg reset → (admin)`
}

const handler = async (m, { conn, text, usedPrefix, isAdmin, isOwner }) => {
  restoreAll(conn)

  const p = usedPrefix || '.'
  const chat = m.chat
  const jid = m.sender
  const game = getGame(chat)
  const reply = (t, mentions = []) => conn.sendMessage(chat, { text: t, mentions }, { quoted: m })
  const canAdmin = Boolean(isAdmin || isOwner)

  await settle(conn, chat)

  const tokens = String(text || '').trim().split(/\s+/).filter(Boolean)
  const sub = (tokens.shift() || '').toLowerCase()
  const arg = tokens.join(' ')
  const player = game.players[jid]
  const hasEmpire = Boolean(player && owned(game, jid).length)

  if (player) accrue(game, jid)

  if (!sub || ['help', 'aiuto', 'menu'].includes(sub)) return reply(helpText(p))

  if (sub === 'paesi') {
    const perPage = 25
    const pages = Math.ceil(COUNTRIES.length / perPage)
    const page = Math.min(pages, Math.max(1, parseInt(tokens[0], 10) || 1))
    const list = COUNTRIES.slice((page - 1) * perPage, page * perPage).map(([name], i) => {
      const t = game.territories[norm(name)]
      return `${(page - 1) * perPage + i + 1}. ${t?.owner ? '🔴' : '🟢'} ${name}`
    })
    return reply(`🌍 *Paesi* (${page}/${pages})\n\n${list.join('\n')}\n\nUsa ${p}sg paesi ${page < pages ? page + 1 : 1} per la pagina successiva.`)
  }

  if (sub === 'unita' || sub === 'unità') {
    const lines = Object.values(UNITS).map((u) => `*${u.name}*\n⚔️ ${u.att} · 🛡️ ${u.dif} · 🚶 ${u.vel} km/h\n${fmtRes(u.cost)}`)
    return reply(`📖 *Unità*\n\n${lines.join('\n\n')}\n\n_Valori del minigioco, non quelli ufficiali._`)
  }

  if (sub === 'scegli') {
    if (hasEmpire) return reply('❌ Hai già una nazione. Usa .sg stato per vederla.')
    const { country, matches } = findCountry(arg)
    if (!country) return reply(matches?.length ? `❓ Intendevi: ${matches.slice(0, 8).join(', ')}?` : `❌ Paese non trovato. Usa ${p}sg paesi.`)
    const t = getTerritory(game, country.key)
    if (t.owner) return reply(`❌ *${country.name}* è già occupato da ${tag(t.owner)}.`, [t.owner])

    t.owner = jid
    t.troops = { ...START_TROOPS }
    game.players[jid] = { capital: country.key, res: { ...START_RES }, last: Date.now() }
    saveDB()
    return reply(`🎖️ ${tag(jid)} guida ora *${country.name}*!\nTruppe iniziali: ${fmtUnits(START_TROOPS)}\nRisorse: ${fmtRes(START_RES)}\n\nUsa ${p}sg stato per il riepilogo.`, [jid])
  }

  if (sub === 'info') {
    const { country, matches } = findCountry(arg)
    if (!country) return reply(matches?.length ? `❓ Intendevi: ${matches.slice(0, 8).join(', ')}?` : '❌ Paese non trovato.')
    const t = getTerritory(game, country.key)
    const prod = Object.fromEntries(RES.map((r) => [r, Math.round(BASE_PROD[r] * country.richness * 10) / 10]))
    let line = `🌍 *${country.name}*\nProprietario: ${t.owner ? tag(t.owner) : 'nessuno (guarnigione neutrale)'}\nProduzione per ora di gioco: ${fmtRes(prod)}`
    if (!t.owner) line += `\nGuarnigione: ${fmtUnits(t.troops)}`
    if (hasEmpire) {
      const from = COUNTRY_MAP[player.capital]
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

  if (sub === 'alleanza' || sub === 'accetta' || sub === 'rompi') {
    if (!hasEmpire) return reply(`❌ Prima scegli una nazione con ${p}sg scegli <paese>`)
    const target = m.mentionedJid?.[0] || m.quoted?.sender

    if (sub === 'accetta') {
      const idx = game.proposals.findIndex((x) => x.to === jid)
      if (idx < 0) return reply('ℹ️ Nessuna proposta di alleanza per te.')
      const [prop] = game.proposals.splice(idx, 1)
      game.alliances.push([prop.from, prop.to])
      saveDB()
      return reply(`🤝 Alleanza stretta tra ${tag(prop.from)} e ${tag(prop.to)}!`, [prop.from, prop.to])
    }

    if (!target || target === jid || !game.players[target]) return reply(`❌ Menziona un giocatore con una nazione: ${p}sg ${sub} @utente`)

    if (sub === 'rompi') {
      const before = game.alliances.length
      game.alliances = game.alliances.filter((x) => !(x.includes(jid) && x.includes(target)))
      saveDB()
      return reply(before === game.alliances.length ? 'ℹ️ Non siete alleati.' : `💔 Alleanza rotta con ${tag(target)}.`, [target])
    }

    if (allied(game, jid, target)) return reply('ℹ️ Siete già alleati.')
    game.proposals = game.proposals.filter((x) => !(x.from === jid && x.to === target))
    game.proposals.push({ from: jid, to: target })
    saveDB()
    return reply(`📨 ${tag(jid)} propone un'alleanza a ${tag(target)}.\n${tag(target)} scrivi ${p}sg accetta per accettare.`, [jid, target])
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

  if (sub === 'stato') {
    const keys = owned(game, jid)
    const troops = keys.reduce((s, k) => s + totalUnits(game.territories[k].troops), 0)
    const mine = game.armies.filter((a) => a.owner === jid)
    const res = resView(player)
    return sendCard(conn, m, {
      title: COUNTRY_MAP[player.capital].name,
      sub: `Capitale · ${keys.length} ${keys.length === 1 ? 'territorio' : 'territori'}`,
      rows: [
        ...RES.map((r) => [`${RES_EMOJI[r]} ${r}`, res[r]]),
        ['Truppe nei territori', troops],
        ['Eserciti in marcia', mine.length],
        ['Velocità di gioco', `${game.speed} h/min`]
      ]
    }, [jid])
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

  if (sub === 'recluta') {
    const n = parseInt(tokens.pop(), 10)
    const unitKey = findUnit(tokens.join(' '))
    if (!unitKey || !Number.isFinite(n) || n < 1 || n > 1000) return reply(`❌ Usa: ${p}sg recluta <unità> <quantità>\nEsempio: ${p}sg recluta fanteria 20`)
    const unit = UNITS[unitKey]
    const cost = Object.fromEntries(Object.entries(unit.cost).map(([r, v]) => [r, v * n]))
    const missing = Object.entries(cost).filter(([r, v]) => (player.res[r] || 0) < v).map(([r, v]) => `${r} (${Math.floor(player.res[r] || 0)}/${v})`)
    if (missing.length) return reply(`❌ Risorse insufficienti: ${missing.join(', ')}`)

    for (const [r, v] of Object.entries(cost)) player.res[r] -= v
    const capital = getTerritory(game, owned(game, jid).includes(player.capital) ? player.capital : owned(game, jid)[0])
    addUnits(capital.troops, { [unitKey]: n })
    saveDB()
    return reply(`✅ Reclutati *${n} ${unit.name}*.\nCosto: ${fmtRes(cost)}`)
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
    const parts = String(text || '').replace(/^\s*\S+\s*/, '').split('|').map((s) => s.trim())
    const [unitsPart, destPart, originPart] = parts
    if (!unitsPart || !destPart) return reply(`❌ Usa: ${p}sg muovi fanteria 10, cavalleria 5 | Francia\nOppure: ${p}sg muovi fanteria 10 | Francia | Germania`)

    const units = {}
    for (const item of unitsPart.split(',').map((s) => s.trim()).filter(Boolean)) {
      const words = item.split(/\s+/)
      const n = parseInt(words.pop(), 10)
      const key = findUnit(words.join(' '))
      if (!key || !Number.isFinite(n) || n < 1) return reply(`❌ Unità non valida: "${item}". Esempio: fanteria 10`)
      units[key] = (units[key] || 0) + n
    }

    const dest = findCountry(destPart)
    if (!dest.country) return reply(dest.matches?.length ? `❓ Destinazione: intendevi ${dest.matches.slice(0, 8).join(', ')}?` : '❌ Paese di destinazione non trovato.')

    let originKey = owned(game, jid).includes(player.capital) ? player.capital : owned(game, jid)[0]
    if (originPart) {
      const origin = findCountry(originPart)
      if (!origin.country) return reply('❌ Territorio di partenza non trovato.')
      originKey = origin.country.key
    }

    if (game.territories[originKey]?.owner !== jid) return reply(`❌ ${COUNTRY_MAP[originKey].name} non è tuo.`)
    if (originKey === dest.country.key) return reply('❌ Partenza e destinazione coincidono.')

    const available = game.territories[originKey].troops
    const lacking = Object.entries(units).filter(([u, n]) => (available[u] || 0) < n).map(([u, n]) => `${UNITS[u].name} (${available[u] || 0}/${n})`)
    if (lacking.length) return reply(`❌ Truppe insufficienti in ${COUNTRY_MAP[originKey].name}: ${lacking.join(', ')}`)

    const destTerritory = getTerritory(game, dest.country.key)
    if (destTerritory.owner && destTerritory.owner !== jid && allied(game, jid, destTerritory.owner)) {
      return reply(`🤝 *${dest.country.name}* appartiene a un tuo alleato.`)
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
