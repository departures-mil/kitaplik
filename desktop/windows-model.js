'use strict';
const {app, ipcMain, safeStorage} = require('electron');
const fs = require('fs');
const path = require('path');
const {pathToFileURL} = require('url');
const {createHash, randomUUID} = require('crypto');
const service = 'https://api.blackrock.build/v1/chat/completions';
const local = 'http://127.0.0.1:18234/v1/chat/completions';
const onlineModels = new Set(['DeepSeek-V4.1-Flash-1214-UNCENSORED','Qwen-4-35B-A3B-Abliterated','Qwen-3.6-35B-A3B-Abliterated']);
function trusted(event) {
  const frame = event.senderFrame;
  return frame && frame === event.sender.mainFrame && frame.url.split(/[?#]/)[0] === pathToFileURL(path.join(__dirname,'www','index.html')).href;
}
function filename(account) {
  if (typeof account !== 'string' || !account.trim() || account.length > 200) throw Error();
  const id = createHash('sha256').update(service + '\0' + account).digest('hex');
  return path.join(app.getPath('userData'), 'model-credentials', id);
}
ipcMain.on('model:credential', (event,account,value) => {
  event.returnValue = (() => {
    try {
      if (!trusted(event) || !safeStorage.isEncryptionAvailable()) return false;
      const file = filename(account);
      if (value === undefined) return fs.existsSync(file);
      if (typeof value !== 'string' || !value.trim()) return false;
      fs.mkdirSync(path.dirname(file), {recursive:true});
      const tmp = file + '.' + randomUUID();
      fs.writeFileSync(tmp, safeStorage.encryptString(value.trim()));
      fs.renameSync(tmp,file);
      return true;
    } catch { return false; }
  })();
});
ipcMain.handle('model:request',async (event,account,body) => {
  try {
    if (!trusted(event)) return '';
    const data = JSON.parse(body);
    const device = data.model === 'vscode-local';
    const headers = {'Content-Type':'application/json'};
    if (device) {
      const list = await fetch('http://127.0.0.1:18234/v1/models',{redirect:'error',signal:AbortSignal.timeout(2500)});
      const visual = data.messages.some(m => Array.isArray(m.content) && m.content.some(p => p.type === 'image_url'));
      const entries = (await list.json()).data;
      const model = visual
        ? entries.find(m => m.architecture?.input_modalities?.includes('image') || /(?:-vl|vision)/i.test(m.id))
        : entries.find(m => m.id === 'qwen3.5-9b') || entries.find(m => !/embed|rerank/i.test(m.id));
      if (!model) return '';
      data.model = model.id;
      if (model.id === 'qwen3.5-9b') data.chat_template_kwargs = {enable_thinking:false};
    } else {
      if (!onlineModels.has(data.model)) return '';
      headers.Authorization = 'Bearer ' + safeStorage.decryptString(fs.readFileSync(filename(account)));
    }
    const response = await fetch(device ? local : service,{method:'POST',headers,body:JSON.stringify(data),redirect:'error',signal:AbortSignal.timeout(20000)});
    return response.ok ? await response.text() : '';
  } catch { return ''; }
});
