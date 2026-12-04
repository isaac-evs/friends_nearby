// REST load: ramps request rate and reports latency / errors / throttling.
//   k6 run -e PROFILE=ramp http.js
import http from 'k6/http';
import { users, API, PROFILE, pickUser, record } from './lib.js';

// Each iteration = one request, so the target rate is requests per second.
const profiles = {
  smoke:  [{ duration: '30s', target: 2 }, { duration: '30s', target: 5 }],
  ramp:   [{ duration: '1m', target: 10 }, { duration: '2m', target: 30 }, { duration: '2m', target: 60 },
           { duration: '2m', target: 80 }, { duration: '1m', target: 0 }],
  // Pushes past the API Gateway limit (100 req/s) so you can see throttling kick in.
  stress: [{ duration: '1m', target: 50 }, { duration: '2m', target: 120 }, { duration: '2m', target: 200 },
           { duration: '1m', target: 0 }],
};

export const options = {
  scenarios: {
    rest: {
      executor: 'ramping-arrival-rate',
      startRate: 1, timeUnit: '1s',
      preAllocatedVUs: 50, maxVUs: 600,
      stages: profiles[PROFILE],
    },
  },
  thresholds: {
    errors: ['rate<0.01'],                // <1% 5xx / network errors
    http_req_duration: ['p(95)<1000'],    // p95 under 1s
  },
};

const mix = [ // weighted read traffic
  ['/app/state', 55], ['/nearby', 20], ['/me', 15], ['/friends', 10],
];

function pickPath() {
  let r = Math.random() * 100;
  for (const [path, w] of mix) { if ((r -= w) < 0) return path; }
  return mix[0][0];
}

export default function () {
  if (users.length === 0) throw new Error('tokens.json has no users; run seed.mjs');
  const u = pickUser();
  const path = pickPath();
  const res = http.get(`${API}${path}`, {
    headers: { authorization: `Bearer ${u.token}` },
    tags: { name: path },
  });
  record(res, path);
}
