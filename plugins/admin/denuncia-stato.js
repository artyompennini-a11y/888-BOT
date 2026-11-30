//plugin by punisher
import { staffGroupJid } from '../utility/ticket.js'

const STATUS_LABELS = {
  aperta: 'Aperta',
  lavorazione: 'In lavorazione',
  risolta: 'Risolta',
  respinta: 'Respinta'
}

const formatDate = ts => new Intl.DateTimeFormat('it-IT', {
  timeZone: 'Europe/Rome',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
}).format(new Date(ts))

const handler = async (m, { conn, args, command, isAdmin, isOwner, isROwner, isMods }) => {
  if (m.chat !== staffGroupJid) {
    return m.reply('⛔ Questo comando è disponibile solo nel gruppo staff.')
  }
  if (!isAdmin && !isOwner && !isROwner && !isMods) {
    return m.reply('⛔ Comando riservato allo staff.')
  }
  if (!global.db?.data) {
    return m.reply('❌ Archivio denunce non disponibile.')
  }

  const reports = global.db.data.moderationReports || {}
  const subcommand = String(args[0] || '').toLowerCase()
  const commandName = String(command || '').toLowerCase()

  if (commandName === 'denuncialist' || subcommand === 'lista' || args.length === 0) {
    const entries = Object.values(reports)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 15)
    if (!entries.length) return m.reply('📭 Non ci sono denunce registrate.')

    return m.reply(
      `📋 *ULTIME DENUNCE*\n\n` +
      entries.map(report =>
        `• \`${report.id}\` — *${STATUS_LABELS[report.status] || report.status}*\n` +
        `  ${report.chatName || 'Chat'} · @${String(report.target || '').split('@')[0]}\n` +
        `  ${formatDate(report.createdAt)}`
      ).join('\n\n')
    )
  }

  const offset = subcommand === 'stato' ? 1 : 0
  if (args.length < offset + 2) {
    return m.reply(
      '⚠️ Uso:\n' +
      '• `.denuncialist`\n' +
      '• `.denunciastato <id> <aperta|lavorazione|risolta|respinta> [nota]`'
    )
  }

  const id = String(args[offset]).toUpperCase()
  const status = String(args[offset + 1]).toLowerCase().replace(/^in[_-]?/, '')
  const report = reports[id]
  if (!report) return m.reply(`❌ Denuncia \`${id}\` non trovata.`)
  if (!STATUS_LABELS[status]) {
    return m.reply('⚠️ Stato non valido. Usa: aperta, lavorazione, risolta o respinta.')
  }

  const note = args.slice(offset + 2).join(' ').trim().slice(0, 300)
  const now = Date.now()
  report.status = status
  report.updatedAt = now
  report.history ??= []
  report.history.push({ status, actor: m.sender, at: now, note })
  if (report.history.length > 20) report.history.splice(0, report.history.length - 20)
  global.markDbDirty?.()

  let notifiedReporter = true
  try {
    await conn.sendMessage(report.reporter, {
      text:
        `📣 *Aggiornamento sulla tua denuncia*\n` +
        `🆔 Pratica: \`${id}\`\n` +
        `📌 Stato: *${STATUS_LABELS[status]}*` +
        (note ? `\n📝 Nota: ${note}` : '')
    })
  } catch (error) {
    notifiedReporter = false
    console.error('[DENUNCIA] Notifica al segnalante non riuscita:', error?.message || error)
  }

  return m.reply(
    `✅ Pratica \`${id}\` aggiornata: *${STATUS_LABELS[status]}*.` +
    (note ? `\n📝 Nota: ${note}` : '') +
    (notifiedReporter ? '' : '\n⚠️ Non è stato possibile avvisare in privato il segnalante.')
  )
}

handler.help = ['denuncialist', 'denunciastato <id> <stato> [nota]']
handler.tags = ['admin']
handler.command = /^(denuncialist|denunciastato)$/i
handler.group = true
handler.mods = true

export default handler
