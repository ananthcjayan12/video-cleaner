// Loaded before every test (package.json "test"): a test can never reach a live app of this server or a live service.
// Only this computer is allowed, and on it never the live ports. A test that needs an answer brings its own fake.
import net from 'node:net';
const LIVE_PORTS = new Set([3001, 3093, 3095]); const HERE = new Set(['127.0.0.1', '::1', 'localhost', '0.0.0.0']);
export function refusal(host, port) {
  if (!HERE.has(String(host || 'localhost').replace(/^\[|\]$/g, ''))) return `Test stopped: it tried to reach ${host}.`;
  return LIVE_PORTS.has(Number(port)) ? `Test stopped: it tried to reach the live app on port ${port}.` : '';
}
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function guarded(...args) {
  const first = Array.isArray(args[0]) ? args[0][0] : args[0]; const o = first && typeof first === 'object' ? first : { port: first, host: typeof args[1] === 'string' ? args[1] : undefined };
  const no = o.path ? '' : refusal(o.host, o.port); if (no) { queueMicrotask(() => this.destroy(new Error(no))); return this; }
  return connect.apply(this, args);
};
