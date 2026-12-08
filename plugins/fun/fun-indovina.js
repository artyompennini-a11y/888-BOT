// Plugin by Elixir & 888 staff

const paroleFacili = ['casa', 'cane', 'gatto', 'sole', 'luna', 'mare', 'monte', 'fiore', 'pane', 'acqua']
const paroleMedie = ['pizza', 'computer', 'telefono', 'bicicletta', 'automobile', 'spiaggia', 'montagna', 'cioccolato', 'pomodoro', 'finestra']
const paroleDifficili = ['catamarano', 'semaforo', 'piattaforma', 'elicottero', 'paracadute', 'frigorifero', 'candeliere', 'scaffalatura', 'trampolino', 'architettura']

const MAX_ERRORI = 6

const GUESS_REGEX = /^[^\w\s]?\s*indovina\s+(lettera|parola)\s+(\S+)/i

const statoValido = (g) =>
  !!g && g.attiva === true && typeof g.parola === 'string' && Array.isArray(g.lettere)

const mostra = (g) =>
  g.parola.split('').map(l => g.lettere.includes(l) ? l : '_').join(' ')

const nuovoGioco = (parola, difficolta) =>
  ({ attiva: true, parola, difficolta, lettere: [], errori: 0, mosse: 0 })

let handler = async (m, { conn, usedPrefix, command, text }) => {
  const chat = global.db.data.chats[m.chat]

  if (!statoValido(chat.indovina)) chat.indovina = { attiva: false }

  if (/^(lettera|parola)\b/i.test(text || '')) {
    if (!chat.indovina.attiva) {
      return m.reply(`⚠️ Nessuna partita in corso. Avviane una con *${usedPrefix}indovina*`)
    }
    return
  }

  if (chat.indovina.attiva) {
    return m.reply(
      `⚠️ *Una partita di "Indovina la Parola" è già in corso!*\n\n` +
      `📝 *${mostra(chat.indovina)}*\n\n` +
      `Usa ${usedPrefix}indovina lettera *[lettera]* o ${usedPrefix}indovina parola *[parola]*`
    )
  }

  let pool = paroleFacili
  let diff = '🟢 Facile'
  if (/medio/i.test(command)) { pool = paroleMedie; diff = '🟡 Media' }
  if (/difficile/i.test(command)) { pool = paroleDifficili; diff = '🔴 Difficile' }

  const parola = pool[Math.floor(Math.random() * pool.length)]
  chat.indovina = nuovoGioco(parola, diff)

  await m.reply(
    `🕵️ *INDOVINA LA PAROLA!*\n\n` +
    `📝 *Parola:* ${mostra(chat.indovina)}\n` +
    `ℹ️ *Difficoltà:* ${diff}\n\n` +
    `Regole:\n` +
    `• ${usedPrefix}indovina lettera *[lettera]*\n` +
    `• ${usedPrefix}indovina parola *[parola]*\n` +
    `• Hai *${MAX_ERRORI} errori* al massimo\n\n` +
    `🎮 Buona fortuna!`
  )
}

handler.before = async function (m, { conn }) {
  if (!m.isGroup || !m.text) return false

  const gioco = global.db.data.chats[m.chat]?.indovina
  if (!statoValido(gioco)) return false

  const match = m.text.trim().match(GUESS_REGEX)
  if (!match) return false

  const tipo = match[1].toLowerCase()
  const valore = match[2].toLowerCase()

  const vittoria = async () => {
    gioco.attiva = false
    const name = await conn.getName(m.sender)
    await m.reply(
      `🎉 *PAROLA INDOVINATA!*\n\n` +
      `🏆 *Vincitore:* ${name}\n` +
      `📝 *Parola:* ${gioco.parola}\n` +
      `✏️ *Mosse totali:* ${gioco.mosse}`
    )
  }

  const sconfitta = async () => {
    gioco.attiva = false
    await m.reply(
      `💀 *TENTATIVI ESAURITI!*\n\n` +
      `❌ *Risposta corretta:* ${gioco.parola}\n\n` +
      `Riprova con .indovina!`
    )
  }

  if (tipo === 'lettera') {
    const lettera = valore.charAt(0)

    if (!/[a-z]/.test(lettera)) {
      await m.reply('⚠️ Inserisci una lettera valida (a-z).')
      return true
    }

    if (gioco.lettere.includes(lettera)) {
      await m.reply(`⚠️ *La lettera "${lettera}" è già stata provata!*`)
      return true
    }

    gioco.lettere.push(lettera)
    gioco.mosse++

    if (gioco.parola.includes(lettera)) {
      if (!mostra(gioco).includes('_')) {
        await vittoria()
        return true
      }
      await m.reply(`✅ *La lettera "${lettera}" è nella parola!*\n\n📝 *${mostra(gioco)}*\n💀 *Errori:* ${gioco.errori}/${MAX_ERRORI}`)
      return true
    }

    gioco.errori++
    if (gioco.errori >= MAX_ERRORI) {
      await sconfitta()
      return true
    }
    await m.reply(`❌ *La lettera "${lettera}" non c'è!*\n\n📝 *${mostra(gioco)}*\n💀 *Errori:* ${gioco.errori}/${MAX_ERRORI}`)
    return true
  }

  gioco.mosse++

  if (valore === gioco.parola) {
    await vittoria()
    return true
  }

  gioco.errori++
  if (gioco.errori >= MAX_ERRORI) {
    await sconfitta()
    return true
  }
  await m.reply(`❌ *La parola "${valore}" non è corretta!*\n\n💀 *Errori:* ${gioco.errori}/${MAX_ERRORI}`)
  return true
}

handler.help = ['indovina', 'indovinamedio', 'indovinadifficile']
handler.tags = ['giochi']
handler.command = /^(indovina|indovinamedio|indovinadifficile)$/i
handler.group = true

export default handler
