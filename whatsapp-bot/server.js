require('dotenv').config();
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const pino = require('pino');
const QRCode = require('qrcode');
const {
  default: makeWASocket,
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');

const PORT = Number(process.env.PORT || 4546);
const API_URL = String(process.env.CLINICAVENDE_API_URL || '').trim();
const API_TOKEN = String(process.env.CLINICAVENDE_API_TOKEN || '').trim();
const AUTH_DIR = path.join(__dirname, 'auth_info');
const LOG_DIR = path.join(__dirname, 'logs');
const CONFIG_FILE = path.join(__dirname, 'config.json');

fs.mkdirSync(LOG_DIR, { recursive: true });

function loadConfig() {
  const defaults = {
    autoMode: String(process.env.AUTO_MODE || 'true').toLowerCase() === 'true',
    sendStartHour: process.env.SEND_START_HOUR || '08:00',
    checkIntervalMinutes: Math.max(1, Number(process.env.CHECK_INTERVAL_MINUTES || 5)),
    delayMs: Math.max(5000, Number(process.env.DELAY_BETWEEN_MESSAGES_MS || 6000)),
  };
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return { ...defaults, ...JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) };
    }
  } catch {}
  return defaults;
}

let config = loadConfig();
function saveConfig(next) {
  config = { ...config, ...next };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

const memoryLogs = [];
function log(msg) {
  const now = new Date();
  const stamp = now.toISOString();
  const line = `[${stamp}] ${msg}`;
  console.log(line);
  memoryLogs.unshift(line);
  if (memoryLogs.length > 200) memoryLogs.length = 200;
  try {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(now);
    fs.appendFileSync(path.join(LOG_DIR, `${day}.log`), line + '\n');
  } catch {}
}

let sock = null;
let status = 'disconnected'; // disconnected | qr | connected
let qrDataUrl = null;
let connectedPhone = null;
let queueItems = [];
let lastQueueCheck = null;
let lastQueueError = null;
let isSending = false;
let manualDisconnect = false;

function currentBrHourMinute() {
  const fmt = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return fmt.format(new Date());
}

function isAfterStartHour() {
  return currentBrHourMinute() >= (config.sendStartHour || '08:00');
}

function randomAntiBlockDelay() {
  return 5000 + Math.floor(Math.random() * 3001);
}

async function apiRequest(method, body) {
  if (!API_URL || !API_TOKEN) {
    throw new Error('CLINICAVENDE_API_URL ou CLINICAVENDE_API_TOKEN ausentes no .env');
  }
  const res = await fetch(API_URL, {
    method,
    headers: {
      Authorization: `Bearer ${API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${json?.error || text.slice(0, 200)}`);
  }
  return json;
}

async function sendHeartbeat(connected) {
  try {
    await apiRequest('POST', {
      action: 'heartbeat',
      connected,
      phoneNumber: connected ? connectedPhone : null,
    });
    log(`Heartbeat enviado (connected=${connected}, phone=${connectedPhone || '-'})`);
  } catch (err) {
    log(`Falha heartbeat: ${err.message}`);
  }
}

async function resolveJid(phoneRaw) {
  const digits = String(phoneRaw || '').replace(/\D/g, '');
  if (!digits) return null;
  const full = digits.startsWith('55') ? digits : `55${digits}`;
  const candidates = [full];
  // Celular BR com 13 dígitos (55 + DDD + 9 + 8 dígitos) -> tenta também sem o 9º dígito
  if (full.length === 13 && full[4] === '9') {
    candidates.push(full.slice(0, 4) + full.slice(5));
  }
  for (const c of candidates) {
    const jid = `${c}@s.whatsapp.net`;
    const check = await sock.onWhatsApp(jid).catch(() => []);
    if (Array.isArray(check) && check[0]?.exists) {
      return check[0].jid || jid;
    }
  }
  return null;
}

async function sendSingleItem(item) {
  if (status !== 'connected' || !sock) {
    throw new Error('WhatsApp não conectado.');
  }
  const jid = await resolveJid(item.phone);
  if (!jid) {
    throw new Error(`Número não encontrado no WhatsApp: ${item.phone}`);
  }
  await sock.sendMessage(jid, { text: item.message });
  log(`Enviado [${item.kind}] para ${item.recipientName} (${item.phone})`);
  await apiRequest('POST', {
    action: 'ack',
    jobKey: item.jobKey,
    kind: item.kind,
    companyId: item.clinicId,
    clinicId: item.clinicId,
    proposalId: item.proposalId || null,
    recipientPhone: item.phone,
    payloadPreview: item.message.slice(0, 180),
  });
  queueItems = queueItems.filter((q) => q.jobKey !== item.jobKey);
}

async function fetchQueue(autoDispatch = false) {
  lastQueueCheck = new Date().toISOString();
  try {
    const data = await apiRequest('GET');
    queueItems = Array.isArray(data?.items) ? data.items : [];
    lastQueueError = null;
    log(`Fila verificada: ${queueItems.length} item(ns) pendente(s).`);

    if (autoDispatch && config.autoMode && status === 'connected' && isAfterStartHour() && queueItems.length > 0) {
      await sendAllPending();
    }
  } catch (err) {
    lastQueueError = err.message;
    log(`Erro ao consultar fila (${API_URL}): ${err.message}`);
  }
}

async function sendAllPending() {
  if (isSending || status !== 'connected') return;
  isSending = true;
  try {
    const snapshot = [...queueItems];
    for (const item of snapshot) {
      try {
        await sendSingleItem(item);
      } catch (err) {
        log(`Falha ao enviar ${item.jobKey} (${item.phone}): ${err.message}`);
      }
      await new Promise((r) => setTimeout(r, randomAntiBlockDelay()));
    }
  } finally {
    isSending = false;
  }
}

async function startWhatsApp() {
  manualDisconnect = false;
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const { version } = await fetchLatestBaileysVersion().catch(() => ({ version: undefined }));

  sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      status = 'qr';
      qrDataUrl = await QRCode.toDataURL(qr);
      log('Novo QR Code gerado — escaneie em http://localhost:' + PORT);
    }
    if (connection === 'open') {
      status = 'connected';
      qrDataUrl = null;
      const rawId = sock?.user?.id || '';
      connectedPhone = rawId.split(':')[0].split('@')[0] || null;
      log(`WhatsApp conectado! Número: ${connectedPhone || 'desconhecido'}`);
      await sendHeartbeat(true);
      await fetchQueue(true);
    }
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      status = 'disconnected';
      qrDataUrl = null;
      log(`Conexão encerrada (statusCode=${code || 'n/a'}).`);
      await sendHeartbeat(false);
      if (!manualDisconnect && code !== DisconnectReason.loggedOut) {
        setTimeout(() => startWhatsApp().catch((e) => log(`Erro reconexão: ${e.message}`)), 5000);
      }
    }
  });
}

async function disconnectAndReset() {
  manualDisconnect = true;
  try {
    await sock?.logout();
  } catch {}
  try {
    sock?.end();
  } catch {}
  sock = null;
  status = 'disconnected';
  connectedPhone = null;
  qrDataUrl = null;
  fs.rmSync(AUTH_DIR, { recursive: true, force: true });
  log('Sessão desconectada e auth_info limpa. Gerando novo QR Code...');
  await sendHeartbeat(false);
  setTimeout(() => startWhatsApp().catch((e) => log(`Erro restart WA: ${e.message}`)), 1500);
}

const HTML = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>ClínicaVende — Robô WhatsApp (Porta ${PORT})</title>
<style>
  body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#f7f6f2;color:#152221;margin:0;padding:24px}
  .wrap{max-width:980px;margin:0 auto;display:grid;gap:16px}
  .card{background:#fff;border:1px solid #e5e2d9;border-radius:14px;padding:20px}
  h1{margin:0;font-size:22px} h2{margin:0 0 10px;font-size:16px}
  .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
  .badge{padding:5px 12px;border-radius:99px;font-size:12px;font-weight:700}
  .ok{background:#dcfce7;color:#166534}.wait{background:#fef3c7;color:#92400e}.off{background:#fee2e2;color:#991b1b}
  button{background:#0f766e;color:#fff;border:none;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer}
  button.sec{background:#fff;color:#152221;border:1px solid #d9d5cb}
  button.danger{background:#dc2626}
  input{border:1px solid #d9d5cb;border-radius:8px;padding:7px 10px}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th,td{text-align:left;padding:8px;border-bottom:1px solid #efede7;vertical-align:top}
  pre{background:#111827;color:#e5e7eb;padding:12px;border-radius:10px;max-height:220px;overflow:auto;font-size:12px;margin:0}
</style>
</head>
<body>
<div class="wrap">
  <div class="card row" style="justify-content:space-between">
    <div>
      <h1>ClínicaVende — Robô WhatsApp</h1>
      <small id="apiInfo" style="color:#5d6a68"></small>
    </div>
    <div class="row">
      <span id="statusBadge" class="badge off">Desconectado</span>
      <button class="danger" onclick="post('/api/disconnect')">Desconectar / Novo QR</button>
    </div>
  </div>

  <div class="card" id="qrBox" style="display:none;text-align:center">
    <h2>Escaneie o QR Code no WhatsApp</h2>
    <img id="qrImg" style="width:240px;height:240px" />
  </div>

  <div class="card row" style="justify-content:space-between">
    <div class="row">
      <label><input type="checkbox" id="autoMode" onchange="saveCfg()"> Modo Automático</label>
      <label>Início diário: <input type="time" id="startHour" onchange="saveCfg()"></label>
      <label>Intervalo (min): <input type="number" id="intervalMin" min="1" style="width:65px" onchange="saveCfg()"></label>
    </div>
    <div class="row">
      <button class="sec" onclick="post('/api/check')">Verificar fila agora</button>
      <button onclick="post('/api/send-all')">Enviar todos pendentes</button>
    </div>
  </div>

  <div class="card">
    <h2>Enviar mensagem de teste</h2>
    <div class="row">
      <input id="testPhone" placeholder="5549999999999" />
      <input id="testMsg" style="flex:1;min-width:220px" value="Teste do Robô WhatsApp ClínicaVende ✅" />
      <button onclick="sendTest()">Enviar teste</button>
    </div>
  </div>

  <div class="card">
    <h2 id="queueTitle">Fila pendente (0)</h2>
    <div id="queueErr" style="color:#b91c1c;font-size:12px;margin-bottom:8px"></div>
    <table><thead><tr><th>Clínica</th><th>Tipo</th><th>Destinatário</th><th>Telefone</th><th>Prévia</th><th></th></tr></thead>
    <tbody id="queueBody"></tbody></table>
  </div>

  <div class="card">
    <h2>Logs recentes</h2>
    <pre id="logs"></pre>
  </div>
</div>
<script>
const labels={proposal_followup:'Follow-up',patient_recall:'Retorno',review_invite:'Avaliação'};
async function post(url,body){await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):'{}'});refresh();}
async function saveCfg(){await post('/api/config',{autoMode:document.getElementById('autoMode').checked,sendStartHour:document.getElementById('startHour').value,checkIntervalMinutes:Number(document.getElementById('intervalMin').value||5)});}
async function sendTest(){await post('/api/test',{phone:document.getElementById('testPhone').value,message:document.getElementById('testMsg').value});}
async function refresh(){
  const s=await (await fetch('/api/state')).json();
  document.getElementById('apiInfo').textContent='API: '+(s.apiUrl||'(não configurada)')+' • Número: '+(s.connectedPhone||'-');
  const b=document.getElementById('statusBadge');
  b.textContent=s.status==='connected'?'Conectado':s.status==='qr'?'Aguardando QR Code':'Desconectado';
  b.className='badge '+(s.status==='connected'?'ok':s.status==='qr'?'wait':'off');
  const qbox=document.getElementById('qrBox');
  qbox.style.display=s.qrDataUrl?'block':'none';
  if(s.qrDataUrl)document.getElementById('qrImg').src=s.qrDataUrl;
  document.getElementById('autoMode').checked=s.config.autoMode;
  document.getElementById('startHour').value=s.config.sendStartHour;
  document.getElementById('intervalMin').value=s.config.checkIntervalMinutes;
  document.getElementById('queueTitle').textContent='Fila pendente ('+s.queueItems.length+')';
  document.getElementById('queueErr').textContent=s.lastQueueError||'';
  document.getElementById('queueBody').innerHTML=s.queueItems.map(it=>
    '<tr><td>'+it.clinicName+'</td><td>'+(labels[it.kind]||it.kind)+'</td><td>'+it.recipientName+'</td><td>'+it.phone+'</td><td>'+it.message.slice(0,90)+'...</td><td><button onclick="post(\\'/api/send-one\\',{jobKey:\\''+it.jobKey+'\\'})">Enviar</button></td></tr>'
  ).join('')||'<tr><td colspan="6" style="text-align:center;color:#6b7280">Fila vazia</td></tr>';
  document.getElementById('logs').textContent=s.logs.slice(0,40).join('\\n');
}
refresh();setInterval(refresh,3000);
</script>
</body></html>`;

const server = http.createServer(async (req, res) => {
  const url = req.url || '/';
  const sendJson = (code, obj) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
  };
  const readBody = () =>
    new Promise((resolve) => {
      let data = '';
      req.on('data', (c) => (data += c));
      req.on('end', () => {
        try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); }
      });
    });

  if (req.method === 'GET' && url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(HTML);
  }
  if (req.method === 'GET' && url === '/api/state') {
    return sendJson(200, {
      status,
      connectedPhone,
      qrDataUrl,
      apiUrl: API_URL,
      config,
      queueItems,
      lastQueueCheck,
      lastQueueError,
      logs: memoryLogs,
    });
  }
  if (req.method === 'POST' && url === '/api/config') {
    saveConfig(await readBody());
    log('Configuração atualizada: ' + JSON.stringify(config));
    return sendJson(200, { ok: true, config });
  }
  if (req.method === 'POST' && url === '/api/check') {
    await fetchQueue(false);
    return sendJson(200, { ok: true, count: queueItems.length });
  }
  if (req.method === 'POST' && url === '/api/send-all') {
    sendAllPending().catch((e) => log(`Erro sendAll: ${e.message}`));
    return sendJson(200, { ok: true });
  }
  if (req.method === 'POST' && url === '/api/send-one') {
    const body = await readBody();
    const item = queueItems.find((i) => i.jobKey === body.jobKey);
    if (!item) return sendJson(404, { error: 'Item não encontrado.' });
    try {
      await sendSingleItem(item);
      return sendJson(200, { ok: true });
    } catch (err) {
      return sendJson(500, { error: err.message });
    }
  }
  if (req.method === 'POST' && url === '/api/test') {
    const body = await readBody();
    try {
      const jid = await resolveJid(body.phone);
      if (!jid) return sendJson(400, { error: 'Número não existe no WhatsApp.' });
      await sock.sendMessage(jid, { text: String(body.message || 'Teste ClínicaVende') });
      log(`Mensagem de teste enviada para ${body.phone}`);
      return sendJson(200, { ok: true });
    } catch (err) {
      log(`Falha teste: ${err.message}`);
      return sendJson(500, { error: err.message });
    }
  }
  if (req.method === 'POST' && url === '/api/disconnect') {
    await disconnectAndReset();
    return sendJson(200, { ok: true });
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  log(`Servidor ClínicaVende WhatsApp rodando em http://localhost:${PORT}`);
  if (process.env.DRY_BOOT === '1') {
    log('DRY_BOOT=1 ativo — encerrando teste de boot.');
    setTimeout(() => process.exit(0), 500);
    return;
  }
  startWhatsApp().catch((e) => log(`Erro ao iniciar WhatsApp: ${e.message}`));
  setInterval(() => fetchQueue(true), config.checkIntervalMinutes * 60 * 1000);
  setInterval(() => {
    if (status === 'connected') sendHeartbeat(true);
  }, 5 * 60 * 1000);
});
