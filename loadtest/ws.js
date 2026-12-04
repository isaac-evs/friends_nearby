// WebSocket load: many concurrent clients sending live location and pinging.
// Ping->pong round trip exercises the server-to-client push path end to end.
//   k6 run -e PROFILE=ramp -e WS_URL=wss://.../dev ws.js
import ws from 'k6/ws';
import { check } from 'k6';
import { Counter, Trend, Rate } from 'k6/metrics';
import { users, WS, PROFILE } from './lib.js';

const profiles = {
  smoke:  [{ duration: '30s', target: 3 }, { duration: '30s', target: 5 }],
  ramp:   [{ duration: '1m', target: 20 }, { duration: '2m', target: 50 }, { duration: '2m', target: 100 },
           { duration: '1m', target: 0 }],
  stress: [{ duration: '1m', target: 50 }, { duration: '2m', target: 150 }, { duration: '2m', target: 300 },
           { duration: '1m', target: 0 }],
};

export const options = {
  scenarios: {
    sockets: { executor: 'ramping-vus', startVUs: 1, stages: profiles[PROFILE], gracefulRampDown: '30s' },
  },
  thresholds: {
    ws_connect_ok: ['rate>0.99'],
    push_roundtrip_ms: ['p(95)<1500'],
  },
};

const connectOk = new Rate('ws_connect_ok');
const pushRoundtrip = new Trend('push_roundtrip_ms', true);
const pongs = new Counter('pongs_received');
const pushes = new Counter('server_pushes_received');

const SESSION_S = Number(__ENV.SESSION_SECONDS || 30);

export default function () {
  if (!WS) throw new Error('Set WS_URL (wss://.../dev)');
  const u = users[(__VU - 1) % users.length];
  // Mexico City area, small jitter so users are within each other's radius.
  let lat = 19.4326 + (Math.random() - 0.5) * 0.01;
  let lng = -99.1332 + (Math.random() - 0.5) * 0.01;
  let pingSentAt = 0;

  const res = ws.connect(`${WS}?token=${u.token}`, {}, (socket) => {
    socket.on('open', () => {
      socket.send(JSON.stringify({ action: 'nearby' }));
      socket.setInterval(() => {
        lat += (Math.random() - 0.5) * 0.0004; lng += (Math.random() - 0.5) * 0.0004;
        socket.send(JSON.stringify({ action: 'location', lat, lng }));
      }, 2000);
      socket.setInterval(() => {
        pingSentAt = Date.now();
        socket.send(JSON.stringify({ action: 'ping' }));
      }, 5000);
      socket.setTimeout(() => socket.close(), SESSION_S * 1000);
    });
    socket.on('message', (data) => {
      let msg; try { msg = JSON.parse(data); } catch { return; }
      if (msg.type === 'pong') {
        pongs.add(1);
        if (pingSentAt) { pushRoundtrip.add(Date.now() - pingSentAt); pingSentAt = 0; }
      } else {
        pushes.add(1);
      }
    });
  });

  const ok = res && res.status === 101;
  connectOk.add(ok);
  check(res, { 'ws connected (101)': () => ok });
}
