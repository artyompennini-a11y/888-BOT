//PLUGIN BY PUNISHER 

import { screenshot, browserlessAvailable } from '../../lib/browserless.js'

const VALUTA = '888COIN'
const RIMBORSO = 0.5
const MAX_ANIMALI = 15
const OFFER_EVERY = 60 * 60 * 1000
const PAY_EVERY = 60 * 60 * 1000

const RARITA = {
  normale:     { nome: 'Normale',     emoji: '⚪', prezzo: 500,    rendita: 25,   peso: 60, scorte: 10, colore: '#9e9e9e' },
  raro:        { nome: 'Raro',        emoji: '🔵', prezzo: 2000,   rendita: 100,  peso: 25, scorte: 5,  colore: '#2196f3' },
  epico:       { nome: 'Epico',       emoji: '🟣', prezzo: 8000,   rendita: 400,  peso: 10, scorte: 3,  colore: '#9c27b0' },
  mitico:      { nome: 'Mitico',      emoji: '🟠', prezzo: 30000,  rendita: 1500, peso: 4,  scorte: 2,  colore: '#ff9800' },
  leggendario: { nome: 'Leggendario', emoji: '🟡', prezzo: 120000, rendita: 6000, peso: 1,  scorte: 1,  colore: '#ffc107' }
}

const ANIMALI = [
  { nome: 'Gallina', emoji: '🐔', r: 'normale' },
  { nome: 'Maiale', emoji: '🐖', r: 'normale' },
  { nome: 'Pecora', emoji: '🐑', r: 'normale' },
  { nome: 'Mucca', emoji: '🐄', r: 'normale' },
  { nome: 'Capra', emoji: '🐐', r: 'normale' },
  { nome: 'Coniglio', emoji: '🐇', r: 'normale' },
  { nome: 'Anatra', emoji: '🦆', r: 'normale' },
  { nome: 'Volpe', emoji: '🦊', r: 'raro' },
  { nome: 'Lupo', emoji: '🐺', r: 'raro' },
  { nome: 'Cervo', emoji: '🦌', r: 'raro' },
  { nome: 'Orso', emoji: '🐻', r: 'raro' },
  { nome: 'Cavallo', emoji: '🐎', r: 'raro' },
  { nome: 'Gufo', emoji: '🦉', r: 'raro' },
  { nome: 'Panda', emoji: '🐼', r: 'raro' },
  { nome: 'Tigre', emoji: '🐅', r: 'epico' },
  { nome: 'Unicorno', emoji: '🦄', r: 'epico' },
  { nome: 'Leone', emoji: '🦁', r: 'epico' },
  { nome: 'Elefante', emoji: '🐘', r: 'epico' },
  { nome: 'Leopardo', emoji: '🐆', r: 'epico' },
  { nome: 'Cigno Nero', emoji: '🦢', r: 'epico' },
  { nome: 'Fenice', emoji: '🐦‍🔥', r: 'mitico' },
  { nome: 'Grifone', emoji: '🦅', r: 'mitico' },
  { nome: 'Basilisco', emoji: '🐍', r: 'mitico' },
  { nome: 'Mammut', emoji: '🦣', r: 'mitico' },
  { nome: 'Kraken', emoji: '🐙', r: 'mitico' },
  { nome: 'Drago Ancestrale', emoji: '🐉', r: 'leggendario' },
  { nome: 'Leviatano', emoji: '🐋', r: 'leggendario' },
  { nome: 'T-Rex', emoji: '🦖', r: 'leggendario' },
  { nome: 'Drago Celeste', emoji: '🐲', r: 'leggendario' }
]

const fmt = n => Number(n).toLocaleString('it-IT')

let handler = async (m, { conn, command, args }) => {
  const user = global.db.data.users[m.sender]
  const chat = global.db.data.chats[m.chat]
  user.animals = user.animals || []

  if (chat?.antizoo) return m.reply('🐾 Lo zoo è disattivato in questo gruppo')

  if (/^offerta$/i.test(command)) {
    if (!chat.zooOffer) return m.reply('🐾 Nessun animale in vendita ora, aspetta la prossima offerta')
    return inviaOfferta(conn, m.chat, chat.zooOffer)
  }

  if (/^zoo$/i.test(command)) {
    if (!user.animals.length) return m.reply('🐾 Non hai ancora animali, usa .compra')

    const renditaTot = user.animals.reduce((s, a) => s + (a.rendita ?? RARITA[a.r].rendita), 0)

    const caption =
      `🐾 *Il tuo recinto*\n` +
      `🦁 Animali: ${user.animals.length}/${MAX_ANIMALI}\n` +
      `💰 Rendita totale: ${fmt(renditaTot)} ${VALUTA}/ora\n\n` +
      `💱 Vendi: .vendi <numero> oppure .vendi tutti <rarità>`

    const img = await generaRecinto({
      animali: user.animals, nome: m.pushName || 'Utente', renditaTot
    })
    if (img) return conn.sendMessage(m.chat, { image: img, caption }, { quoted: m })

    const righe = user.animals.map((a, i) => {
      const r = RARITA[a.r]
      return `${i + 1}. ${r.emoji} ${a.emoji} ${a.nome} · ${fmt(a.rendita ?? r.rendita)}/h`
    })
    return m.reply(`${caption}\n\n${righe.join('\n')}`)
  }

  if (/^vendi$/i.test(command)) {
    if (!user.animals.length) return m.reply('🐾 Non hai animali da vendere')
    if (/^tutti$/i.test(args[0] || '')) {
      const rar = (args[1] || '').toLowerCase()
      if (!RARITA[rar])
        return m.reply(`⚠️ Specifica la rarità, es: .vendi tutti normale\nRarità: ${Object.keys(RARITA).join(', ')}`)

      const daVendere = user.animals.filter(a => a.r === rar)
      if (!daVendere.length) return m.reply(`🐾 Non hai animali di rarità ${RARITA[rar].nome}`)

      const ricavo = daVendere.length * Math.floor(RARITA[rar].prezzo * RIMBORSO)
      const persa = daVendere.reduce((s, a) => s + (a.rendita ?? RARITA[rar].rendita), 0)

      user.animals = user.animals.filter(a => a.r !== rar)
      user.money = (user.money || 0) + ricavo

      return m.reply(
        `💱 Hai venduto ${daVendere.length} animali ${RARITA[rar].emoji} ${RARITA[rar].nome}\n` +
        `💰 Ricevuti: ${fmt(ricavo)} ${VALUTA} (in tasca)\n` +
        `📉 Rendita persa: ${fmt(persa)} ${VALUTA}/ora`
      )
    }

    const idx = parseInt(args[0]) - 1
    if (isNaN(idx) || idx < 0 || idx >= user.animals.length)
      return m.reply('⚠️ Scrivi il numero dell\'animale, es: .vendi 1\nUsa .zoo per vedere la lista')

    const a = user.animals[idx]
    const r = RARITA[a.r]
    const ricavo = Math.floor(r.prezzo * RIMBORSO)

    user.animals.splice(idx, 1)
    user.money = (user.money || 0) + ricavo

    return m.reply(
      `💱 Hai venduto ${r.emoji} ${a.emoji} *${a.nome}* (${r.nome})\n` +
      `💰 Ricevuti: ${fmt(ricavo)} ${VALUTA} (in tasca)\n` +
      `📉 Rendita persa: ${fmt(a.rendita ?? r.rendita)} ${VALUTA}/ora`
    )
  }

  const offer = chat.zooOffer
  if (!offer) return m.reply('🐾 Nessun animale in vendita ora')
  if (offer.stock <= 0) return m.reply('❌ Esaurito, aspetta la prossima offerta')
  if (offer.buyers.includes(m.sender)) return m.reply('⚠️ Hai già comprato questo animale, uno a testa per offerta')

  if (user.animals.length >= MAX_ANIMALI)
    return m.reply(`🚧 Il tuo recinto è pieno (${MAX_ANIMALI}/${MAX_ANIMALI})\nVendi un animale con .vendi <numero> per fare spazio`)

  const r = RARITA[offer.r]
  const tasca = Number(user.money) || 0
  const banca = Number(user.bank) || 0

  if (tasca + banca < r.prezzo)
    return m.reply(
      `💸 Non hai abbastanza ${VALUTA}\n` +
      `💰 Prezzo: ${fmt(r.prezzo)}\n👛 Tasca: ${fmt(tasca)}\n🏦 Banca: ${fmt(banca)}`
    )

  const dallaTasca = Math.min(tasca, r.prezzo)
  const dallaBanca = r.prezzo - dallaTasca
  user.money = tasca - dallaTasca
  user.bank = banca - dallaBanca

  offer.stock--
  offer.buyers.push(m.sender)
  user.animals.push({ nome: offer.nome, emoji: offer.emoji, r: offer.r, rendita: r.rendita })

  return m.reply(
    `✅ Hai comprato ${offer.emoji} *${offer.nome}* (${r.nome})!\n` +
    `👛 Dalla tasca: ${fmt(dallaTasca)} ${VALUTA}\n` +
    (dallaBanca ? `🏦 Dalla banca: ${fmt(dallaBanca)} ${VALUTA}\n` : '') +
    `📈 Rendita: ${fmt(r.rendita)} ${VALUTA}/ora\n📦 Rimasti: ${offer.stock}\n🦁 Recinto: ${user.animals.length}/${MAX_ANIMALI}`
  )
}

handler.command = /^(compra|zoo|offerta|vendi)$/i
handler.group = true

export default handler

function estraiAnimale() {
  const totale = Object.values(RARITA).reduce((s, r) => s + r.peso, 0)
  let tiro = Math.random() * totale
  let scelta = 'normale'
  for (const [k, r] of Object.entries(RARITA)) {
    tiro -= r.peso
    if (tiro < 0) { scelta = k; break }
  }
  const candidati = ANIMALI.filter(a => a.r === scelta)
  const a = candidati[Math.floor(Math.random() * candidati.length)]
  return { nome: a.nome, emoji: a.emoji, r: scelta, stock: RARITA[scelta].scorte, buyers: [] }
}

async function inviaOfferta(conn, jid, offer) {
  const r = RARITA[offer.r]
  const caption =
    `🐾 *NUOVO ANIMALE IN VENDITA!*\n\n` +
    `${offer.emoji} *${offer.nome}* ${r.emoji} ${r.nome}\n` +
    `💰 Prezzo: ${fmt(r.prezzo)} ${VALUTA}\n` +
    `📈 Rendita: ${fmt(r.rendita)} ${VALUTA}/ora\n` +
    `📦 Disponibili: ${offer.stock}\n\n` +
    `Scrivi *.compra* per acquistarlo!`

  const img = await generaImmagine(offer)
  if (img) await conn.sendMessage(jid, { image: img, caption })
  else await conn.sendMessage(jid, { text: caption })
}

async function generaImmagine(offer) {
  if (!browserlessAvailable()) return null
  const r = RARITA[offer.r]
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}</style></head>
    <body style="width:600px;height:400px;display:flex;align-items:center;justify-content:center;
    background:linear-gradient(135deg,#1a1a2e,${r.colore});font-family:sans-serif;">
    <div style="text-align:center;color:white;">
      <div style="font-size:150px;line-height:1">${offer.emoji}</div>
      <div style="font-size:42px;font-weight:bold;margin-top:10px">${offer.nome}</div>
      <div style="font-size:26px;margin-top:8px;color:${r.colore}">${r.nome.toUpperCase()}</div>
      <div style="font-size:24px;margin-top:14px">💰 ${fmt(r.prezzo)} ${VALUTA} &nbsp; 📈 ${fmt(r.rendita)}/ora &nbsp; 📦 ${offer.stock}</div>
    </div></body></html>`
  try {
    return await screenshot(html, { width: 600, height: 400, type: 'jpeg', quality: 92 })
  } catch (e) {
    console.warn('[zoo] browserless fallito:', e?.message || e)
    return null
  }
}

async function generaRecinto({ animali, nome, renditaTot }) {
  if (!browserlessAvailable()) return null
  const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

  const celle = []
  for (let i = 0; i < MAX_ANIMALI; i++) {
    const a = animali[i]
    if (!a) { celle.push('<div class="cell vuota"></div>'); continue }
    const r = RARITA[a.r]
    celle.push(`
      <div class="cell" style="border-color:${r.colore};box-shadow:0 0 18px ${r.colore}88, inset 0 0 14px ${r.colore}55">
        <div class="num">${i + 1}</div>
        <div class="emo">${a.emoji}</div>
        <div class="rend" style="color:${r.colore}">${fmt(a.rendita ?? r.rendita)}/h</div>
      </div>`)
  }

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{width:900px;height:640px;position:relative;overflow:hidden;font-family:sans-serif;
      background:radial-gradient(circle at 20% 20%,#8bc34a,#558b2f 70%)}
    .titolo{position:absolute;left:50%;top:14px;transform:translateX(-50%);padding:10px 34px;
      background:#6d4119;border:4px solid #3e2410;border-radius:12px;color:#ffe9b0;
      font-size:28px;font-weight:bold;box-shadow:0 5px 0 #3e2410;white-space:nowrap}
    .pen{position:absolute;left:28px;right:28px;top:84px;bottom:50px;border:14px solid #8d5524;
      border-radius:16px;background:#c8a26a;box-shadow:inset 0 0 40px rgba(0,0,0,.35),0 8px 0 #5d3a16}
    .rail{position:absolute;left:-14px;right:-14px;height:18px;
      background:repeating-linear-gradient(90deg,#5d3a16 0 12px,#b9803f 12px 56px)}
    .rail.t{top:-16px}.rail.b{bottom:-16px}
    .grid{display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(3,1fr);
      gap:14px;padding:22px;height:100%}
    .cell{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;
      background:rgba(255,255,255,.28);border:4px solid #fff;border-radius:16px}
    .cell.vuota{border:3px dashed rgba(93,58,22,.45);background:rgba(93,58,22,.10);box-shadow:none}
    .emo{font-size:70px;line-height:1}
    .rend{font-size:18px;font-weight:bold;margin-top:4px;text-shadow:1px 1px 3px #000}
    .num{position:absolute;top:6px;left:8px;min-width:28px;height:28px;padding:0 6px;border-radius:14px;
      background:#3e2410;color:#ffe9b0;font-size:16px;font-weight:bold;display:flex;align-items:center;justify-content:center}
    .foot{position:absolute;left:0;right:0;bottom:10px;text-align:center;color:#fff;font-size:20px;
      font-weight:bold;text-shadow:2px 2px 4px #000}
  </style></head><body>
    <div class="titolo">🐾 Recinto di ${esc(nome)} · ${animali.length}/${MAX_ANIMALI}</div>
    <div class="pen"><div class="rail t"></div><div class="grid">${celle.join('')}</div><div class="rail b"></div></div>
    <div class="foot">💰 ${fmt(renditaTot)} ${VALUTA}/ora</div>
  </body></html>`

  try {
    return await screenshot(html, { width: 900, height: 640, type: 'jpeg', quality: 92 })
  } catch (e) {
    console.warn('[zoo] browserless recinto fallito:', e?.message || e)
    return null
  }
}

if (global.zooTimers) global.zooTimers.forEach(clearInterval)

global.zooTimers = [
  setInterval(async () => {
    const conn = global.conn
    if (!conn) return
    for (const jid of Object.keys(global.db.data.chats)) {
      if (!jid.endsWith('@g.us')) continue
      const chat = global.db.data.chats[jid]
      if (chat.antizoo) continue
      chat.zooOffer = estraiAnimale()
      try { await inviaOfferta(conn, jid, chat.zooOffer) } catch (e) { console.error(e) }
    }
  }, OFFER_EVERY),

  setInterval(() => {
    for (const user of Object.values(global.db.data.users)) {
      if (!user.animals?.length) continue
      const totale = user.animals.reduce((s, a) => s + (a.rendita ?? RARITA[a.r].rendita), 0)
      user.money = (user.money || 0) + totale
    }
  }, PAY_EVERY)
]
