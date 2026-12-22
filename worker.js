'use strict';
importScripts('crypto.js');
onmessage = async ({data:{master,salt,version,test}}) => {
  try {
    if (version === 'V2') importScripts('vendor/argon2.js');
    const value = await derive(master,salt,version);
    postMessage(test ? value === test : value);
  } catch { postMessage(false); }
};
