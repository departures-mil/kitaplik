/* Android model selection. Credentials are stored by the native bridge. */
(function () {
  'use strict';
  const models = [
    {id:'DeepSeek-V4.1-Flash-1214-UNCENSORED', vision:false},
    {id:'Qwen-4-35B-A3B-Abliterated', vision:true},
    {id:'Qwen-3.6-35B-A3B-Abliterated', vision:true}
  ];
  if (window.windowsModel) models.push({id:'vscode-local',vision:true});
  const native = () => window.windowsModel || window.KitaplikAndroid;
  const accountSetting = visual => window.windowsModel && visual ? 'windowsModel.visionAccount' : 'mobileModel.account';
  const account = visual => localStorage.getItem(accountSetting(visual)) || 'default';
  const waiting = new Map();
  let sequence = 0;
  window.mobileModelResult = function (id, answer) {
    const finish = waiting.get(id);
    if (finish) finish(answer);
  };
  function setting(visual) { return window.windowsModel && visual ? 'windowsModel.vision' : 'mobileModel.selection'; }
  function selection(visual) {
    return models.find(m => m.id === localStorage.getItem(setting(visual)));
  }
  function available(visual) {
    const model = selection(visual);
    if (window.windowsModel) return !!model && (!visual || model.vision);
    return !!(model && native() && native().modelKeyHas && native().modelKeyHas(account(visual)) && navigator.onLine && (!visual || model.vision) &&
      !FC.storage.get('update.localOnly', false));
  }
  function card(description, visual) {
    const lang = FC.i18n.lang();
    const hint = {tr:'DeepSeek ve Qwen 4 için WireGuard tünelini açın.', en:'Enable the WireGuard tunnel for DeepSeek and Qwen 4.', ar:'فعّل نفق WireGuard لخدمتي DeepSeek وQwen 4.'};
    const box = FC.ui.card({title:'VS Code · api.blackrock.build', desc:description + ' ' + (hint[lang] || hint.en)});
    const login = FC.ui.el('input', {type:'text', value:account(visual), maxlength:200, placeholder:'Account'});
    login.onchange = () => { localStorage.setItem(accountSetting(visual), login.value.trim() || 'default'); input.value = ''; };
    const select = document.createElement('select');
    const offline = {tr:'Cihazda işle', en:'Process on device', ar:'المعالجة على الجهاز'};
    select.add(new Option(offline[lang] || offline.en, ''));
    models.filter(m => !visual || m.vision).forEach(m => select.add(new Option(m.id, m.id)));
    select.value = (selection(visual) || {}).id || '';
    const input = FC.ui.el('input', {type:'password', autocomplete:'off', placeholder:'API key', dir:'ltr'});
    input.disabled = !select.value || select.value === 'vscode-local';
    select.onchange = () => {
      input.value = ''; input.disabled = !select.value || select.value === 'vscode-local';
      localStorage.setItem(setting(visual), select.value);
    };
    input.onchange = () => { if (input.value.trim() && native().modelKeySave(account(visual), input.value.trim())) input.value = ''; };
    box.append(select, login, input);
    return box;
  }
  async function request(messages, visual) {
    if (window.windowsModel && selection(visual)) {
      const selected = selection(visual);
      const send = model => window.windowsModel.request(account(visual),JSON.stringify({model,messages,temperature:0}));
      let reply;
      if (selected.id !== 'vscode-local' && (!visual || selected.vision) && native().modelKeyHas(account(visual)) && navigator.onLine && !FC.storage.get('update.localOnly',false)) reply = await send(selected.id);
      if (!reply) reply = await send('vscode-local');
      if (!reply) throw Error('OFFLINE');
      return JSON.parse(reply).choices[0].message.content;
    }
    if (!available(visual)) throw new Error('OFFLINE');
    const body = JSON.stringify({model:selection().id, messages, temperature:0});
    const id = String(++sequence);
    const response = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => window.mobileModelResult(id, ''), 25000);
      waiting.set(id, answer => {
        clearTimeout(timer); waiting.delete(id);
        if (answer) resolve(answer); else reject(new Error('OFFLINE'));
      });
      try { native().modelRequest(id, account(visual), body); }
      catch (error) { window.mobileModelResult(id, ''); }
    });
    return JSON.parse(response).choices[0].message.content;
  }
  function agent(app) {
    return {
      ai: () => available(false) ? {provider:'vscode', model:selection().id, key:'native'} : null,
      fetch: async (url, options) => {
        if (url !== 'https://api.openai.com/v1/chat/completions') return fetch(url, options);
        const own = FC.agent.summary().apps[app] || {};
        const counters = {minutes:Number(own.w)||0, sessions:Number(own.ses)||0, errors:Number(own.err)||0};
        const content = await request([{role:'user', content:'Give short productivity suggestions in ' + FC.i18n.lang() +
          ' as a JSON array of strings. App usage counts: ' + JSON.stringify(counters)}], false);
        return {ok:true, json:async () => ({choices:[{message:{content}}]})};
      }
    };
  }
  window.MobileModel = {available, card, request, agent, selection};
})();
