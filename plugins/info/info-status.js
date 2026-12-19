import os from 'os';

const fmtUptime = (s) => {
  s = Math.floor(s);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [d && `${d}g`, h && `${h}h`, m && `${m}m`, `${sec}s`].filter(Boolean).join(' ');
};

const cpuUsage = async () => {
  const snap = () => os.cpus().reduce((a, c) => {
    const t = Object.values(c.times).reduce((x, y) => x + y, 0);
    return { idle: a.idle + c.times.idle, total: a.total + t };
  }, { idle: 0, total: 0 });
  const a = snap();
  await new Promise(r => setTimeout(r, 500));
  const b = snap();
  const total = b.total - a.total;
  return total ? ((1 - (b.idle - a.idle) / total) * 100).toFixed(1) : '0.0';
};

const quality = (ms) =>
  ms < 300 ? '🟢 Ottima' : ms < 800 ? '🟡 Buona' : ms < 1500 ? '🟠 Lenta' : '🔴 Scarsa';

let handler = async (m, { conn }) => {
  const t0 = Date.now();
  const sent = await conn.sendMessage(m.chat, { text: '⏳ Controllo...' }, { quoted: m });
  const ping = Date.now() - t0;

  const mem = process.memoryUsage();
  const rss = (mem.rss / 1024 / 1024).toFixed(1);
  const heapUsed = (mem.heapUsed / 1024 / 1024).toFixed(1);
  const heapTotal = (mem.heapTotal / 1024 / 1024).toFixed(1);

  const sysTotal = os.totalmem();
  const sysUsed = sysTotal - os.freemem();
  const sysPct = ((sysUsed / sysTotal) * 100).toFixed(0);

  let cpuModel = 'N/D';
  try { cpuModel = os.cpus()?.[0]?.model?.trim() || 'N/D'; } catch {}
  const cores = os.cpus()?.length || 1;
  const load = os.loadavg()[0].toFixed(2);
  const cpuPct = await cpuUsage();

  const info =
    `⚙️ *Stato Sistema*\n\n` +
    `• Connessione: ${quality(ping)} (${ping}ms)\n` +
    `• RAM bot: ${heapUsed}MB / ${heapTotal}MB (RSS ${rss}MB)\n` +
    `• RAM sistema: ${(sysUsed / 1024 ** 3).toFixed(2)}GB / ${(sysTotal / 1024 ** 3).toFixed(2)}GB (${sysPct}%)\n` +
    `• CPU: ${cpuModel} (${cores} core)\n` +
    `• Uso CPU: ${cpuPct}% | Load: ${load}\n` +
    `• Uptime bot: ${fmtUptime(process.uptime())}\n` +
    `• Uptime server: ${fmtUptime(os.uptime())}\n` +
    `• Node: ${process.version} (${os.platform()})`;

  await conn.sendMessage(m.chat, { text: info, edit: sent.key });
};

handler.help = ['status'];
handler.tags = ['info'];
handler.command = /^(status)$/i;

export default handler;