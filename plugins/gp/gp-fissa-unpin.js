//Plugin by Elixir, Punisher & 888 staff

import { Buffer } from 'buffer';

const DURATE = {
  '24h': 86400,
  '7g': 604800,
  '30g': 2592000,
};

// Messaggi fissati dal bot (si azzera al riavvio), serve per .unpinall
const fissati = new Map();

// Chiave del messaggio a cui si sta rispondendo
function chiaveQuotata(m) {
  const ctx = m.msg?.contextInfo;
  const id = ctx?.stanzaId || m.quoted?.id;
  if (!id) return null;

  const key = { remoteJid: m.chat, id, fromMe: m.quoted.fromMe || false };
  const participant = ctx?.participant || m.quoted.sender;
  if (participant) key.participant = participant;
  return key;
}

const handler = async (m, { conn, args, command }) => {
  const cmd = command.toLowerCase();

  if (['unpinall', 'defissatutti'].includes(cmd)) {
    const lista = fissati.get(m.chat);
    if (!lista?.size) return m.reply('𝐍𝐞𝐬𝐬𝐮𝐧 𝐦𝐞𝐬𝐬𝐚𝐠𝐠𝐢𝐨 𝐝𝐚 𝐝𝐞𝐟𝐢𝐬𝐬𝐚𝐫𝐞');

    try {
      for (const [id, key] of lista) {
        await conn.sendMessage(m.chat, { pin: key, type: 2 });
        lista.delete(id);
      }
      return m.reply('✅ 𝐌𝐞𝐬𝐬𝐚𝐠𝐠𝐢 𝐝𝐞𝐟𝐢𝐬𝐬𝐚𝐭𝐢');
    } catch (e) {
      console.error('Errore durante unpinall:', e);
      return m.reply(`${global.errore}`);
    }
  }

  if (['unpin', 'defissa'].includes(cmd)) {
    if (!m.quoted) return m.reply('𝐑𝐢𝐬𝐩𝐨𝐧𝐝𝐢 𝐚𝐥 𝐦𝐞𝐬𝐬𝐚𝐠𝐠𝐢𝐨 𝐝𝐚 𝐝𝐞𝐟𝐢𝐬𝐬𝐚𝐫𝐞');

    const key = chiaveQuotata(m);
    if (!key) return m.reply(`${global.errore}`);

    try {
      await conn.sendMessage(m.chat, { pin: key, type: 2 });
      fissati.get(m.chat)?.delete(key.id);
      return m.reply('✅ 𝐌𝐞𝐬𝐬𝐚𝐠𝐠𝐢𝐨 𝐝𝐞𝐟𝐢𝐬𝐬𝐚𝐭𝐨 𝐜𝐨𝐧 𝐬𝐮𝐜𝐜𝐞𝐬𝐬𝐨');
    } catch (e) {
      console.error('Errore durante lo sblocco:', e);
      return m.reply(`${global.errore}`);
    }
  }

  if (cmd === 'pinfinal') {
    const [secondsRaw, base64Key] = args;
    const seconds = parseInt(secondsRaw);
    let key;

    try {
      if (!Object.values(DURATE).includes(seconds)) throw new Error('Durata non valida.');
      if (!base64Key) throw new Error('Chiave del messaggio mancante (Base64).');
      key = JSON.parse(Buffer.from(base64Key, 'base64').toString('utf8'));
      if (key.remoteJid !== m.chat) throw new Error('Chiave di un\'altra chat.');
    } catch (e) {
      console.error('Errore nella decodifica della chiave o durata non valida:', e);
      return m.reply(`${global.errore}`);
    }

    try {
      await conn.sendMessage(m.chat, { pin: key, type: 1, time: seconds });
      if (!fissati.has(m.chat)) fissati.set(m.chat, new Map());
      fissati.get(m.chat).set(key.id, key);
      const label = Object.entries(DURATE).find(([, s]) => s === seconds)[0];
      return m.reply(`📌 𝐌𝐞𝐬𝐬𝐚𝐠𝐠𝐢𝐨 𝐟𝐢𝐬𝐬𝐚𝐭𝐨 𝐩𝐞𝐫 ${label}.`);
    } catch (e) {
      console.error('Errore durante il pin finale:', e);
      return m.reply(`${global.errore}`);
    }
  }

  // .pin / .fissa
  const text = args.join(' ');

  if (m.quoted && !text) {
    const key = chiaveQuotata(m);
    if (!key) return m.reply(`${global.errore}`);
    return inviaBottoniDurata(conn, m.chat, key);
  }

  if (text) {
    try {
      const sent = await conn.sendMessage(m.chat, { text }, { quoted: m });
      if (!sent?.key) throw new Error('Impossibile ottenere la chiave del messaggio inviato.');
      return inviaBottoniDurata(conn, m.chat, sent.key);
    } catch (e) {
      console.error('Errore durante l\'invio del messaggio:', e);
      return m.reply(`${global.errore}`);
    }
  }

  return m.reply('𝐑𝐢𝐬𝐩𝐨𝐧𝐝𝐢 𝐚𝐝 𝐮𝐧 𝐦𝐞𝐬𝐬𝐚𝐠𝐠𝐢𝐨 𝐨 𝐬𝐜𝐫𝐢𝐯𝐢𝐥𝐨 𝐩𝐞𝐫 𝐟𝐢𝐬𝐬𝐚𝐫𝐥𝐨');
};

async function inviaBottoniDurata(conn, chat, key) {
  const base64Key = Buffer.from(JSON.stringify(key)).toString('base64');

  const buttons = Object.entries(DURATE).map(([label, seconds]) => ({
    buttonId: `.pinfinal ${seconds} ${base64Key}`,
    buttonText: { displayText: `⏱️ ${label}` },
    type: 1,
  }));

  try {
    await conn.sendMessage(chat, {
      text: '⏱️𝐏𝐞𝐫 𝐪𝐮𝐚𝐧𝐭𝐨 𝐭𝐞𝐦𝐩𝐨 𝐯𝐮𝐨𝐢 𝐟𝐢𝐬𝐬𝐚𝐫𝐞 𝐢𝐥 𝐦𝐞𝐬𝐬𝐚𝐠𝐠𝐢𝐨?',
      buttons,
      footer: '',
      headerType: 1,
    });
  } catch (e) {
    console.error('Errore durante l\'invio dei bottoni:', e);
  }
}

handler.command = ['pin', 'pinna', 'fissa', 'fissamsg', 'unpin', 'defissa', 'unpinall', 'defissatutti', 'pinfinal'];
handler.tags = ['gruppo'];
handler.help = ['fissa', 'unpin/unpinall'];
handler.group = true;
handler.admin = true;
handler.mods = true;
handler.botAdmin = true;

export default handler;
