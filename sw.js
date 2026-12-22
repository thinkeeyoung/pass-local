const build = 'R3UBkSwh1eADv/AJ';
const files = {
  "index.html": "AQ2HPJlIvWw/gB6jC3x3dxLTVFBpZOc6a85sepjT1J4=",
  "style.css": "wOhhK7T/Pi7e9VpwJPcgo93sXun4mYVqRHnMlzTzCXY=",
  "app.js": "/UY+V74eXIspeVFntdQXiYH/BgoDiBNZGJRQnpmoqXU=",
  "pwa.js": "c+OqwVW6ZuepUFlNCL42zRgzHvHc6iEtgah0ENljKF4=",
  "worker.js": "lnAmDlCeotLaQ4PeGrLaTyJIEIpqIAgaqY1NSTBpcmQ=",
  "crypto.js": "cyITHp/UhMWqRAOB0s+udIZQ2HhmGulnF9KjQlhQFEM=",
  "manifest.webmanifest": "g64ID/3msFWjIsKtsJYIKn2e/+m0sixkKP7FNQBEO8M=",
  "assets/180.png": "EYgL0hszlPfTudVPQ5IUxM3/MzoWwXNtUeuubzEojsk=",
  "assets/192.png": "OmEAOojgfu29UqKK+zn8qA+EueN4EOpscMMqvP5a1Yg=",
  "assets/512.png": "uT2gdAcwg+l4pxLlb1jntNvivzVfHSfpDaFoEJQtiP8=",
  "vendor/argon2.js": "3Oxhei4bcA+hMtFYOhhstwYRETOV6Gny3WzIK0FdMJQ="
};
const prefix = 'pass-local:' + self.registration.scope + ':';
const cacheName = prefix + build;
const url = path => new URL(path,self.registration.scope).href;
const paths = new Map(Object.keys(files).map(path => [url(path),path]));
paths.set(url('./'),'index.html');

async function valid(response,path) {
  if (!response?.ok || response.redirected) return false;
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',await response.arrayBuffer()));
  return btoa(String.fromCharCode(...hash)) === files[path];
}
async function install() {
  const cache = await caches.open(cacheName);
  for (const path of Object.keys(files)) {
    const response = await fetch(url(path),{cache:'no-store',redirect:'error',credentials:'omit'});
    if (!await valid(response.clone(),path)) throw Error('Asset mismatch');
    await cache.put(url(path),response);
  }
}
self.oninstall = event => event.waitUntil(install());
self.onactivate = event => event.waitUntil((async () => {
  await self.clients.claim();
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
  }
})());
self.onfetch = event => {
  const path = paths.get(event.request.url);
  if (!path || event.request.method !== 'GET') return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const hit = await cache.match(url(path));
    if (hit && await valid(hit.clone(),path)) return hit;
    const response = await fetch(url(path),{cache:'no-store',redirect:'error',credentials:'omit'});
    if (!await valid(response.clone(),path)) return Response.error();
    await cache.put(url(path),response.clone());
    return response;
  })());
};
async function complete() {
  const cache = await caches.open(cacheName);
  for (const path of Object.keys(files)) {
    if (!await valid(await cache.match(url(path)),path)) return false;
  }
  return true;
}
self.onmessage = event => event.waitUntil((async () => {
  if (event.data === 'verify') event.ports[0].postMessage(await complete());
  if (event.data === 'activate' && await complete()) await self.skipWaiting();
})());
