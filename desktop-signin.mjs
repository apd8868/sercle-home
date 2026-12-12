// https://sercle.com/desktop-signin: the one return address of every Sercle desktop app (contract sercle.account.desktop.v1, §4).
// Account returns a native sign-in only to a registered https address, so this static page passes the one-time handoff on to the app that started the
// sign-in IN THIS TAB, on 127.0.0.1. It has no server part, makes no request, and stores only {port, state, time} in this tab's sessionStorage.
//   start:  /desktop-signin#v=1&port=<n>&state=<43>&ticket=<43>   -> keeps port and state, opens <Account>/v1/launch?ticket=<ticket>
//   return: /desktop-signin?handoff=<43>                          -> http://127.0.0.1:<port>/callback?handoff=<43>&state=<43>
// There is no open redirect: the only destinations are Account's launch address and 127.0.0.1. A handoff that arrives in a tab that did not start a
// sign-in goes nowhere. The handoff alone is worthless: redeeming it needs the verifier and correlation that only the app holds.
const OPAQUE = /^[A-Za-z0-9_-]{43}$/;
export const KEY = 'sercle.desktop-signin';
export const TTL_MS = 600000;
const only = (params, names) => [...params.keys()].sort().join() === [...names].sort().join();

export function readStart(hash) {
  const p = new URLSearchParams(String(hash).replace(/^#/, ''));
  if (!only(p, ['v', 'port', 'state', 'ticket']) || p.get('v') !== '1') return null;
  const port = p.get('port'), state = p.get('state'), ticket = p.get('ticket');
  if (!/^[1-9][0-9]{3,4}$/.test(port) || Number(port) < 1024 || Number(port) > 65535 || !OPAQUE.test(state) || !OPAQUE.test(ticket)) return null;
  return { port: Number(port), state, ticket };
}
export function accountOrigin(value, pageOrigin) {
  if (value === 'https://accounts.sercle.com') return value;
  return /^http:\/\/127\.0\.0\.1:\d+$/.test(value) && /^http:\/\/127\.0\.0\.1:\d+$/.test(pageOrigin) ? value : null;   // local tests only
}
export function returnTarget(search, stored, now) {
  const p = new URLSearchParams(search), handoff = p.get('handoff');
  if (!only(p, ['handoff']) || !OPAQUE.test(handoff)) return null;
  let s; try { s = JSON.parse(stored); } catch { return null; }
  if (!s || !Number.isInteger(s.port) || s.port < 1024 || s.port > 65535 || !OPAQUE.test(s.state ?? '') || typeof s.at !== 'number' || now - s.at > TTL_MS || now < s.at - 60000) return null;
  return `http://127.0.0.1:${s.port}/callback?handoff=${handoff}&state=${s.state}`;
}

export function run({ location, history, sessionStorage, document }, now = Date.now()) {
  const say = (title, text) => { document.getElementById('title').textContent = title; document.getElementById('text').textContent = text; };
  const account = accountOrigin(document.querySelector('meta[name="sercle-account-origin"]')?.content, location.origin);
  const { hash, search } = location;
  history.replaceState(null, '', location.pathname);   // nothing one-time stays in the address bar or the history
  try {
  if (search) {
    const stored = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY);
    const target = returnTarget(search, stored, now);
    if (target) { say('Returning to your app', 'If nothing happens, go back to the app and sign in again.'); location.replace(target); return target; }
  } else {
    const start = readStart(hash);
    if (start && account) {
      sessionStorage.setItem(KEY, JSON.stringify({ port: start.port, state: start.state, at: now }));
      const target = `${account}/v1/launch?ticket=${start.ticket}`; location.replace(target); return target;
    }
  }
  } catch {   // sessionStorage blocked by the browser's settings
    say('Your browser blocked this step', 'Allow site data for sercle.com in this browser, then go back to the app and sign in again.'); return null;
  }
  say('Start in your Sercle app', 'This page finishes a sign-in that you started in a Sercle app on this computer. Go back to the app and choose Sign in.');
  return null;
}
if (typeof document !== 'undefined') run({ location, history, sessionStorage, document });
