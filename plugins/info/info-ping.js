// Plugin by elixir, punisher & 888 staff
import speed from 'performance-now'
import process from 'process'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)

const getBaileysVersion = () => {
  for (const pkg of ['@whiskeysockets/baileys', 'baileys']) {
    try {
      return require(`${pkg}/package.json`).version
    } catch {}
  }
  return 'N/D'
}

const uptimeFmt = ms => {
  const d = Math.floor(ms / 86400000)
  const h = Math.floor(ms % 86400000 / 3600000)
  const m = Math.floor(ms % 3600000 / 60000)
  return `${d}g ${h}o ${m}m`
}

const formatBytes = bytes => {
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  while (bytes >= 1024 && i < units.length - 1) {
    bytes /= 1024
    i++
  }
  return `${bytes.toFixed(2)} ${units[i]}`
}

const pingOnce = async conn => {
  const t = speed()
  await conn.query({
    tag: 'iq',
    attrs: { to: '@s.whatsapp.net', type: 'get', xmlns: 'w:p' },
    content: [{ tag: 'ping', attrs: {} }]
  })
  return speed() - t
}

const measurePing = async conn => {
  const samples = []
  for (let i = 0; i < 3; i++) {
    try { samples.push(await pingOnce(conn)) } catch {}
  }
  if (!samples.length) return null
  return {
    avg: samples.reduce((a, b) => a + b, 0) / samples.length,
    min: Math.min(...samples),
    max: Math.max(...samples)
  }
}

let handler = async (m, { conn, usedPrefix }) => {
  const nomeBot = global.nomebot || 'Bot'
  const versioneBot = global.versione || 'N/D'

  const delay = Math.max(0, Date.now() - Number(m.messageTimestamp) * 1000)
  const ping = await measurePing(conn)

  const pingText = ping
    ? `*${ping.avg.toFixed(0)}ms* (min ${ping.min.toFixed(0)} / max ${ping.max.toFixed(0)})`
    : '*N/D*'

  const text = `
⚡ *PING ${nomeBot}*
📡 Ping WhatsApp: ${pingText}
📥 Ritardo messaggio: *${delay}ms*
⏳ Uptime: *${uptimeFmt(process.uptime() * 1000)}*
🏷️ Versione: *${versioneBot}*
🔧 Baileys: *v${getBaileysVersion()}*
🤖 RAM Bot: *${formatBytes(process.memoryUsage().rss)}*
`.trim()

  const buttons = [
    { buttonId: `${usedPrefix}ping`, buttonText: { displayText: '🔄 Ricalcola' }, type: 1 },
    { buttonId: `${usedPrefix}status`, buttonText: { displayText: '⚙️ Stato' }, type: 1 },
    { buttonId: `${usedPrefix}menu`, buttonText: { displayText: '📋 Menu' }, type: 1 }
  ]

  await conn.sendMessage(
    m.chat,
    { text, footer: nomeBot, buttons, headerType: 1 },
    { quoted: m }
  )
}

handler.help = ['ping']
handler.tags = ['info']
handler.command = /^(ping)$/i

export default handler