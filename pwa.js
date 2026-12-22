'use strict';
const statusNode = el('offline');
const update = el('update');
let registration, switching = false, serial = 0;
async function verify() {
  const n = ++serial;
  const controller = navigator.serviceWorker.controller;
  if (!registration?.active || !controller || controller.scriptURL !== registration.active.scriptURL) {
    statusNode.textContent = '离线资源不完整';
    return;
  }
  const channel = new MessageChannel();
  const ok = await new Promise(resolve => {
    channel.port1.onmessage = e => resolve(e.data);
    setTimeout(() => resolve(false),5000);
    controller.postMessage('verify',[channel.port2]);
  });
  channel.port1.close();
  if (n === serial) statusNode.textContent = ok ? '已支持离线使用' : '离线资源不完整';
}
function watch(worker) {
  if (!worker) return;
  function inspect() {
    if (worker.state === 'installed' && registration.active) update.hidden = false;
    if (['activated','redundant'].includes(worker.state)) verify();
  }
  worker.addEventListener('statechange',inspect);
  inspect();
}
async function start() {
  if (!('serviceWorker' in navigator) || !('caches' in window) || !isSecureContext) {
    statusNode.textContent = '当前浏览器不支持';
    return;
  }
  navigator.serviceWorker.addEventListener('controllerchange',() => {
    if (switching) location.reload();
    else { update.hidden = true; verify(); }
  });
  registration = await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  registration.onupdatefound = () => watch(registration.installing);
  watch(registration.installing);
  watch(registration.waiting);
  update.onclick = () => {
    if (!registration.waiting || !confirm('清空输入并安装新版本？')) return;
    wipe();
    switching = true;
    document.querySelector('main').inert = true;
    registration.waiting.postMessage('activate');
    setTimeout(() => {
      switching = false;
      document.querySelector('main').inert = false;
      statusNode.textContent = '更新失败，保留旧版';
    },5000);
  };
  if (registration.active) verify();
  addEventListener('pageshow',verify);
  addEventListener('offline',verify);
  document.addEventListener('visibilitychange',() => { if (!document.hidden) verify(); });
  setInterval(verify,30000);
}
start().catch(() => statusNode.textContent = '离线资源不完整');
