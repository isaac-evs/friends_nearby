// Deletes every user listed in tokens.json (POST /me/delete) and removes the file.
import { readFileSync, rmSync, existsSync } from 'node:fs';

const file = new URL('./tokens.json', import.meta.url);
if (!existsSync(file)) { console.log('nothing to clean up'); process.exit(0); }
const { api, users } = JSON.parse(readFileSync(file, 'utf8'));
let ok = 0, failed = 0;

async function remove(u) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`${api}/me/delete`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${u.token}` },
      body: JSON.stringify({ password: u.password }),
    });
    if (res.status === 429) { await new Promise((r) => setTimeout(r, 1000 * (attempt + 1))); continue; }
    return res.status === 200;
  }
  return false;
}

const queue = [...users];
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let u; (u = queue.pop()); ) (await remove(u)) ? ok++ : failed++;
}));
console.log(`deleted ${ok}, failed ${failed}`);
if (failed === 0) rmSync(file); else console.log('kept tokens.json so you can retry');
