//plugin by punisher
import { randomBytes } from 'node:crypto'
import moment from 'moment-timezone'

const TIME_ZONE = 'Europe/Rome'
const REMINDER_BEFORE_MS = 15 * 60 * 1000
const MAX_ACTIVE_EVENTS = 20
const REMINDER_INTERVAL_MS = 30 * 1000
const REMINDER_ERROR_LOG_INTERVAL_MS = 5 * 60 * 1000
const reminderErrorLogTimes = new Map()

const formatDate = timestamp =>
  moment(timestamp).tz(TIME_ZONE).locale('it').format('dddd D MMMM YYYY [alle] HH:mm')

const createEventId = () =>
  `E-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`

const getEvents = chat => {
  const chatData = global.db?.data?.chats?.[chat]
  if (!chatData) return []
  if (!Array.isArray(chatData.calendarEvents)) chatData.calendarEvents = []
  return chatData.calendarEvents
}

const findEvent = (events, id) =>
  events.find(event =>
    typeof event?.id === 'string' &&
    event.id.toUpperCase() === String(id || '').toUpperCase()
  )

const normalizeSender = (conn, sender) => {
  const decoded = typeof conn?.decodeJid === 'function' ? conn.decodeJid(sender) : sender
  return typeof decoded === 'string' && decoded ? decoded : sender
}

let reminderScanRunning = false

export async function scanEventReminders() {
  if (reminderScanRunning || !global.conn || !global.db?.data?.chats) return
  reminderScanRunning = true
  try {
    const now = Date.now()
    for (const [chat, chatData] of Object.entries(global.db.data.chats)) {
      if (!Array.isArray(chatData?.calendarEvents)) continue
      for (const event of chatData.calendarEvents) {
        if (!event || event.cancelledAt || event.reminderSentAt) continue
        if (!Number.isFinite(event.startsAt) || now >= event.startsAt) continue
        if (now < event.startsAt - REMINDER_BEFORE_MS) continue

        const attendees = Array.isArray(event.rsvps?.going) ? event.rsvps.going : []
        const mentions = [...new Set(attendees)]
        const text =
          `⏰ *PROMEMORIA EVENTO*\n` +
          `📌 ${event.title}\n` +
          `🕒 ${formatDate(event.startsAt)}\n` +
          `✅ Partecipanti: ${attendees.length}` +
          (mentions.length ? `\n\n${mentions.map(jid => `@${jid.split('@')[0]}`).join(' ')}` : '')

        try {
          await global.conn.sendMessage(chat, { text, mentions })
          event.reminderSentAt = Date.now()
          global.markDbDirty?.()
        } catch (error) {
          const errorKey = `${chat}:${event.id}`
          const lastLog = reminderErrorLogTimes.get(errorKey) || 0
          if (Date.now() - lastLog >= REMINDER_ERROR_LOG_INTERVAL_MS) {
            reminderErrorLogTimes.set(errorKey, Date.now())
            console.error(`[EVENTI] Promemoria non inviato (${event.id}, ${chat}):`, error?.message || error)
          }
        }
      }
    }
  } finally {
    reminderScanRunning = false
  }
}

if (!global.calendarEventReminderTimer) {
  global.calendarEventReminderTimer = setInterval(() => {
    scanEventReminders().catch(error =>
      console.error('[EVENTI] Errore durante il controllo promemoria:', error?.message || error)
    )
  }, REMINDER_INTERVAL_MS)
  global.calendarEventReminderTimer.unref?.()
}

const handler = async (m, { conn, text, args, isAdmin, isOwner, isROwner, isMods }) => {
  if (!m.isGroup) return m.reply('❌ Questo comando funziona solo nei gruppi.')
  if (!global.db?.data) return m.reply('❌ Archivio eventi non disponibile.')

  const input = String(text || args?.join(' ') || '').trim()
  const [action = '', ...rest] = input.split(/\s+/)
  const subcommand = action.toLowerCase()
  const events = getEvents(m.chat)
  const sender = normalizeSender(conn, m.sender)
  const isStaff = isAdmin || isOwner || isROwner || isMods

  if (subcommand === 'crea') {
    const [date, time, ...titleParts] = rest
    const title = titleParts.join(' ').trim()
    const startText = `${date || ''} ${time || ''}`
    const startsAt = moment.tz(startText, 'YYYY-MM-DD HH:mm', TIME_ZONE)
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date || '') ||
      !/^\d{2}:\d{2}$/.test(time || '') ||
      !startsAt.isValid() ||
      startsAt.format('YYYY-MM-DD HH:mm') !== startText ||
      startsAt.valueOf() <= Date.now() ||
      !title ||
      title.length > 120
    ) {
      return m.reply(
        '⚠️ Formato: `.evento crea <AAAA-MM-GG> <HH:mm> <titolo>`\n' +
        'Esempio: `.evento crea 2026-12-20 19:30 Cena di gruppo`'
      )
    }

    const now = Date.now()
    const chatData = global.db.data.chats[m.chat] ??= {}
    chatData.calendarEvents = events.filter(event =>
      event?.startsAt >= now - 7 * 24 * 60 * 60 * 1000 && !event?.cancelledAt
    )
    const activeEvents = chatData.calendarEvents.filter(event => event.startsAt > now)
    if (activeEvents.length >= MAX_ACTIVE_EVENTS) {
      return m.reply(`⚠️ Ci sono già ${MAX_ACTIVE_EVENTS} eventi futuri in questo gruppo.`)
    }

    const event = {
      id: createEventId(),
      title,
      startsAt: startsAt.valueOf(),
      createdBy: sender,
      createdAt: now,
      rsvps: { going: [], maybe: [] },
      reminderSentAt: null,
      cancelledAt: null
    }
    chatData.calendarEvents.push(event)
    global.markDbDirty?.()
    return m.reply(
      `✅ *Evento creato*\n🆔 \`${event.id}\`\n📌 ${event.title}\n🕒 ${formatDate(event.startsAt)}\n\n` +
      `Adesioni: \`.evento partecipo ${event.id}\` · \`.evento forse ${event.id}\``
    )
  }

  if (subcommand === 'lista' || subcommand === 'list') {
    const upcoming = events
      .filter(event => event && !event.cancelledAt && event.startsAt > Date.now())
      .sort((a, b) => a.startsAt - b.startsAt)
      .slice(0, 10)
    if (!upcoming.length) return m.reply('📭 Non ci sono eventi futuri in questo gruppo.')

    return m.reply(
      `📅 *PROSSIMI EVENTI*\n\n` +
      upcoming.map(event =>
        `• \`${event.id}\` — *${event.title}*\n` +
        `  🕒 ${formatDate(event.startsAt)}\n` +
        `  ✅ ${event.rsvps?.going?.length || 0} · ❔ ${event.rsvps?.maybe?.length || 0}`
      ).join('\n\n')
    )
  }

  if (!['partecipo', 'si', 'sì', 'forse', 'no', 'annulla'].includes(subcommand)) {
    return m.reply(
      '📅 *Comandi evento*\n' +
      '• `.evento crea <AAAA-MM-GG> <HH:mm> <titolo>`\n' +
      '• `.evento lista`\n' +
      '• `.evento partecipo <id>` / `.evento forse <id>` / `.evento no <id>`\n' +
      '• `.evento annulla <id>`'
    )
  }

  const id = rest[0]
  const event = id ? findEvent(events, id) : null
  if (!event || event.cancelledAt) {
    return m.reply('⚠️ Evento non trovato. Usa `.evento lista` per vedere quelli futuri.')
  }

  if (['partecipo', 'si', 'sì', 'forse', 'no'].includes(subcommand)) {
    if (event.startsAt <= Date.now()) {
      return m.reply('⚠️ Le adesioni sono chiuse: l’evento è già iniziato.')
    }
    event.rsvps ??= { going: [], maybe: [] }
    event.rsvps.going = Array.isArray(event.rsvps.going) ? event.rsvps.going : []
    event.rsvps.maybe = Array.isArray(event.rsvps.maybe) ? event.rsvps.maybe : []
    event.rsvps.going = event.rsvps.going.filter(jid => jid !== sender)
    event.rsvps.maybe = event.rsvps.maybe.filter(jid => jid !== sender)
    if (subcommand === 'partecipo' || subcommand === 'si' || subcommand === 'sì') {
      event.rsvps.going.push(sender)
    } else if (subcommand === 'forse') {
      event.rsvps.maybe.push(sender)
    }
    global.markDbDirty?.()
    const response = subcommand === 'no'
      ? 'Hai ritirato la tua adesione.'
      : subcommand === 'forse'
        ? 'Segnato come forse.'
        : 'Adesione registrata.'
    return m.reply(`✅ ${response}\n📌 ${event.title}`)
  }

  if (subcommand === 'annulla') {
    if (event.createdBy !== sender && !isStaff) {
      return m.reply('⛔ Solo chi ha creato l’evento o lo staff può annullarlo.')
    }
    event.cancelledAt = Date.now()
    event.cancelledBy = sender
    global.markDbDirty?.()
    return m.reply(`🗑️ Evento \`${event.id}\` annullato: *${event.title}*.`)
  }

  return m.reply('⚠️ Comando evento non riconosciuto.')
}

handler.help = [
  'evento crea <AAAA-MM-GG> <HH:mm> <titolo>',
  'evento lista',
  'evento partecipo|forse|no <id>',
  'evento annulla <id>'
]
handler.tags = ['group', 'utility']
handler.command = /^(evento|eventi)$/i
handler.group = true

export default handler
