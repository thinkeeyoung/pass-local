'use strict';
const el = id => document.getElementById(id);
const [master,salt,site,login,counter,out,version,go,copy,reveal,eye,msg,parts,preview,delay] =
  'master salt site login counter out version go copy reveal eye msg parts preview delay'.split(' ').map(el);
let job, generation = 0, timer, deadline, ready = false;
let checking = false, checkedVersion;

function visibility(input, button, show, name) {
  input.type = show ? 'text' : 'password';
  button.textContent = show ? '隐藏' : '显示';
  button.setAttribute('aria-label', button.textContent + name);
}
eye.onclick = () => visibility(master,eye,master.type === 'password','主口令');
reveal.onclick = () => visibility(out,reveal,out.type === 'password','结果');

function invalidate() {
  if (!checking) generation++;
  if (!checking) job?.terminate();
  if (!checking) job = null;
  clearInterval(timer);
  deadline = 0;
  el('timer').textContent = out.value = '';
  copy.disabled = reveal.disabled = true;
  visibility(out,reveal,false,'结果');
  go.disabled = !ready;
  if (ready) msg.textContent = '';
}
function wipe() {
  invalidate();
  master.value = salt.value = site.value = login.value = preview.textContent = '';
  counter.value = '1';
  visibility(master,eye,false,'主口令');
}
el('reset').onclick = wipe;
addEventListener('pagehide',wipe);
addEventListener('pageshow',() => {
  wipe();
  if (checkedVersion !== version.value) check();
  setTimeout(() => {
    if (checkedVersion !== version.value) check();
  },0);
});
document.addEventListener('visibilitychange',() => { if (document.hidden) wipe(); });
function sync() {
  if (!parts.hidden) {
    salt.value = [site.value,login.value,counter.value].join('|');
    preview.textContent = salt.value;
  }
}
el('mode').onclick = () => {
  invalidate();
  parts.hidden = !parts.hidden;
  preview.hidden = parts.hidden;
  salt.hidden = !parts.hidden;
  el('mode').textContent = parts.hidden ? '辅助输入' : '自由输入';
  if (!parts.hidden) {
    const fields = salt.value.split('|');
    if (fields.length === 3) [site.value,login.value,counter.value] = fields;
    else {
      site.value = salt.value;
      login.value = '';
      counter.value = '1';
    }
    sync();
  }
};
for (const input of [master,salt,site,login,counter]) {
  input.oninput = () => { invalidate(); sync(); };
  input.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go.click(); };
}
function tick() {
  const seconds = Math.ceil((deadline - Date.now()) / 1000);
  if (seconds <= 0) wipe();
  else el('timer').textContent = seconds + ' 秒后清空';
}
delay.onchange = () => { if (deadline) wipe(); };
function run(data, done) {
  const id = generation;
  go.disabled = true;
  let timeout;
  function finish(value) {
    clearTimeout(timeout);
    if (id !== generation) return;
    job?.terminate();
    job = null;
    done(value);
  }
  try {
    job = new Worker('worker.js');
    job.onmessage = e => finish(e.data);
    job.onerror = e => { e.preventDefault(); finish(false); };
    timeout = setTimeout(() => finish(false),30000);
    job.postMessage(data);
  } catch { finish(false); }
}
function check() {
  checking = false;
  wipe();
  ready = false;
  go.disabled = true;
  const v = checkedVersion = version.value;
  go.textContent = '生成密码 · ' + v;
  if (!isSecureContext || !globalThis.crypto?.subtle || !globalThis.Worker) {
    msg.textContent = '需要安全环境、Web Crypto 与 Worker';
    return;
  }
  msg.textContent = '正在自检…';
  const test = v === 'V1' ? 'ygUAbHaYS9MAIE1HuXbh' : '8C1WijdEv5RCAlgr6J/T';
  checking = true;
  run({version:v, master:'demo',salt:'github.com|alice|1',test}, ok => {
    ready = ok === true;
    go.disabled = !ready;
    checking = false;
    msg.textContent = ready ? v + ' 自检通过' : v + ' 自检失败，已禁止生成';
  });
}
version.onchange = check;
go.onclick = () => {
  if (version.value !== checkedVersion) return check();
  if (!ready || job || document.hidden) return;
  invalidate();
  sync();
  if (!master.value || !salt.value || (!parts.hidden && (!site.value || !login.value || !counter.value))) {
    msg.textContent = '请填写主口令和完整盐值';
    return;
  }
  if (version.value === 'V2' && new TextEncoder().encode(salt.value).length < 8) {
    msg.textContent = 'V2 盐值至少 8 字节';
    return;
  }
  msg.textContent = '正在计算…';
  run({master:master.value,salt:salt.value,version:version.value}, value => {
    go.disabled = !ready;
    if (document.hidden) return wipe();
    if (!value) { msg.textContent = '计算失败，请检查设备支持'; return; }
    out.value = value;
    copy.disabled = reveal.disabled = false;
    msg.textContent = version.value + ' 已生成';
    deadline = Date.now() + Number(delay.value)*1000;
    tick();
    timer = setInterval(tick,250);
  });
  master.value = '';
  visibility(master,eye,false,'主口令');
};
copy.onclick = async () => {
  if (!out.value || Date.now() >= deadline) return wipe();
  const id = generation;
  try {
    await navigator.clipboard.writeText(out.value);
    if (id === generation) msg.textContent = '已复制';
  } catch {
    if (id === generation) msg.textContent = '请显示后手动复制';
  }
};
version.value = 'V1';
delay.value = '60';
check();
