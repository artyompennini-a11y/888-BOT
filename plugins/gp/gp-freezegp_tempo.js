//Plugin by Elixir, Punisher & 888 staff

let freezeTimers = global.freezeTimers || (global.freezeTimers = {})

let handler = async (m, { conn, command, text, isBotAdmin, isAdmin, usedPrefix }) => {
  if (!m.isGroup) return

  let minutes = 0
  const fromCommand = /^freeze(\d+)$/i.exec(command)
  if (fromCommand) minutes = parseInt(fromCommand[1], 10)
  else minutes = parseInt((text || '').trim(), 10)

  if (!minutes || minutes < 1 || minutes > 1440) {
    return conn.sendMessage(m.chat, {
      text: `❌ Usa: ${usedPrefix}freeze <minuti> (da 1 a 1440)\nEsempio: ${usedPrefix}freeze 5`
    }, { quoted: m })
  }

  if (!isBotAdmin) {
    return conn.sendMessage(m.chat, {
      text: '❌ Il bot non è admin del gruppo, quindi non può chiuderlo.'
    }, { quoted: m })
  }

  const duration = minutes * 60 * 1000

  try {
    await conn.groupSettingUpdate(m.chat, 'announcement')
  } catch (e) {
    console.error('[freeze] chiusura fallita:', e)
    return conn.sendMessage(m.chat, {
      text: `❌ Chiusura non riuscita: ${e?.message || e}`
    }, { quoted: m })
  }

  if (freezeTimers[m.chat]) clearTimeout(freezeTimers[m.chat])

  freezeTimers[m.chat] = setTimeout(async () => {
    try {
      await conn.groupSettingUpdate(m.chat, 'not_announcement')
      await conn.sendMessage(m.chat, {
        text: '🔓 *Gruppo riaperto automaticamente.*'
      })
    } catch (e) {
      console.error('[freeze] riapertura fallita:', e)
    }
    delete freezeTimers[m.chat]
  }, duration)

  await conn.sendMessage(m.chat, {
    text: `🧊 *FREEZE ATTIVATO*

Il gruppo è stato chiuso temporaneamente da un admin.

⏳ Riapertura automatica tra *${minutes}* minuto/i.

🔐 Modalità sicurezza attiva.`
  }, { quoted: m })
}

handler.command = /^freeze\d*$/i
handler.group = true
handler.admin = true

export default handler
