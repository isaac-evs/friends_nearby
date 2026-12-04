// Creates throwaway test users and saves their tokens to tokens.json for the k6 scripts.
// Registration is rate-limited by API Gateway (5 req/s), so this runs slowly on purpose.
//   API_URL=https://... USERS=50 node seed.mjs
import { writeFileSync } from 'node:fs';

const API = (process.env.API_URL || '').replace(/\/$/, '');
const COUNT = Number(process.env.USERS || 50);
if (!API) { console.error('Set API_URL'); process.exit(1); }

const runId = Date.now().toString(36).slice(-6);
const PASSWORD = 'LoadTest-pass1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const users = [];

async function register(i) {
  const username = `lt${runId}${i}`; // 3-20 chars, a-z0-9_
  const body = { email: `${username}@loadtest.invalid`, username, password: PASSWORD, display_name: `LT ${i}` };
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    if (res.status === 429) { await sleep(1000 * (attempt + 1)); continue; }
    if (res.status !== 201) throw new Error(`register ${username}: ${res.status} ${await res.text()}`);
    const out = await res.json();
    return { email: body.email, username, password: PASSWORD, token: out.token, userId: out.user.user_id };
  }
  throw new Error(`register ${username}: still throttled after retries`);
}

for (let i = 0; i < COUNT; i++) {
  users.push(await register(i));
  if ((i + 1) % 10 === 0 || i + 1 === COUNT) console.log(`registered ${i + 1}/${COUNT}`);
  await sleep(250); // stay under the 5 req/s auth throttle
}
writeFileSync(new URL('./tokens.json', import.meta.url), JSON.stringify({ api: API, users }, null, 2));
console.log(`saved ${users.length} users to loadtest/tokens.json (tokens valid ~7 days)`);
