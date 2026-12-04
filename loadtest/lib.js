// Shared helpers for the k6 scripts.
import { check } from 'k6';
import { Counter, Rate } from 'k6/metrics';

const tokens = JSON.parse(open('./tokens.json'));
export const API = (__ENV.API_URL || tokens.api).replace(/\/$/, '');
export const WS = __ENV.WS_URL; // wss://.../dev
export const users = tokens.users;
export const PROFILE = __ENV.PROFILE || 'ramp'; // smoke | ramp | stress

// 429 = API Gateway throttling (a configured limit, not a failure of the app).
export const throttled = new Counter('throttled_429');
// "errors" = 5xx or network failures only. This is what the thresholds judge.
export const errors = new Rate('errors');

export function pickUser() {
  return users[Math.floor(Math.random() * users.length)];
}

export function record(res, name) {
  if (res.status === 429) { throttled.add(1); return; }
  const bad = res.status === 0 || res.status >= 500;
  errors.add(bad);
  check(res, { [`${name} 200`]: (r) => r.status === 200 });
}
