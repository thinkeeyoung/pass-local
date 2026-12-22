'use strict';
async function derive(master, salt, version) {
  const encoder = new TextEncoder();
  const password = encoder.encode(master);
  const bytes = encoder.encode(salt);
  try {
    let result;
    if (version === 'V1') {
      const key = await crypto.subtle.importKey('raw', password, 'PBKDF2', false, ['deriveBits']);
      const params = {name:'PBKDF2', hash:'SHA-256', salt:bytes, iterations:600000};
      result = new Uint8Array(await crypto.subtle.deriveBits(params, key, 120));
    } else if (version === 'V2') {
      result = await hashwasm.argon2id({
        password, salt:bytes, memorySize:65536, iterations:3, parallelism:1,
        hashLength:15, outputType:'binary'
      });
    } else throw Error();
    try { return btoa(String.fromCharCode(...result)); }
    finally { result.fill(0); }
  } finally {
    password.fill(0);
    bytes.fill(0);
  }
}
