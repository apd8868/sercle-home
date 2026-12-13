// My Sercle ↔ Sercle Fulfillment & Delivery (SERCLE-COMMERCE-FULFILLMENT-001 / 001-A): order tracking for buyers, Fulfillment Studio for
// sellers, and the one notification list. Everything shown comes from Sercle Commerce; nothing is computed, kept or decided here.
// Two rules of the screen: the original promise is always shown next to the current estimate, and every fact says who reported it.
import { el, button, panel, facts, confirmDialog } from './ui.mjs';
import { formatMoney } from './commerce.mjs';
import { createShipping, SHIPPING_WORDS } from './shipping.mjs';

const DAY = 86400000;
export const date = (v, year) => (v ? new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' }) : '—');
const when = (v) => (v ? date(v) + ', ' + new Date(v).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) : '—');
export const days = (n) => n + (n === 1 ? ' day' : ' days');
const SOURCE = { seller: 'Seller says', carrier: 'Carrier scan', buyer: 'You', sercle: 'Sercle' };
// The words Loop uses for crafts (COMMERCE-QUOTATION-001). The workshop chooses them; Sercle does not certify a craft.
const CRAFTS = { ceramics: 'Handmade Ceramics', tailoring: 'Custom Tailoring', jewelry: 'Handmade Jewelry', leather: 'Leathercraft', wood: 'Woodcraft', art: 'Art & Sculpture', textile: 'Textile & Embroidery', gifts: 'Personalized Gifts', designers: 'Independent Designers' };
const TONE = { delivery_problem: 'bad', waiting_for_buyer: 'ask', confirm_receipt: 'ask', on_hold: 'bad', stopped: 'off', delivered: 'ok' };
const WORDS = {
  SESSION_INVALID: 'Your session has ended. Reload the page to sign in again.', COMMERCE_UNAVAILABLE: 'Sercle Commerce is not available right now. Nothing was changed.', CSRF: 'Reload the page and try again.',
  VERSION_CHANGED: 'This was changed in the meantime. The latest version is shown now.', SAY_WHAT_TO_CHANGE: 'Please say what should be different.', NOT_AT_THIS_STAGE: 'This step is no longer open. The latest state is shown now.',
  JOB_CLOSED: 'This order was refunded and is closed.', JOB_ON_HOLD: 'This order is on hold. Nothing can be changed until the hold ends.', TEXT_REQUIRED: 'Please write something, or add a photo.', PHOTO_REQUIRED: 'Please add at least one photo.', FILE_REQUIRED: 'Please add at least one file.',
  INVALID_DATE: 'Choose a date from today on, within one year.', INVALID_TRACKING: 'This is not a valid tracking number for this carrier. Simulated numbers look like SIM-UPS-000123.', TRACKING_ALREADY_USED: 'This tracking number belongs to another parcel.', NOT_PACKED_YET: 'This item is not packed yet.',
  ALREADY_SENT: 'All parcels of this item are already entered.', ONE_ORDER_PER_PARCEL: 'A parcel can hold items of one order only.', CARRIER_NAME_REQUIRED: 'Enter the name of the carrier.', SELLER_STILL_HAS_TIME: 'The seller still has time to answer. You can ask Sercle to decide after that.',
  ISSUE_ALREADY_OPEN: 'There is already an open request for this item.', ISSUE_CLOSED: 'This request is closed.', UNSUPPORTED_FILE: 'Use a JPEG, PNG or WebP photo, a WAV, FLAC or MP3 sound, an MP4 or WebM video, a PDF or a ZIP file.', FILE_TOO_LARGE: 'This file is too large: photos up to 3 MB, sounds, videos and files up to 8 MB.',
  SAY_WHOSE_SOUND: 'There is sound in it. Say whose it is: your own, or one from the list.', UNKNOWN_SOUND: 'This sound was not found.', SOUND_KEPT_BY_PLATFORM: 'This file is kept by the platform it belongs to. Load it up as a file.', SOUND_AS_VERSION_ONLY: 'Sound goes out with a design, a draft or the finished piece, not with news.', NOTHING_ACCEPTED: 'The buyer has not accepted a version yet.', FILE_DAMAGED: 'This file is damaged and is not given out. Nothing was changed.', BUYER_IS_DECIDING: 'The buyer is still deciding about the last version.',
  INVALID_STAGE_DAYS: 'Use whole days from 0 to 365.', INVALID_STAGE_WEIGHT: 'Use whole numbers from 0 to 100, and at least one above 0.', INVALID_OWN_STEPS: 'Please check your own steps: a name of 2 to 40 letters, days and weight.', INVALID_CAPACITY: 'Use whole numbers from 1 to 1,000.', CANNOT_GO_BACK: 'The work cannot go back to that step.', INVALID_DELIVERY_FEE: 'Check the delivery price.', INVALID_STOCK: 'Use a whole number of pieces, or leave it empty.', INVALID_SHIP_DAYS: 'Check the delivery days: the first number cannot be larger than the second.'
};
export const WHY_NOT = { consent_withdrawn: 'the person has withdrawn their consent', consent_paused: 'the person has paused their consent', consent_ended: 'the consent has ended', not_for_commercial_use: 'the licence is for personal use only', not_for_new_work: 'the licence does not allow new work', may_not_be_passed_on: 'the licence does not allow passing the file on. Load up what you made with it' };
export const words = (r) => (r && r.code === 'SOUND_NOT_ALLOWED' ? 'This sound cannot be used now: ' + (WHY_NOT[r.detail] || 'its consent or licence does not allow it') + '.' : '') || WORDS[r && r.code] || SHIPPING_WORDS[r && r.code] || 'This did not work. Nothing was changed. Please try again.';

// ---------- small pieces ----------
// what Commerce calls the buyer is "you" on the buyer's own pages
const stateName = (j, seller) => (seller ? j.statusName : { waiting_for_buyer: 'Waiting for you', confirm_receipt: 'Did it arrive?' }[j.status] || j.statusName);
export const chip = (text, tone) => el('span', { class: 'pill ff-chip' + (tone ? ' ff-' + tone : '') }, text);
const source = (s, seller) => el('span', { class: 'ff-src' }, (seller ? { ...SOURCE, seller: 'You', buyer: 'Buyer' } : SOURCE)[s] || s);
export const meta = (...t) => el('small', { class: 'meta ms-block' }, ...t);
function bar(percent, label) {
  const i = el('i'); i.style.width = Math.max(0, Math.min(100, percent)) + '%';
  return el('div', { class: 'ff-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(percent), 'aria-label': label }, i);
}
const PICS = 'image/*,video/mp4,video/webm', SOUNDS = 'audio/wav,audio/x-wav,audio/flac,audio/x-flac,audio/mpeg,.wav,.flac,.mp3', MAX = 8 * 1024 * 1024;
const size = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
const FORMAT = { 'audio/wav': 'WAV', 'audio/flac': 'FLAC', 'audio/mpeg': 'MP3' };
export function input(f) {
  if (f.make) return f.make(f.id);
  if (f.type === 'select') return el('select', { id: f.id }, ...f.options.map(([v, t]) => { const o = el('option', { value: v }, t); if (v === f.value) o.selected = true; return o; }));
  if (f.type === 'textarea') { const t = el('textarea', { id: f.id, rows: '3', maxlength: f.max || '1000' }); t.value = f.value || ''; return t; }
  if (f.type === 'files') return el('input', { id: f.id, type: 'file', multiple: '', accept: f.accept || PICS });
  return el('input', { id: f.id, type: f.type || 'text', value: f.value ?? '', min: f.min, max: f.type === 'number' || f.type === 'date' ? f.max : null, maxlength: f.type === 'number' || f.type === 'date' ? null : f.max || '200', inputmode: f.type === 'number' ? 'numeric' : null });
}
/** A question with fields in a native <dialog>. Resolves { name: value } or null. `send(values)` may return a text to show and keep the dialog open. */
export function ask({ title, body, fields = [], confirm, danger, send }) {
  return new Promise((resolve) => {
    const id = 'f-' + Math.random().toString(36).slice(2, 8), controls = {};
    const err = el('p', { class: 'error-box', role: 'alert', hidden: '' });
    const ok = el('button', { type: 'submit', class: danger ? 'btn btn-danger' : 'btn btn-primary' }, confirm), cancel = el('button', { type: 'button', class: 'btn btn-ghost' }, 'Cancel');
    const form = el('form', { novalidate: '' }, ...fields.map((f) => { controls[f.name] = input({ ...f, id: id + f.name }); return el('div', { class: 'field' }, f.make ? el('p', { class: 'ff-legend', id: id + f.name + 'l' }, f.label) : el('label', { for: id + f.name }, f.label), f.help ? el('span', { class: 'help' }, f.help) : '', controls[f.name]); }), err, el('p', { class: 'acct-actions' }, cancel, ok));
    const d = el('dialog', { class: 'ms-dialog ff-dialog', 'aria-labelledby': id }, el('h2', { id }, title), body ? el('p', {}, ...[].concat(body)) : '', form);
    const finish = (v) => { d.close(); d.remove(); resolve(v); };
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); err.hidden = true;
      const v = Object.fromEntries(fields.map((f) => [f.name, f.make ? controls[f.name].read() : f.type === 'files' ? [...controls[f.name].files] : f.type === 'number' ? Number(controls[f.name].value) : controls[f.name].value.trim()]));
      const missing = fields.find((f) => f.required && (f.type === 'files' ? !v[f.name].length : f.type !== 'number' && !v[f.name]));
      if (missing) { err.textContent = 'Please fill in: ' + missing.label + '.'; err.hidden = false; controls[missing.name].focus(); return; }
      if (!send) return finish(v);
      ok.disabled = true; const problem = await send(v); ok.disabled = false;
      if (problem) { err.textContent = problem; err.hidden = false; } else finish(v);
    });
    cancel.addEventListener('click', () => finish(null)); d.addEventListener('cancel', (e) => { e.preventDefault(); finish(null); });
    document.body.append(d); d.showModal(); (Object.values(controls)[0] || ok).focus();
  });
}
// A phone photo is made smaller before it is sent; this also leaves out the place where it was taken. The server checks and cleans again.
async function smaller(file) {
  if (!/^image\//.test(file.type) || file.size < 400000) return file;
  try {
    const b = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob((x) => ok(x || file), 'image/jpeg', 0.85));
  } catch { return file; }
}

export function createFulfillment({ commerce, say, link, section, agreed = () => '' }) {
  let choices = null; const pictures = new Map(), noSound = new Map(), hosts = { tab: 'orders', filter: 'open' };
  const load = async () => { if (!choices) { const r = await commerce.get('/fulfillment/choices'); choices = r.status === 'OK' ? r.data : { materials: {}, reasons: {}, issues: {}, wants: {}, kinds: {}, types: {}, stages: {} }; } return choices; };
  const opts = (o) => Object.entries(o);
  const banner = () => (commerce.synthetic ? [el('p', { class: 'ms-synthetic', role: 'note' }, 'Synthetic test orders. Not real: no real people, payments, parcels or carriers.')] : []);
  const failed = (slug, r) => [panel(section(slug).title, [el('p', { class: 'error-box', role: 'alert' }, r.code === 'UNKNOWN_JOB' ? 'This order was not found.' : 'This information is not available right now. Please try again later.')], { wide: true })];
  // one container per page that is filled again after every change, so that the page keeps its place
  const page = (draw) => { const host = el('div', { class: 'ff-page' }); const fill = (d) => host.replaceChildren(...banner(), ...draw(d, fill).flat().filter(Boolean)); return { host, fill }; };

  function picture(m, save) {
    if (!pictures.has(m.id)) { const u = commerce.media(m.id, m.sha256, (why) => noSound.set(m.id, why)); pictures.set(m.id, u); u.then((x) => { if (!x) pictures.delete(m.id); }); } // not loaded: asked again the next time
    if (m.kind === 'audio') {
      const a = el('audio', { controls: '', preload: 'metadata', controlslist: save ? null : 'nodownload', 'aria-label': 'Sound: ' + m.name }), note = meta([FORMAT[m.type], m.size && size(m.size)].filter(Boolean).join(' · ')), box = el('div', { class: 'ff-sound' }, el('strong', {}, m.name), a, note);
      a.addEventListener('play', () => document.querySelectorAll('.ff-sound audio').forEach((x) => { if (x !== a) x.pause(); })); // two versions are heard one after the other
      pictures.get(m.id).then((u) => { if (!u) { a.remove(); note.textContent = { refused: 'This sound is not available any more.', changed: 'This sound did not arrive whole, so it is not played. Reload the page to try again.' }[noSound.get(m.id)] || 'This sound could not be loaded. Reload the page to try again.'; return; } a.src = u; if (save) box.append(el('a', { class: 'btn btn-ghost', href: u, download: m.name }, 'Save ' + (FORMAT[m.type] || 'the file')), m.sha256 ? meta('Arrived whole: compared with the file the seller handed over') : ''); });
      return box;
    }
    if (m.kind === 'file') { const a = el('a', { class: 'ff-file', download: m.name }, m.name); pictures.get(m.id).then((u) => { if (u) a.href = u; }); return a; }
    if (m.kind === 'video') { const v = el('video', { class: 'ff-video', controls: '', muted: '', playsinline: '', preload: 'metadata', 'aria-label': 'Video: ' + m.name }); pictures.get(m.id).then((u) => { if (u) v.src = u; }); return v; }
    const img = el('img', { alt: 'Photo: ' + m.name }), b = el('button', { type: 'button', class: 'ff-shot', 'aria-label': 'Enlarge photo: ' + m.name }, img);
    pictures.get(m.id).then((u) => { if (u) img.src = u; });
    b.addEventListener('click', () => { const close = el('button', { type: 'button', class: 'btn btn-ghost' }, 'Close'), d = el('dialog', { class: 'ms-dialog ff-zoom', 'aria-label': m.name }, el('img', { src: img.src, alt: 'Photo: ' + m.name }), el('p', { class: 'acct-actions' }, close)); const end = () => { d.close(); d.remove(); }; close.addEventListener('click', end); d.addEventListener('cancel', end); document.body.append(d); d.showModal(); });
    return b;
  }
  const gallery = (list, save) => (list && list.length ? el('div', { class: 'ff-shots' }, ...list.map((m) => picture(m, save === true))) : '');
  async function upload(files) {
    const ids = [], big = files.find((f) => f.size > MAX && !/^image\//.test(f.type)); if (big) return { problem: '“' + big.name + '” has ' + size(big.size) + '. At most ' + size(MAX) + ' per file. FLAC is smaller than WAV, MP3 is smaller still.' };
    for (const f of files) { const r = await commerce.upload(await smaller(f), f.name); if (r.status !== 'OK') return { problem: words(r) }; ids.push(r.data.id); }
    return { ids };
  }
  const REASON = () => [{ name: 'reason', label: 'Why does the date move?', type: 'select', options: [['', 'Choose a reason'], ...opts(choices.reasons)], required: true }, { name: 'reason_note', label: 'A few words for the buyer (optional)', type: 'text', max: '300' }];
  // Sends a change. When Commerce needs more (a reason for a later date, an accepted risk), it is asked for here and sent again; it is never skipped.
  async function send(path, body, done, message, tell = words) {
    const r = await commerce.post(path, body);
    if (r.status === 'OK') { say(message); done(r.data); return null; }
    if (r.code === 'DELAY_REASON_REQUIRED') {
      const why = await ask({ title: 'The delivery date moves', body: (r.detail && r.detail.to ? 'From ' + date(r.detail.from * 1000) + ' to ' + date(r.detail.to * 1000) + '. ' : '') + 'The buyer will see the new date and your reason. The original promise stays on the order.', fields: REASON(), confirm: 'Save with this reason' });
      return why ? send(path, { ...body, ...why }, done, message, tell) : null;
    }
    if (r.code === 'CAPACITY_RISK' || r.code === 'TIME_RISK') {
      const d = r.detail || {}, full = r.code === 'CAPACITY_RISK' || d.what === 'busy', text = r.code === 'CAPACITY_RISK'
        ? 'You set a limit of ' + d.limit + (d.limit === 1 ? ' piece' : ' pieces') + ' at the same time. With this order you would have up to ' + d.most + ', on ' + days(d.days) + '. Being late is likely. Your decision is recorded.'
        : d.what === 'busy' ? 'You set a limit of ' + d.limit + (d.limit === 1 ? ' piece' : ' pieces') + ' at the same time. With this work you would have up to ' + d.jobs + ', on ' + days(d.days) + '. Being late is likely. Your decision is recorded.'
        : d.what === 'ship' ? 'You plan at most ' + days(d.promised_days) + ' on the way. 8 of 10 of your last ' + d.orders + ' parcels needed up to ' + days(d.real_days) + '. Buyers would get a date that carriers have not kept so far. Your decision is recorded.'
        : 'You plan ' + days(d.promised_days) + ' of work. Your last ' + d.orders + ' finished orders took ' + days(d.real_days) + ' on average. Buyers would get a date you have not kept so far. Your decision is recorded.';
      return await confirmDialog({ title: full ? 'This is more than your capacity' : 'This is shorter than your real time', body: text, confirm: r.code === 'CAPACITY_RISK' ? 'Accept anyway' : full ? 'Send anyway' : 'Save anyway', danger: true }) ? send(path, { ...body, accept_risk: true, acceptRisk: true }, done, message, tell) : null;
    }
    return tell(r);
  }
  const shipping = createShipping({ commerce, say, link, tools: { ask, chip, meta, date, when, days, words, send, input, source, choices: () => choices } });
  // an open page asks now and then whether something changed, and reads again only then
  const follow = (host, path, fill) => shipping.live(host, async () => { const r = await commerce.get(path); if (r.status === 'OK') fill(r.data); return r.status === 'OK'; });
  const act = (base, fill) => async (action, body, message) => { const p = await send(base + '/' + action, body, fill, message); if (p) say(p); return p; };
  /** A dialog whose files are uploaded first and whose answer then goes to one action. */
  const form = (go, action, message, spec, fixed = {}) => ask({ ...spec, send: async (v) => {
    const { files, sounds, ...rest } = v; let media;
    if (files && files.length) { const u = await upload(files); if (u.problem) return u.problem; media = u.ids; }
    if (sounds) { for (const t of sounds.take) { const r = await commerce.post(spec.base + '/sound', t); if (r.status !== 'OK') return words(r); (media ||= []).push(r.data.id); } if (sounds.from.length) rest.madeWith = sounds.from; if (sounds.own) rest.ownSound = true; }
    return go(action, { ...fixed, ...rest, ...(media ? { media } : {}) }, message);
  } });

  // ---------- shared views of one item ----------
  function head(j, seller) {
    const moved = !j.deliveredAt && j.current && j.current.deliverBy.slice(0, 10) !== j.promise.deliverBy.slice(0, 10), later = moved && j.current.deliverBy > j.promise.deliverBy, last = j.changes[j.changes.length - 1];
    return el('section', { class: 'panel wide ff-head' },
      el('div', { class: 'ff-title' }, el('div', {}, el('h2', {}, j.title), meta((j.quantity > 1 ? j.quantity + ' pieces · ' : '') + j.typeName + ' · ' + (seller ? 'Order ' + j.orderId.slice(-6) : j.seller) + ' · ordered ' + date(j.orderedAt, true))), chip(stateName(j, seller), TONE[j.status])),
      el('div', { class: 'ff-dates' },
        el('div', { class: 'ff-date' }, el('span', { class: 'l' }, 'Original promise'), el('strong', {}, 'by ' + date(j.promise.deliverBy)), meta('Set on ' + date(j.promise.madeAt) + '. It never changes.')),
        j.deliveredAt ? el('div', { class: 'ff-date ff-now' }, el('span', { class: 'l' }, 'Delivered'), el('strong', {}, date(j.deliveredAt)), meta(j.proof && j.proof.onTime ? 'Within the original promise' : days(j.daysLate) + ' after the original promise'))
          : j.current ? el('div', { class: 'ff-date ff-now' + (later ? ' ff-later' : '') }, el('span', { class: 'l' }, 'Now expected'), el('strong', {}, (j.physical && j.current.deliverFrom.slice(0, 10) !== j.current.deliverBy.slice(0, 10) ? date(j.current.deliverFrom) + ' – ' : 'by ') + date(j.current.deliverBy)), meta(later ? 'Later than promised' : moved ? 'Earlier than promised' : 'As promised')) : j.noDate ? el('div', { class: 'ff-date ff-now ff-later' }, el('span', { class: 'l' }, 'Now expected'), el('strong', {}, 'Not known'), meta(j.noDate + '. A new date comes when it is sent again.')) : '',
        j.daysLeft !== null ? el('div', { class: 'ff-date' }, el('span', { class: 'l' }, 'Time left'), el('strong', {}, j.daysLeft ? 'about ' + days(j.daysLeft) : 'today'), meta('Until it is delivered')) : ''),
      later && last && last.days > 0 ? el('p', { class: 'ff-why' + (last.given ? '' : ' ff-nowhy') }, el('strong', {}, last.given ? 'Why: ' + reasonOf(last, seller) : 'The seller has not said why yet'), last.note ? ' — “' + last.note + '”' : '', ' ', last.by === 'carrier' ? source('carrier', seller) : '') : '');
  }
  const reasonOf = (r, seller) => (seller ? r.reason : r.reason.replace("the buyer's", 'your').replace('The buyer asked', 'You asked'));
  // a planned day that has passed is never shown as if it were still to come
  const nowText = (j, s, seller) => (j.waitingFor === 'buyer' ? (seller ? ', waiting for the buyer' : ', waiting for you') : s.expectedEnd ? (s.expectedEnd < j.asOf ? ', was planned until ' : ', expected to end ') + date(s.expectedEnd) : '');
  function makingPanel(j, seller) {
    const p = j.stages.filter((s) => s.part === 'production'), done = p.filter((s) => s.state === 'done').length, now = p.find((s) => s.state === 'active');
    return panel('Making progress', [
      el('div', { class: 'ff-progress' }, el('strong', { class: 'ff-big' }, j.progress + '%'), el('div', {}, bar(j.progress, 'Making progress'), meta(done + ' of ' + p.length + ' steps finished')))
      , now ? el('p', {}, 'Now: ', el('strong', {}, now.name), nowText(j, now, seller)) : el('p', {}, 'The work is finished.')
    ], { hint: seller ? 'Counts finished steps only. Nobody can type this number.' : 'Counts finished steps only. It is not the time until delivery; that is in the Delivery Timeline.' });
  }
  function timeline(j, seller) {
    const a = +new Date(j.promise.madeAt), marks = [['promise', j.promise.deliverBy, 'Promised ' + date(j.promise.deliverBy)], j.deliveredAt ? ['done', j.deliveredAt, 'Delivered ' + date(j.deliveredAt)] : j.current ? ['estimate', j.current.deliverBy, 'Expected ' + date(j.current.deliverBy)] : null].filter(Boolean);
    const end = Math.max(...marks.map((m) => +new Date(m[1]))) , at = (v) => Math.max(0, Math.min(100, 100 * (+new Date(v) - a) / Math.max(DAY, end - a))), track = el('div', { class: 'ff-track', 'aria-hidden': 'true' });
    const fill = el('i', { class: 'ff-done' }); fill.style.width = at(j.deliveredAt || j.asOf) + '%'; track.append(fill);
    for (const [k, v] of marks) { const m = el('b', { class: 'ff-mark ff-mark-' + k }); m.style.left = at(v) + '%'; track.append(m); }
    const rows = j.stages.map((s) => {
      const mat = s.key === 'materials' && j.materials, extra = mat && s.state !== 'waiting' ? [el('div', { class: 'ff-mat' }, chip(j.materials.stateName, /shortage/.test(j.materials.stateName) && s.state === 'active' ? 'bad' : s.state === 'done' ? 'ok' : 'ask'), s.state === 'active' && j.materials.expectedReady ? el('span', {}, ' Expected ready ', el('strong', {}, date(j.materials.expectedReady))) : ''),
        j.materials.note && s.state === 'active' ? el('p', { class: 'ff-quote' }, '“' + j.materials.note + '”') : '',
        j.materials.history.length > 1 ? el('details', {}, el('summary', {}, 'All ' + j.materials.history.length + ' material updates'), el('ul', { class: 'ff-mini' }, ...j.materials.history.slice().reverse().map((h) => el('li', {}, date(h.at) + ' · ' + h.stateName + (h.reason ? ' · ' + h.reason : '') + (h.note ? ' · “' + h.note + '”' : ''))))) : ''] : [];
      return el('li', { class: 'ff-step ff-' + s.state + (mat ? ' ff-materials' : ''), 'aria-current': s.state === 'active' ? 'step' : null }, el('div', {}, el('strong', {}, s.key === 'shipped' && s.state === 'active' ? 'Handing over to the carrier' : s.name), s.again ? ' ' : '', s.again ? chip('Done again') : '', ...extra),
        el('span', { class: 'meta' }, s.state === 'done' ? (s.unseen ? 'No scan' : date(s.doneAt)) : s.state === 'active' ? (s.part === 'delivery' ? j.noDate || (['ready_to_ship', 'label_created'].includes(j.status) && s.key !== 'shipped' ? 'Waits for the new parcel' : 'Now') : 'Now' + nowText(j, s, seller).replace('expected to end', 'until').replace(', was', ' · was')) : s.part === 'production' ? days(s.days) : ''));
    });
    return panel('Delivery Timeline', [
      j.daysLeft !== null ? el('p', { class: 'ff-left' }, el('strong', { class: 'ff-big' }, j.daysLeft ? days(j.daysLeft) : 'Today'), ' ', j.daysLeft ? 'left until delivery' + (j.stages.some((s) => s.key === 'materials' && s.state !== 'done') ? ', with the time for materials in it' : '') : 'expected') : '',
      track, el('p', { class: 'ff-legend' }, el('span', {}, 'Ordered ' + date(j.promise.madeAt)), ...marks.map(([k, , t]) => el('span', { class: 'ff-key-' + k }, t))), el('ol', { class: 'ff-steps' }, ...rows)
    ], { hint: seller ? 'Exactly what the buyer sees.' : 'From your order to your door.' });
  }
  function changesPanel(j, seller) {
    // the same cause on several days in a row is shown as one line, from the first date to the last; Commerce keeps each move
    const rows = []; for (const c of j.changes) { const l = rows[rows.length - 1]; if (l && l.by === c.by && l.reason === c.reason && l.note === c.note) { l.to = c.to; l.at = c.at; l.days = Math.round((+new Date(l.to.slice(0, 10)) - +new Date(l.from.slice(0, 10))) / DAY); } else rows.push({ ...c, days: Math.round((+new Date(c.to.slice(0, 10)) - +new Date(c.from.slice(0, 10))) / DAY) }); }
    const seen = rows.filter((r) => r.days); // moved by hours within one day: nothing to tell
    return seen.length ? panel('Changes of the delivery date', [el('ul', { class: 'list ff-changes' }, ...seen.reverse().map((r) => el('li', {}, el('span', {}, el('strong', {}, date(r.from) + ' → ' + date(r.to)), ' (' + (r.days > 0 ? '+' : '') + r.days + ')', meta(reasonOf(r, seller) + (r.note ? ' — “' + r.note + '”' : ''))), el('span', { class: 'meta' }, source(r.by, seller), ' ' + date(r.at)))))], { hint: 'Original promise: ' + date(j.promise.deliverBy, true) + '. Every change stays here.' }) : '';
  }
  // the parcel itself is drawn by shipping.mjs: buyer and seller get the same picture of it
  function parcels(j, seller, note, again) {
    const back = (j.returns || []).slice().reverse().map((s) => shipping.parcel(s, { seller, closed: true, actions: seller || !again ? [] : shipping.returnActions(s, again) }));
    return [...back, ...j.shipments.slice().reverse().map((s) => shipping.parcel(s, { seller, note, closed: !!j.deliveredAt, actions: seller && again && !s.replaced && ['lost', 'back_at_sender'].includes(s.state) && !j.deliveredAt ? [button('Send it again', () => shipping.sendAgain(s, again), true)] : [] }))];
  }
  const SAME = (h) => (h.same ? 'the files of the accepted version ' + h.version : 'other files than in the accepted version ' + h.version);
  const EVENTS = { stage_done: (e) => (e.data && e.data.name) + ': done', stage_again: (e) => (e.data && e.data.name) + ': has to be done again', materials: (e) => 'Materials: ' + (choices.materials[e.data.state] || e.data.state), expected: (e) => 'New expected end of this step: ' + date(e.data.expected_end), update: () => 'News from the maker', design: (e) => 'Design version ' + e.data.version, preview: (e) => 'The finished piece, version ' + e.data.version, design_approved: (e) => 'Design version ' + e.data.version + ' confirmed', design_changes: (e) => 'Changes asked for design version ' + e.data.version, acceptance_approved: (e) => 'Finished piece accepted: version ' + e.data.version, acceptance_changes: (e) => 'Changes asked on the finished piece, version ' + e.data.version, parcel: (e) => 'Parcel entered: ' + e.data.carrier, delivered: () => 'Delivered', issue: () => 'Help asked', issue_to_sercle: () => 'Sercle was asked to decide', issue_decided: () => 'Sercle has decided', issue_closed: () => 'Request closed', explained: (e) => 'Reason for the later date: ' + (choices.reasons[e.data.reason] || ''), files: (e) => 'Files delivered' + (e.data && e.data.version ? ': ' + SAME(e.data) : ''), label_cancelled: () => 'Label cancelled', handed_over: () => 'Handed over to the carrier, not scanned yet', pickup_booked: () => 'Pickup booked', return_label: () => 'Return label made', return_handed: () => 'Return handed over, not scanned yet', return_cancelled: () => 'Return label cancelled', send_again: () => 'It is sent again', hold: () => 'On hold', hold_end: () => 'Hold ended', refunded: () => 'Refunded' };
  function news(j, seller) {
    const list = j.events.filter((e) => EVENTS[e.type]).slice().reverse(), item = (e) => el('li', {}, el('div', { class: 'ff-news-h' }, el('strong', {}, EVENTS[e.type](e)), el('span', { class: 'meta' }, source(e.source, seller), ' ' + when(e.at))), e.text ? el('p', { class: 'ff-quote' }, '“' + e.text + '”') : '', gallery((e.media || []).filter((m) => m.kind !== 'audio')), (e.media || []).some((m) => m.kind === 'audio') ? meta('With sound: ' + e.media.filter((m) => m.kind === 'audio').map((m) => m.name).join(', ')) : '');
    return list.length ? panel(j.madeToOrder ? 'News from the workshop' : 'What happened', [el('ul', { class: 'ff-news' }, ...list.slice(0, 5).map(item)), list.length > 5 ? el('details', {}, el('summary', {}, 'Earlier (' + (list.length - 5) + ')'), el('ul', { class: 'ff-news' }, ...list.slice(5).map(item))) : '']) : '';
  }
  // what one version is made of. A stopped one is not played to the buyer: its consent or licence is gone
  const madeOf = (d) => (d.madeWith && d.madeWith.length ? meta('Made with ' + d.madeWith.map((x) => '“' + x.title + '”' + (x.how === 'licence' ? ' (licensed to the seller)' : '')).join(', ')) : d.ownSound ? meta('The seller says: their own sound') : '');
  const heard = (d, seller) => [madeOf(d), d.stopped ? el('p', { class: 'ff-badt' }, 'This version cannot be used now: ' + d.stopped.text + '.') : '', d.stopped && !seller ? '' : gallery(d.media)];
  function versions(j, seller) {
    const make = (title, l, word) => (l.length ? panel(title, [el('ul', { class: 'ff-news' }, ...l.slice().reverse().map((d) => el('li', {}, el('div', { class: 'ff-news-h' }, el('strong', {}, word + ' ' + d.version), chip({ waiting: seller ? 'Waiting for the buyer' : 'Waiting for you', approved: word === 'Version' && l === j.previews ? 'Accepted' : 'Confirmed', changes: 'Changes asked', not_chosen: 'Not chosen', replaced: 'Replaced', reopened: 'Was accepted, then opened again' }[d.state], { waiting: 'ask', approved: 'ok' }[d.state])), meta('Sent ' + when(d.sentAt) + (d.decidedAt ? ' · answered ' + when(d.decidedAt) : '')), d.text ? el('p', { class: 'ff-quote' }, '“' + d.text + '”') : '', heard(d, seller), d.answer ? el('p', { class: 'ff-answer' }, (seller ? 'Buyer' : 'You') + ': “' + d.answer + '”') : '')))], { hint: 'Every version and every answer is kept.' }) : '');
    return [make(j.type === 'service' ? 'Drafts' : 'Designs', j.designs, 'Version'), make('Finished piece', j.previews, 'Version')];
  }
  function messages(j, go, seller) {
    return panel(seller ? 'Messages with the buyer' : 'Contact the seller', [j.messages.length ? el('ul', { class: 'ff-chat' }, ...j.messages.map((m) => el('li', { class: (m.by === 'seller') === seller ? 'ff-me' : '' }, el('p', {}, m.text), meta((m.by === 'seller' ? (seller ? 'You' : j.seller) : seller ? 'Buyer' : 'You') + ' · ' + when(m.at))))) : el('p', { class: 'hint' }, 'No messages yet.'),
      el('p', { class: 'acct-actions' }, button('Write a message', () => form(go, 'message', 'Message sent.', { title: seller ? 'Message to the buyer' : 'Message to ' + j.seller, fields: [{ name: 'text', label: 'Message', type: 'textarea', required: true }], confirm: 'Send' })))]);
  }
  function issues(j, go, seller) {
    const names = { buyer: seller ? 'Buyer' : 'You', seller: seller ? 'You' : j.seller, sercle: 'Sercle' }, STATE = { open: seller ? 'Waiting for your answer' : 'Waiting for the seller', answered: seller ? 'You answered' : 'The seller answered', with_sercle: 'Sercle decides', decided: 'Decided', closed: 'Closed' };
    return j.issues.map((x) => panel(x.typeName, [el('p', {}, chip(STATE[x.state], { open: 'ask', answered: 'ask', with_sercle: 'ask', decided: 'ok' }[x.state]), ' Asked for: ' + x.want.toLowerCase()),
      el('ul', { class: 'ff-chat' }, ...x.log.filter((l) => l.text || l.media.length || l.what === 'asked_sercle').map((l) => el('li', { class: (l.by === 'seller') === seller && l.by !== 'sercle' ? 'ff-me' : '' }, el('p', {}, l.text || (l.what === 'asked_sercle' ? 'Asked Sercle to decide.' : '')), gallery(l.media), meta(names[l.by] + ' · ' + when(l.at))))),
      x.decision ? el('p', { class: 'ff-why' }, el('strong', {}, x.decision.outcome + '.'), ' ' + x.decision.note) : '',
      ['open', 'answered'].includes(x.state) ? el('p', { class: 'acct-actions' }, button('Answer', () => form(go, 'issue-reply', 'Answer sent.', { title: 'Your answer', fields: [{ name: 'text', label: 'Answer', type: 'textarea', required: true }, { name: 'files', label: 'Photos (optional)', type: 'files' }], confirm: 'Send' }, { issue: x.id }), seller),
        ...(seller ? [] : [button('Ask Sercle to decide', () => form(go, 'issue-to-sercle', 'Sercle will look at it.', { title: 'Ask Sercle to decide', body: 'Sercle reads what you both wrote, the dates and the scans, and decides. If a refund is due, it goes back to the way you paid.', fields: [{ name: 'text', label: 'Anything to add? (optional)', type: 'textarea' }], confirm: 'Ask Sercle' }, { issue: x.id })), button('It is solved', () => go('issue-close', { issue: x.id }, 'Closed.'))])) : ''], { hint: 'Started ' + date(x.openedAt) }));
  }

  // ---------- buyer ----------
  const row = (j, slug, right) => el('li', { class: 'ff-row' }, el('div', { class: 'ff-row-t' }, j.id.startsWith('job_') ? link(slug, j.title, { class: 'ff-link' }, j.id) : el('strong', {}, j.title), meta([j.quantity > 1 ? j.quantity + ' pieces' : null, j.typeName, right ? null : j.seller].filter(Boolean).join(' · ')), j.progress !== null && !j.deliveredAt && j.status !== 'stopped' ? el('div', { class: 'ff-row-b' }, bar(j.progress, 'Making progress'), el('span', { class: 'meta' }, 'Made ' + j.progress + '%')) : ''),
    el('div', { class: 'ff-row-s' }, chip(stateName(j, right), TONE[j.status]), j.deliveredAt ? meta((j.type === 'digital' ? 'Since ' : 'Delivered ') + date(j.deliveredAt)) : j.estimate ? meta('Expected ' + date(j.estimate) + ' · ' + days(j.daysLeft) + ' left') : j.noDate ? meta(j.noDate + ': no date now') : '', !j.deliveredAt && j.estimate && j.estimate.slice(0, 10) > j.promisedBy.slice(0, 10) ? meta('Promised ' + date(j.promisedBy)) : '', j.type === 'digital' ? link('library', 'Open My Library', { class: 'ff-small' }) : ''));
  // orders that were paid together in one cart stand together; each stays an order of its own, with its own delivery and help
  const together = (orders) => { const out = []; for (const o of orders) { const l = o.purchaseId && out.find((x) => x[0].purchaseId === o.purchaseId); if (l) l.push(o); else out.push([o]); } return out; };
  const rows = (o) => el('ul', { class: 'ff-rows' }, ...o.items.map((i) => row(i, 'purchases')));
  const paid = (o) => ({ ...o.total, amountMinor: o.total.amountMinor + (o.tax ? o.tax.amountMinor : 0) });   // what left the buyer's card for this order
  const about = (o) => ['Total ' + formatMoney(paid(o)) + (o.tax && o.tax.amountMinor ? ' with ' + formatMoney(o.tax) + ' tax' : ''), o.refunded ? 'refunded ' + formatMoney(o.refunded) + (o.tax && o.tax.amountMinor ? ' and the tax on it' : '') : null, o.items.length > 1 ? o.items.length + ' items' : null, o.parcels > 1 ? o.parcels + ' parcels' : null].filter(Boolean).join(' · ');
  async function purchases(history) {
    const r = await commerce.get('/fulfillment/orders'); if (r.status !== 'OK') return history;
    const ask1 = r.data.orders.flatMap((o) => o.items).filter((i) => i.waitingFor === 'buyer');
    return [...banner(),
      ask1.length ? el('section', { class: 'panel wide ff-ask' }, el('h2', {}, ask1.length === 1 ? 'One thing needs you' : ask1.length + ' things need you'), el('ul', { class: 'list' }, ...ask1.map((i) => el('li', {}, link('purchases', i.title, {}, i.id), el('span', {}, i.status === 'confirm_receipt' ? 'Did it arrive?' : 'Please check and decide'))))) : '',
      ...together(r.data.orders).map((l) => (l.length === 1 ? panel('Order of ' + date(l[0].orderedAt, true), [rows(l[0])], { wide: true, hint: about(l[0]) }) : panel('Purchase of ' + date(l[0].orderedAt, true), l.map((o) => el('div', { class: 'ct-group' }, el('p', { class: 'ct-order' }, el('strong', {}, o.items[0].seller), ' · ' + about(o)), rows(o))), { wide: true, hint: 'Paid once: ' + formatMoney({ ...l[0].total, amountMinor: l.reduce((n, o) => n + paid(o).amountMinor, 0) }) + ' · ' + l.length + ' sellers, each sends separately' }))),
      ...history].filter(Boolean);
  }
  // Files: every version that was shown is there to hear or see again, and the buyer says which one it is. Nothing is paid or delivered by that.
  function compare(j, go) {
    const all = j.previews.slice().reverse(), last = all[0], any = j.acceptedVersion !== undefined, // an older Commerce takes a yes for the newest version only
       sound = all.some((d) => d.media.some((m) => m.kind === 'audio'));
    const accept = (d) => async () => { if (await confirmDialog({ title: 'Accept version ' + d.version + '?', body: 'The seller then delivers the files. Nothing is paid by this, and what you may do with the work stays as you agreed when you ordered it.', confirm: 'Accept version ' + d.version })) await go('acceptance-decision', { version: d.version, approve: true, ...(d === last ? {} : { latest: last.version }) }, 'Version ' + d.version + ' is accepted. The seller delivers it next.'); };
    return el('section', { class: 'panel wide ff-ask' }, el('h2', {}, all.length > 1 ? (sound ? 'Listen, compare and choose a version' : 'Compare and choose a version') : sound ? 'Please listen to the finished piece' : 'Please look at the finished piece'), el('p', {}, (sound ? 'This is for listening. ' : '') + 'The files are delivered after you accept a version.'),
      el('div', { class: 'ff-compare' }, ...all.map((d) => el('article', { class: 'ff-version' }, el('div', { class: 'ff-news-h' }, el('h3', {}, 'Version ' + d.version), d === last ? chip('Newest', 'ask') : ''), meta('Sent ' + when(d.sentAt)), d.text ? el('p', { class: 'ff-quote' }, '“' + d.text + '”') : '', ...[heard(d)].flat(), d.answer ? el('p', { class: 'ff-answer' }, 'You: “' + d.answer + '”') : '', d.stopped || !d.media.length || (d !== last && !any) ? '' : el('p', { class: 'acct-actions' }, button('Accept version ' + d.version, accept(d), d === last))))),
      el('p', { class: 'acct-actions' }, button('Ask for changes', () => form(go, 'acceptance-decision', 'Your wishes were sent to the maker.', { title: 'What should be different?', body: 'All versions and your answer are kept. A change can move the delivery date; you will see by how much.', fields: [{ name: 'text', label: 'What should be different', type: 'textarea', required: true }], confirm: 'Send' }, { version: last.version, approve: false }))), el('p', { class: 'hint' }, 'Accepting does not pay anything and gives no further rights. The time you need does not count as a delay of the maker.'));
  }
  function decision(j, go) {
    const d = j.status !== 'waiting_for_buyer' ? null : j.activeStage === 'design' ? ['design-decision', j.designs[j.designs.length - 1], j.type === 'service' ? 'Please check this draft' : 'Please check this design', 'Work goes on after you confirm.', 'Confirm this version'] : ['acceptance-decision', j.previews[j.previews.length - 1], 'Please look at the finished piece', j.physical ? 'It is packed after you accept it.' : 'The files are delivered after you accept it.', 'Accept it'];
    if (d && d[0] === 'acceptance-decision' && !j.physical) return compare(j, go);
    if (d) return el('section', { class: 'panel wide ff-ask' }, el('h2', {}, d[2]), el('p', {}, 'Version ' + d[1].version + '. ' + d[3]), d[1].text ? el('p', { class: 'ff-quote' }, '“' + d[1].text + '”') : '', heard(d[1]),
      el('p', { class: 'acct-actions' }, button(d[4], () => go(d[0], { version: d[1].version, approve: true }, 'Confirmed. The maker was told.'), true), button('Ask for changes', () => form(go, d[0], 'Your wishes were sent to the maker.', { title: 'What should be different?', body: 'This version and your answer are kept. A change can move the delivery date; you will see by how much.', fields: [{ name: 'text', label: 'What should be different', type: 'textarea', required: true }], confirm: 'Send' }, { version: d[1].version, approve: false }))), el('p', { class: 'hint' }, 'The time you need is shown as your own. It does not count as a delay of the maker.'));
    if (j.status === 'confirm_receipt') return el('section', { class: 'panel wide ff-ask' }, el('h2', {}, 'Did it arrive?'), el('p', {}, 'The seller says it was delivered. No carrier has confirmed this.'), el('p', { class: 'acct-actions' }, button('Yes, I have it', () => go('received', {}, 'Thank you. Delivery is confirmed.'), true), button('No, it is not here', () => issue(j, go, 'not_received'))));
    return '';
  }
  const issue = (j, go, type) => form(go, 'issue', 'Sent to the seller.', { title: 'Get help with this item', body: 'The seller answers first. If that does not help, Sercle decides.', fields: [{ name: 'type', label: 'What is wrong?', type: 'select', options: opts(choices.issues), value: type }, { name: 'want', label: 'What would help?', type: 'select', options: opts(choices.wants) }, { name: 'text', label: 'What happened', type: 'textarea', required: true }, { name: 'files', label: 'Photos (optional)', type: 'files' }], confirm: 'Send to the seller' });
  async function purchase(id) {
    await load(); const r = await commerce.get('/fulfillment/jobs/' + id); if (r.status !== 'OK') return failed('purchases', r);
    const { host, fill } = page((j, again) => {
      const refresh = async () => { const n = await commerce.get('/fulfillment/jobs/' + id); if (n.status === 'OK') again(n.data); };
      const go = act('/fulfillment/jobs/' + id, again), open = j.issues.some((x) => ['open', 'answered', 'with_sercle'].includes(x.state)), a = j.shipTo;
      return [head(j), decision(j, go), ...(open ? issues(j, go, false) : []), j.madeToOrder ? makingPanel(j) : '', timeline(j), ...(open ? [] : issues(j, go, false)), j.files.length ? panel('Your files', [j.handedOver && j.handedOver.version ? el('p', {}, 'These are ' + SAME(j.handedOver) + '.') : '', gallery(j.files, true)], { hint: 'Delivered ' + date(j.deliveredAt) + '. What you may do with them is what you agreed to when you ordered.' }) : '', ...parcels(j, false, null, refresh), news(j), agreed(j.agreed), ...versions(j), changesPanel(j), messages(j, go, false),
        panel('Help, refund or dispute', [el('p', {}, open ? 'Your request is open; see above.' : 'Late, damaged, not what you ordered, or you want to cancel? Start here. It reaches the seller, and Sercle if you cannot agree.'), el('p', { class: 'acct-actions' }, open ? '' : button('Something is wrong', () => issue(j, go)), j.shipments.length && !j.moreParcels && !j.deliveredAt && j.status !== 'confirm_receipt' && j.status !== 'stopped' ? button('I have received it', async () => { if (await confirmDialog({ title: 'You have this item?', body: 'Only confirm when it is really in your hands. It is kept as proof of delivery.', confirm: 'Yes, I have it' })) await go('received', {}, 'Delivery is confirmed.'); }) : '')]),
        panel('Order details', [facts([['Price', formatMoney(j.amount)], ['Order', j.orderId], ['Seller', j.seller], j.note && ['Your note', '“' + j.note + '”'], a && ['Goes to', [a.name, a.line1, a.line2, [a.postal, a.city].filter(Boolean).join(' '), a.region, a.country].filter(Boolean).join(', ')], j.proof && ['Proof of delivery', { carrier: 'Scan of the carrier', buyer: 'Confirmed by you', sercle: 'Files handed over on Sercle' }[j.proof.source] + (j.proof.scans[0] && j.proof.scans[0].place ? ', ' + j.proof.scans[0].place : '') + ', ' + when(j.proof.at)]])])];
    });
    fill(r.data); return [follow(host, '/fulfillment/jobs/' + id, fill), host];
  }

  // ---------- Fulfillment Studio ----------
  const FLAG = { no_update: 'Buyer heard nothing for a week', delay_without_reason: 'Say why the date moved', label_without_parcel: 'Carrier has not scanned it', parcel_not_moving: 'Parcel stopped moving', delivery_not_confirmed: 'Buyer has not confirmed', date_moved_often: 'Date moved often' };
  const FILTERS = [['open', 'All open', (j) => !j.deliveredAt && j.status !== 'stopped'], ['new', 'To confirm', (j) => j.status === 'new'], ['materials', 'Materials', (j) => j.status === 'materials'], ['making', 'In work', (j) => ['scheduled', 'in_production'].includes(j.status)], ['buyer', 'Waiting for buyer', (j) => j.waitingFor === 'buyer'], ['ship', 'To pack and ship', (j) => ['packing', 'ready_to_ship', 'ready_to_deliver', 'label_created'].includes(j.status)], ['way', 'In transit', (j) => ['on_the_way', 'out_for_delivery'].includes(j.status)], ['care', 'Needs care', (j) => !j.deliveredAt && (j.status === 'delivery_problem' || j.issueOpen || j.daysLate > 0 || j.flags.some((f) => FLAG[f]))], ['done', 'Delivered', (j) => !!j.deliveredAt]];
  function orders(d, again) {
    const wrap = el('div', { class: 'ff-queue' }), chips = el('div', { class: 'ms-chips', role: 'group', 'aria-label': 'Filter' }), draw = () => {
      const f = FILTERS.find((x) => x[0] === hosts.filter), l = d.jobs.filter(f[2]).sort((a, b) => (a.promisedBy < b.promisedBy ? -1 : 1));
      chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === hosts.filter)));
      wrap.replaceChildren(l.length ? el('ul', { class: 'ff-rows' }, ...l.map((j) => { const x = row(j, 'seller', true), care = [...j.flags.filter((k) => FLAG[k]).map((k) => FLAG[k]), j.issueOpen ? 'The buyer asked for help' : null, j.daysLate && !j.deliveredAt ? days(j.daysLate) + ' after the promise' : null].filter(Boolean); if (care.length) x.querySelector('.ff-row-t').append(el('p', { class: 'ff-care' }, care.join(' · '))); return x; })) : el('p', { class: 'empty' }, 'Nothing here.'));
    };
    for (const [k, t, f] of FILTERS) { const n = d.jobs.filter(f).length, b = el('button', { type: 'button', class: 'pill', 'data-k': k, 'aria-pressed': 'false' }, t + ' ' + n); b.addEventListener('click', () => { hosts.filter = k; draw(); }); chips.append(b); }
    draw(); const ready = d.jobs.filter((j) => j.status === 'ready_to_ship').length;
    return [panel('Orders', [chips, wrap], { wide: true, hint: 'The oldest promise first.' }), ready ? ship(d, again) : ''];
  }
  // Several orders at once: one line is one parcel. Each line is checked alone; a wrong number stops only its own line.
  function ship(d, again) {
    const groups = Object.values(d.jobs.filter((j) => j.status === 'ready_to_ship').reduce((o, j) => { (o[j.orderId] ??= []).push(j); return o; }, {}));
    const lines = groups.map((g, n) => {
      const boxes = g.map((j) => { const c = el('input', { type: 'checkbox', value: j.id }); c.checked = true; return el('label', { class: 'ff-check' }, c, ' ' + j.title); }), carrier = el('select', { id: 'ff-c' + n }, ...d.carriers.map((c) => el('option', { value: c.id }, c.name))), num = el('input', { id: 'ff-t' + n, type: 'text', maxlength: '60', autocomplete: 'off', placeholder: 'SIM-UPS-000123' }), name = el('input', { id: 'ff-n' + n, type: 'text', maxlength: '40' }), more = el('input', { type: 'checkbox' }), out = el('p', { class: 'ff-line-out', role: 'status' });
      const nameField = el('div', { class: 'field', hidden: '' }, el('label', { for: 'ff-n' + n }, 'Name of the carrier'), name);
      carrier.addEventListener('change', () => { nameField.hidden = carrier.value !== 'other'; num.placeholder = carrier.value === 'other' ? 'Optional' : 'SIM-' + carrier.value.toUpperCase() + '-000123'; });
      return { el: el('li', { class: 'ff-line' }, el('div', {}, el('strong', {}, 'Order ' + g[0].orderId.slice(-6)), meta('To ' + (g[0].city || '—')), ...boxes), el('div', { class: 'ff-line-f' }, el('div', { class: 'field' }, el('label', { for: 'ff-c' + n }, 'Carrier'), carrier), nameField, el('div', { class: 'field' }, el('label', { for: 'ff-t' + n }, 'Tracking number'), num), el('label', { class: 'ff-check' }, more, ' More parcels will follow')), out), out,
        value: () => ({ jobs: boxes.map((b) => b.querySelector('input')).filter((c) => c.checked).map((c) => c.value), carrier: carrier.value, tracking: num.value.trim() || null, carrier_name: name.value.trim() || null, last: !more.checked }), filled: () => (num.value.trim() || carrier.value === 'other') && boxes.some((b) => b.querySelector('input').checked) };
    });
    const go = async () => {
      const use = lines.filter((l) => l.filled()); lines.forEach((l) => { l.out.textContent = ''; }); if (!use.length) { say('Enter a tracking number for at least one parcel.'); return; }
      const r = await commerce.post('/studio/shipments', { parcels: use.map((l) => l.value()) }); if (r.status !== 'OK') { say(words(r)); return; }
      const bad = r.data.results.filter((x) => !x.ok).length, good = r.data.results.length - bad; use.forEach((l, i) => { const x = r.data.results[i]; l.out.textContent = x.ok ? 'Entered.' : words({ code: String(x.error).toUpperCase() }); l.out.className = 'ff-line-out ' + (x.ok ? 'ff-okt' : 'ff-badt'); });
      say(good + (good === 1 ? ' parcel' : ' parcels') + ' entered' + (bad ? ', ' + bad + ' not' : '') + '.'); if (!bad) { const n = await commerce.get('/studio'); if (n.status === 'OK') again(n.data); }
    };
    return panel('Labels bought elsewhere', [el('ul', { class: 'ff-lines' }, ...lines.map((l) => l.el)), el('p', { class: 'acct-actions' }, button('Enter these parcels', go, true))], { wide: true, hint: 'You have your own label already? Enter its number here. One line is one parcel. “Shipped” is shown to buyers only when the carrier has scanned it.' });
  }
  function schedule(d) {
    const jobs = d.jobs.filter((j) => j.workFrom).sort((a, b) => (a.workFrom < b.workFrom ? -1 : 1)), first = +new Date(d.schedule[0].day), span = d.schedule.length * DAY, most = Math.max(d.capacity.jobsAtOnce, ...d.schedule.map((x) => x.jobs)), cols = el('div', { class: 'ff-cols', role: 'img', 'aria-label': 'Pieces in work per day for 4 weeks. Limit ' + d.capacity.jobsAtOnce + '. Highest ' + Math.max(...d.schedule.map((x) => x.jobs)) + '.' });
    for (const x of d.schedule) { const i = el('i', { class: x.over ? 'ff-over' : '' }); i.style.height = (100 * x.jobs) / most + '%'; cols.append(el('span', { title: date(x.day) + ': ' + x.jobs + ' in work' }, i)); }
    const limit = el('b', { class: 'ff-limit' }); limit.style.bottom = (100 * d.capacity.jobsAtOnce) / most + '%'; cols.append(limit);
    const pos = (v) => Math.max(0, Math.min(100, (100 * (+new Date(v) - first)) / span));
    return [panel('Next 4 weeks', [cols, el('p', { class: 'ff-legend' }, el('span', {}, date(d.schedule[0].day)), el('span', { class: 'ff-key-limit' }, 'Your limit: ' + d.capacity.jobsAtOnce + ' at once'), el('span', {}, date(d.schedule[27].day))), d.capacity.overload ? el('p', { class: 'ff-why ff-nowhy' }, 'On ' + days(d.capacity.overload.days) + ' from ' + date(d.capacity.overload.first) + ' you have up to ' + d.capacity.overload.most + ' pieces in work.') : el('p', { class: 'hint' }, 'Everything fits.')], { wide: true, hint: 'Pieces in work per day, from materials to packing.' }),
      panel('Plan', [jobs.length ? el('ul', { class: 'ff-gantt' }, ...jobs.map((j) => { const i = el('i', { class: j.daysLate ? 'ff-over' : '' }); i.style.left = pos(j.workFrom) + '%'; i.style.width = Math.max(2, pos(j.workTo) - pos(j.workFrom)) + '%'; return el('li', {}, el('div', {}, link('seller', j.title, {}, j.id), meta((j.activeStage || '') + ' · ready ' + date(j.workTo))), el('div', { class: 'ff-lane', 'aria-hidden': 'true' }, i)); })) : el('p', { class: 'empty' }, 'Nothing in work.')], { wide: true })];
  }
  function capacity(d, again) {
    const c = d.capacity, save = async (b, text) => { const r = await commerce.post('/studio/profile', b); if (r.status !== 'OK') { say(words(r)); return; } say(text + (r.data.risk ? ' Note: you already have more work than this limit.' : '')); const n = await commerce.get('/studio'); if (n.status === 'OK') again(n.data); };
    const f = { shop: ['Shop name', 'text', d.shop || ''], kind: ['You work as', 'select', d.kind, opts(choices.kinds)], ordersPerDay: ['Orders you take per day', 'number', c.ordersPerDay], jobsAtOnce: ['Pieces you can work on at the same time', 'number', c.jobsAtOnce], whenFull: ['When you are full', 'select', c.whenFull, [['extend', 'Take orders with a later date'], ['stop', 'Take no more orders']]] }, ctl = {};
    const body = el('form', { class: 'ms-form', novalidate: '' }, ...Object.entries(f).map(([k, [l, type, value, options]]) => { ctl[k] = input({ id: 'ff-' + k, type, value: String(value), options, min: '1', max: type === 'number' ? '1000' : '60' }); return el('div', { class: 'field' }, el('label', { for: 'ff-' + k }, l), ctl[k]); }), el('p', { class: 'acct-actions' }, el('button', { type: 'submit', class: 'btn btn-primary' }, 'Save')));
    body.addEventListener('submit', (e) => { e.preventDefault(); save({ shop: ctl.shop.value.trim(), kind: ctl.kind.value, ordersPerDay: Number(ctl.ordersPerDay.value), jobsAtOnce: Number(ctl.jobsAtOnce.value), whenFull: ctl.whenFull.value }, 'Saved.'); });
    const p = d.performance;
    return [panel('New orders', [el('p', {}, chip(c.pausedBySercle ? 'Paused by Sercle' : c.paused ? 'Paused' : 'Open', c.paused || c.pausedBySercle ? 'bad' : 'ok'), ' ' + c.ordersToday + ' of ' + c.ordersPerDay + ' orders today · ' + c.workingOn + ' of ' + c.jobsAtOnce + ' pieces in work'), c.pausedBySercle ? el('p', { class: 'ff-why ff-nowhy' }, 'Reason: ' + c.pausedBySercle.reason) : '', el('p', { class: 'acct-actions' }, button(c.paused ? 'Take orders again' : 'Pause new orders', () => save({ paused: !c.paused }, c.paused ? 'You take orders again.' : 'New orders are paused. Running orders go on.'), c.paused))], { hint: 'A pause stops new orders only.' }),
      panel('Capacity', [body], { hint: 'Buyers get a date that fits this. An order above it needs your explicit yes.' }),
      panel('How it goes', [facts([['Delivered', String(p.delivered)], ['Within the promise', p.on_time_percent === null ? 'No deliveries yet' : p.on_time_percent + '%'], ['Late now', String(p.late_now)], ['Own delays', p.delays + (p.delays_without_reason ? ' (' + p.delays_without_reason + ' without a reason)' : '')], ['Requests for help', String(p.issues)]])], { hint: 'Time a buyer needs for a decision, and delays of a carrier, are not counted against you.' })];
  }
  // A workshop can take custom work on a platform without any product on sale there.
  function customWork(d, again) {
    if (!d.custom) return '';
    const c = d.custom.find((x) => x.platform === 'loop'), on = c && c.open, host = el('div', {});
    const save = async (custom, text) => { const r = await commerce.post('/studio/profile', { custom: { platform: 'loop', ...custom } }); if (r.status !== 'OK') return { ABOUT_REQUIRED: 'Please write a few words about your workshop.', INVALID_CRAFTS: 'Choose at least one craft, and no more than 8.' }[r.code] || words(r); const n = await commerce.get('/studio'); if (n.status === 'OK') again(n.data); say(text); return null; };
    const edit = () => {
      const about = input({ id: 'ff-about', type: 'textarea', value: (c && c.about) || '', max: '1000' }), err = el('p', { class: 'error-box', role: 'alert', hidden: '' }), boxes = Object.entries(CRAFTS).map(([k, t]) => { const i = el('input', { type: 'checkbox', value: k }); i.checked = !!c && c.crafts.includes(k); return el('label', { class: 'ff-check' }, i, ' ' + t); });
      const f = el('form', { novalidate: '' }, el('div', { class: 'field' }, el('label', { for: 'ff-about' }, 'About your workshop'), about), el('fieldset', { class: 'ff-crafts' }, el('legend', {}, 'Your crafts (1 to 8)'), ...boxes), el('p', { class: 'hint' }, 'These are your own words. They are not a certificate from Sercle.'), err,
        el('p', { class: 'acct-actions' }, el('button', { type: 'submit', class: 'btn btn-primary' }, on ? 'Save' : 'Take custom work on Loop'), button('Close', show)));
      f.addEventListener('submit', async (e) => { e.preventDefault(); err.hidden = true; const p = await save({ about: about.value.trim(), crafts: boxes.map((b) => b.querySelector('input')).filter((i) => i.checked).map((i) => i.value) }, on ? 'Saved.' : 'Buyers on Loop can now ask you for a quote.'); if (p) { err.textContent = p; err.hidden = false; } });
      host.replaceChildren(f); about.focus();
    };
    const show = () => host.replaceChildren(...(on ? [facts([['On Loop', 'Open for requests'], ['About', c.about], ['Crafts, in your own words', c.crafts.map((k) => CRAFTS[k] || k).join(', ')]]), el('p', { class: 'acct-actions' }, button('Change', edit), button('Stop taking requests', async () => { const p = await save({ open: false }, 'No new requests from Loop. Running ones go on.'); if (p) say(p); }))] : [el('p', {}, 'Buyers on Loop can ask you for a quote, also when you have nothing on sale.'), el('p', { class: 'acct-actions' }, button('Take custom work', edit, true))]));
    show(); return panel('Custom work', [host], { wide: true, hint: 'You make only what you have quoted, and only after it is paid.' });
  }
  function products(d, again) {
    return [customWork(d, again), ...d.listings.map((l) => {
      const ship = l.choice.ship_days || [2, 5], open = button('Change steps and times', () => edit());
      const host = el('div', {}), show = () => host.replaceChildren(el('ol', { class: 'ff-plan' }, ...l.stages.filter((s) => s.part === 'production' && s.key !== 'confirmed' || s.key === 'confirmed').map((s) => el('li', {}, el('span', {}, s.name, s.own ? ' ' : '', s.own ? chip('Own step') : ''), el('span', { class: 'meta' }, s.part === 'delivery' ? '' : days(s.days) + (s.weight ? ' · ' + s.weight : ''))))), el('p', { class: 'acct-actions' }, open));
      const edit = () => {
        const prod = l.stages.filter((s) => s.part === 'production' && !s.own), optional = (choices.types[l.type] || {}).optional || [], off = l.choice.without || [], all = [...prod.map((s) => ({ ...s, on: true })), ...off.map((k) => ({ key: k, name: choices.stages[k], days: 1, weight: 5, on: false }))], own = (l.choice.extra || []).map((x) => ({ ...x })), ctl = new Map(), num = (v, label) => el('input', { type: 'number', min: '0', max: '365', inputmode: 'numeric', value: String(v), 'aria-label': label });
        const list = el('ul', { class: 'ff-edit' }), extra = el('ul', { class: 'ff-edit' });
        list.append(el('li', { class: 'ff-edit-h', 'aria-hidden': 'true' }, el('span', {}, 'Step'), el('span', {}, 'Days'), el('span', {}, 'Share')), ...all.map((s) => { const dd = num(s.days, s.name + ': days'), ww = num(s.weight, s.name + ': share of the work'), on = el('input', { type: 'checkbox', 'aria-label': 'Use ' + s.name }); on.checked = s.on; on.disabled = !optional.includes(s.key); ctl.set(s.key, { dd, ww, on }); return el('li', {}, el('label', { class: 'ff-check' }, on, ' ' + s.name), dd, ww); }));
        const drawOwn = () => extra.replaceChildren(...own.map((x, i) => { const dd = num(x.days, x.name + ': days'), ww = num(x.weight, x.name + ': share of the work'); dd.addEventListener('input', () => { x.days = Number(dd.value); }); ww.addEventListener('input', () => { x.weight = Number(ww.value); }); return el('li', {}, el('span', {}, x.name, meta('after ' + (all.find((s) => s.key === x.after) || {}).name), button('Remove', () => { own.splice(i, 1); drawOwn(); }, false, 'btn btn-ghost ms-btn-s')), dd, ww); }));
        drawOwn(); const a = num(ship[0], 'Delivery from, days'), b = num(ship[1], 'Delivery to, days');
        const add = button('Add your own step', async () => { const v = await ask({ title: 'Your own step', fields: [{ name: 'name', label: 'Name, for example Kiln firing', required: true, max: '40' }, { name: 'after', label: 'After', type: 'select', options: all.map((s) => [s.key, s.name]), value: 'making' }, { name: 'days', label: 'Days', type: 'number', value: '2', min: '0' }, { name: 'weight', label: 'Share of the work', type: 'number', value: '10', min: '0' }], confirm: 'Add' }); if (v) { own.push(v); drawOwn(); } });
        const save = button('Save', async () => {
          const body = { choice: { ...l.choice, days: Object.fromEntries(all.map((s) => [s.key, Number(ctl.get(s.key).dd.value)])), weights: Object.fromEntries(all.map((s) => [s.key, Number(ctl.get(s.key).ww.value)])), without: all.filter((s) => !ctl.get(s.key).on.checked).map((s) => s.key), extra: own, ...(l.shipDays[1] ? { ship_days: [Number(a.value), Number(b.value)] } : {}) } };
          const p = await send('/studio/listings/' + l.id + '/delivery', body, async () => { const n = await commerce.get('/studio'); if (n.status === 'OK') again(n.data); }, 'Saved for new orders. Sold items keep their steps and dates.'); if (p) say(p);
        }, true);
        host.replaceChildren(list, own.length || (choices.types[l.type] || {}).made ? el('h3', { class: 'ms-h3' }, 'Own steps') : '', extra, (choices.types[l.type] || {}).made ? add : '', l.shipDays[1] ? el('div', { class: 'ff-shipdays' }, el('span', {}, 'On the way, days from'), a, el('span', {}, 'to'), b) : '', el('p', { class: 'hint' }, 'Materials are always a step of their own. A change applies to new orders only.'), el('p', { class: 'acct-actions' }, save, button('Cancel', show)));
      };
      // what a buyer pays for the delivery, and how many pieces there are; both count for new orders only
      const terms = l.shipDays[1] && l.deliveryFee !== undefined ? [facts([['Delivery price', l.deliveryFee && l.deliveryFee.amountMinor ? formatMoney(l.deliveryFee) + ', once for any number of pieces' : 'Included in the price'], l.type === 'stock' ? ['Pieces in stock', l.stock ? l.stock.onHand + (l.stock.held ? ' (' + l.stock.held + ' held for open payments)' : '') : 'Not counted'] : null]), el('p', { class: 'acct-actions' }, button(l.type === 'stock' ? 'Change stock and delivery price' : 'Change delivery price', () => ask({
        title: l.title, body: 'For new orders. Items that are already sold keep their terms.', confirm: 'Save',
        fields: [l.type === 'stock' ? { name: 'onHand', label: 'Pieces in stock (leave empty if you do not count them)', value: l.stock ? String(l.stock.onHand) : '', max: '6' } : null, { name: 'fee', label: 'Delivery price in ' + l.price.currency + ' (0 = included in the price)', value: ((l.deliveryFee ? l.deliveryFee.amountMinor : 0) / 100).toFixed(2), max: '9' }].filter(Boolean),
        send: async (v) => {
          if (v.onHand !== undefined && !/^\d*$/.test(v.onHand)) return 'Use a whole number of pieces, or leave it empty.'; const m = /^(\d{1,5})(?:[.,](\d{1,2}))?$/.exec(v.fee || '0'); if (!m) return 'Enter the delivery price like 6.90.';
          const fee = Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0')), onHand = v.onHand === '' ? null : Number(v.onHand), asks = [];
          if (fee !== (l.deliveryFee ? l.deliveryFee.amountMinor : 0)) asks.push(['/delivery', { choice: l.choice, deliveryFeeMinor: fee }]); if (v.onHand !== undefined && onHand !== (l.stock ? l.stock.onHand : null)) asks.push(['/stock', { onHand }]);
          for (const [p, b] of asks) { const r = await commerce.post('/studio/listings/' + l.id + p, b); if (r.status !== 'OK') return words(r); }
          const n = await commerce.get('/studio'); if (n.status === 'OK') again(n.data); say('Saved.'); return null;
        } })))] : [];
      show();
      return panel(l.title, [el('p', {}, chip(l.typeName), ' ' + formatMoney(l.price), el('br'), l.taking ? 'A new order is promised by day ' + l.deliverDays[1] + (l.queueDays ? ', with ' + days(l.queueDays) + ' of waiting for a free place' : '') : el('span', { class: 'ff-badt' }, { seller_paused: 'New orders are paused', seller_full: 'Full: no new orders' }[l.reason] || 'Not on sale')), ...terms, host]);
    })];
  }
  // the Shipping Center is a part of the studio with data of its own; it is read when it is opened
  function shippingTab(d, again) {
    const reload = async () => { const [a, b] = await Promise.all([commerce.get('/studio/shipping'), commerce.get('/studio')]); if (a.status !== 'OK' || b.status !== 'OK') { say(words(a.status === 'OK' ? b : a)); return false; } hosts.center = a.data; again(b.data); return true; };
    if (!hosts.center) { reload(); return [panel('Shipping Center', [el('p', { class: 'hint' }, 'Loading…')], { wide: true })]; }
    return shipping.center(hosts.center, () => again(d), reload);
  }
  async function studio() {
    await load(); const r = await commerce.get('/studio'); if (r.status !== 'OK') return failed('seller', r);
    if (r.data.noSeller) return [panel('Fulfillment Studio', [el('p', {}, 'The studio is for sellers. You are not a seller yet.')], { wide: true })];
    const TABS = [['orders', 'Orders', orders], ['shipping', 'Shipping', shippingTab], ['schedule', 'Schedule', schedule], ['products', 'Products', products], ['capacity', 'Capacity', capacity]];
    const { host, fill } = page((d, again) => {
      const n = (f) => d.jobs.filter(FILTERS.find((x) => x[0] === f)[2]).length, tabs = el('div', { class: 'ff-tabs', role: 'tablist', 'aria-label': 'Fulfillment Studio' }, ...TABS.map(([k, t]) => { const b = el('button', { type: 'button', role: 'tab', 'aria-selected': String(hosts.tab === k) }, t); b.addEventListener('click', () => { hosts.tab = k; again(d); host.querySelector('[aria-selected=true]').focus(); }); return b; }));
      const tile = (label, count, f, tone) => { const b = el('button', { type: 'button', class: 'ff-tile' + (count && tone ? ' ff-' + tone : '') }, el('strong', {}, String(count)), el('span', {}, label)); b.addEventListener('click', () => { hosts.tab = 'orders'; hosts.filter = f; again(d); }); return b; };
      return [el('section', { class: 'panel wide' }, el('div', { class: 'panel-head' }, el('div', {}, el('h2', {}, d.shop || 'Your studio'), el('p', { class: 'hint' }, (choices.kinds[d.kind] || '') + ' · ' + d.capacity.workingOn + ' of ' + d.capacity.jobsAtOnce + ' pieces in work')), d.capacity.paused || d.capacity.pausedBySercle ? chip('New orders paused', 'bad') : d.capacity.overload ? chip('Above your capacity', 'bad') : chip('Open for orders', 'ok')),
        el('div', { class: 'ff-tiles' }, tile('to confirm', n('new'), 'new', 'ask'), tile('waiting for materials', n('materials'), 'materials'), tile('in work', n('making'), 'making'), tile('to pack and ship', n('ship'), 'ship', 'ask'), tile('need care', n('care'), 'care', 'bad'))), tabs, ...[].concat(TABS.find((t) => t[0] === hosts.tab)[2](d, again))];
    });
    hosts.center = null; fill(r.data);
    return [shipping.live(host, async () => { const [a, b] = await Promise.all([commerce.get('/studio'), hosts.tab === 'shipping' ? commerce.get('/studio/shipping') : null]); if (a.status !== 'OK' || (b && b.status !== 'OK')) return false; hosts.center = b ? b.data : null; fill(a.data); return true; }), host];
  }
  // Whose sound is it? The seller's own works and licences, each with the reason when it cannot be used. Commerce decides, and checks again when it is sent.
  function soundField(r) {
    return { name: 'sounds', label: 'If there is sound in it: whose is it?', make: (id) => {
      const picks = [], check = (text, v, sub) => { const i = el('input', { type: 'checkbox' }); picks.push([i, v]); return el('label', { class: 'ff-check' + (sub ? ' ff-sub' : '') }, i, el('span', {}, ...[].concat(text))); }, ok = r.status === 'OK' ? r.data.sounds.filter((x) => x.usable) : [], no = r.status === 'OK' ? r.data.sounds.filter((x) => !x.usable) : [];
      const about = (x) => (x.voice ? 'Voice' : 'Sound') + (x.from === 'work' ? ' · your own work' : ' · licensed to you' + (x.until ? ' until ' + date(x.until, true) : ''));
      const node = el('div', { class: 'ff-whose', role: 'group', 'aria-labelledby': id + 'l' }, check('My own: I made or recorded everything that can be heard', { own: true }),
        ...ok.flatMap((x) => [check(['Made with “' + x.title + '”', meta(about(x))], { from: { from: x.from, id: x.id } }), ...x.files.filter((f) => f.canSend).map((f) => check('Send this file of it: ' + f.name + ' (' + size(f.size) + ')', { take: { from: x.from, id: x.id, file: f.id } }, true))]),
        no.length ? el('details', {}, el('summary', {}, 'Cannot be used (' + no.length + ')'), el('ul', { class: 'list' }, ...no.map((x) => el('li', {}, el('span', {}, x.title), meta(x.why))))) : '',
        r.status !== 'OK' ? el('p', { class: 'hint' }, r.code === 'NOT_FOUND' ? 'Choosing one of your works is not available with this version of Sercle Commerce. It does not mean that you have none.' : 'Your works cannot be read right now. It does not mean that you have none.') : !r.data.sounds.length ? el('p', { class: 'hint' }, 'You have no works or licences with sound on Sercle yet.') : '');
      node.read = () => { const on = picks.filter(([i]) => i.checked).map(([, v]) => v); return { own: on.some((v) => v.own), from: on.flatMap((v) => (v.from ? [v.from] : [])), take: on.flatMap((v) => (v.take ? [v.take] : [])) }; }; return node;
    } };
  }
  async function showPiece(j, go, action, message, spec) { const base = '/studio/jobs/' + j.id, r = await commerce.get(base + '/sounds'); return form(go, action, message, { ...spec, base, fields: [spec.fields[0], soundField(r), ...spec.fields.slice(1)] }); }
  // what the seller can do now, for exactly this step
  function work(j, go) {
    if (j.deliveredAt || j.status === 'stopped') return '';
    const box = (title, text, ...b) => el('section', { class: 'panel wide ff-ask' }, el('h2', {}, title), text ? el('p', {}, text) : '', el('p', { class: 'acct-actions' }, ...b)), s = j.stages.find((x) => x.state === 'active'), FILES = { name: 'files', label: 'Photos or a short video', type: 'files' }, LISTEN = { label: 'Files: sound (WAV, FLAC, MP3), photos or a short video', help: 'At most 8 MB each, photos 3 MB.', accept: PICS + ',' + SOUNDS }, NOTE = { name: 'text', label: 'A few words for the buyer (optional)', type: 'textarea' };
    if (j.status === 'on_hold') return box('On hold', 'Do not go on and do not ship: the payment is disputed, or the account was closed.');
    const update = button('Send photos or news', () => form(go, 'update', 'Sent to the buyer.', { title: 'News for the buyer', fields: [{ ...FILES, help: 'Real photos of this piece. The place where a photo was taken is removed.' }, { name: 'text', label: 'Text', type: 'textarea' }], confirm: 'Send' }));
    const later = button('Change the expected end', () => form(go, 'estimate', 'The new date is shown to the buyer.', { title: 'When will “' + s.name + '” be done?', body: 'A later date needs a reason. The original promise stays on the order.', fields: [{ name: 'expected', label: 'Expected end', type: 'date', value: (s.expectedEnd || '').slice(0, 10), required: true }], confirm: 'Save' }));
    const explain = j.changes.some((r) => !r.given) ? button('Say why the date moved', () => form(go, 'explain', 'Thank you. The buyer sees the reason.', { title: 'Why did the date move?', body: 'The date moved by itself because a step took longer. The buyer sees this without a reason so far.', fields: REASON(), confirm: 'Save' })) : '';
    const doneSteps = j.stages.filter((x) => x.state === 'done' && x.by === 'seller' && !['confirmed', 'scheduled'].includes(x.key)), again = doneSteps.length && (s.part === 'production' || (s.key === 'delivered' && !j.physical && j.acceptedVersion !== undefined)) ? button('A step must be done again', () => form(go, 'back', 'Saved. The buyer sees it.', { title: 'Which step again?', fields: [{ name: 'to', label: 'Back to', type: 'select', options: doneSteps.map((x) => [x.key, x.name]), value: doneSteps[doneSteps.length - 1].key }, ...REASON()], confirm: 'Go back' })) : '';
    if (s.key === 'confirmed') return box('New order: can you make it?', 'You promise delivery by ' + date(j.promise.deliverBy, true) + (j.promise.queueDays ? ', with ' + days(j.promise.queueDays) + ' of waiting for a free place' : '') + '.', button('Confirm the order', () => go('confirm', {}, 'Confirmed. The buyer was told.'), true));
    if (s.key === 'materials') return box('Preparing materials: ' + j.materials.stateName.toLowerCase(), 'Tell the buyer where the materials are. This time counts in the delivery date.', button('Update materials', () => form(go, 'materials', 'Saved. The buyer sees it now.', { title: 'Materials', fields: [{ name: 'state', label: 'Where are the materials?', type: 'select', options: opts(choices.materials), value: j.materials.state }, { name: 'expected', label: 'Expected ready', type: 'date', value: (s.expectedEnd || '').slice(0, 10) }, FILES, NOTE, { name: 'reason', label: 'Reason, if it is late', type: 'select', options: [['', 'Not late'], ...opts(choices.reasons)] }, { name: 'reason_note', label: 'More about the reason (optional)', max: '300' }], confirm: 'Save' }), true), update, explain);
    if (s.key === 'design') { const w = j.designs[j.designs.length - 1], send = (v) => { const fields = [{ ...FILES, ...(j.physical ? {} : LISTEN) }, { name: 'text', label: 'What the buyer should know', type: 'textarea' }], spec = { title: 'Design version ' + (j.designs.length + 1), fields, confirm: 'Send to the buyer' }; return j.physical ? form(go, 'design', 'Sent. The buyer decides.', spec) : showPiece(j, go, 'design', 'Sent. The buyer decides.', spec); }; if (w && w.state === 'waiting' && w.stopped) return box('Send another version', 'Version ' + w.version + ' cannot be used now: ' + w.stopped.text + '.', button('Send version ' + (j.designs.length + 1), send, true), explain); return w && w.state === 'waiting' ? box('Waiting for the buyer', 'Version ' + w.version + ' was sent on ' + date(w.sentAt) + '. Their time does not count against you.', explain) : box(w ? 'The buyer asks for changes' : 'Send the design', w ? '“' + w.answer + '”' : 'Work starts after the buyer has confirmed it.', button('Send version ' + (j.designs.length + 1), send, true), explain); }
    if (s.key === 'acceptance') { const w = j.previews[j.previews.length - 1], n = j.previews.length + 1, show = button('Show version ' + n, () => (j.physical ? form(go, 'preview', 'Sent. The buyer decides.', { title: 'The finished piece', fields: [{ ...FILES, required: true }, NOTE], confirm: 'Send to the buyer' }) : showPiece(j, go, 'preview', 'Sent. The buyer decides.', { title: 'The finished piece, version ' + n, body: 'The buyer can listen to it or look at it and say which version it is. This is not the delivery yet.', fields: [{ ...FILES, ...LISTEN }, NOTE], confirm: 'Send to the buyer' })), true);
      if (w && w.state === 'waiting' && w.stopped) return box('Show another version', 'Version ' + w.version + ' cannot be used now: ' + w.stopped.text + '. The buyer cannot hear or accept it.', show, again, explain); if (w && w.state === 'waiting') return box('Waiting for the buyer', 'Version ' + w.version + ' was shown on ' + date(w.sentAt) + '.', explain);
      return w && w.answer ? box('The buyer asks for changes', '“' + w.answer + '”', show, again, explain) : box('Show the finished piece', j.physical ? 'At least one photo. It is packed after the buyer accepts it.' : 'A sound, a photo or a video. The files are delivered after the buyer accepts a version.', show, again, explain); }
    if (s.key === 'delivered' && !j.physical) { const v = j.previews.find((x) => x.version === j.acceptedVersion); if (v && v.stopped) return box('Version ' + v.version + ' cannot be delivered', v.stopped.text + '. Go back a step and show the buyer another version.', again);
      const other = button(v ? 'Deliver other files' : 'Deliver', () => showPiece(j, go, 'deliver-files', 'Delivered.', { title: v ? 'Deliver other files' : 'Deliver the files', body: v ? 'For example the full length or better quality of version ' + v.version + '. The buyer sees that these are not the same files.' : null, fields: [{ name: 'files', label: 'Files: sound, photos, video, PDF or ZIP', help: 'At most 8 MB each, photos 3 MB.', type: 'files', accept: PICS + ',' + SOUNDS + ',application/pdf,.pdf,.zip' }, NOTE], confirm: 'Deliver' }), !v);
      return box('Deliver the files', (v ? 'The buyer has accepted version ' + v.version + '. ' : '') + 'They stay with the order. Sercle records the delivery.', v ? button('Deliver version ' + v.version, async () => { if (await confirmDialog({ title: 'Deliver version ' + v.version + '?', body: v.media.map((m) => m.name).join(', ') + '. This is the delivery; it cannot be taken back.', confirm: 'Deliver' })) await go('deliver-files', { accepted: true }, 'Delivered.'); }, true) : '', other, again); }
    const toCenter = (view, label) => { const l = link('seller', label, { class: 'btn btn-primary' }, 'fulfillment'); l.addEventListener('click', () => { hosts.tab = 'shipping'; hosts.center = null; shipping.show(view); }, true); return l; };
    if (j.status === 'ready_to_ship') return box('Ready to ship', 'Compare carriers and make the label in the Shipping Center.', toCenter('ship', 'Go to the Shipping Center'), explain);
    if (j.status === 'label_created' && j.waitingFor === 'seller') return box('Print the label and hand it over', 'The buyer sees that the carrier does not have the parcel yet.', toCenter('labels', 'Labels and hand-over'), explain);
    if (s.part === 'delivery') return explain ? box('The date moved', '', explain) : '';
    return box('Now: ' + s.name, 'Expected end ' + date(s.expectedEnd) + '.', button('This step is done', () => form(go, 'finish', 'Saved. The buyer was told.', { title: s.name + ' is done', body: 'Only when it is really done: the time is recorded and cannot be changed.', fields: [FILES, NOTE], confirm: 'It is done' }), true), update, later, again, explain);
  }
  const returnPanel = (j, refresh) => (j.physical && j.shipments.some((s) => s.handedOverAt || s.sellerSaysDeliveredAt) && !(j.returns || []).some((s) => !s.deliveredAt && !s.replaced) ? panel('Return', [el('p', {}, 'If this item has to come back, make a label for the buyer. A refund stays a separate decision.'), el('p', { class: 'acct-actions' }, button('Make a return label', () => shipping.makeReturn(j, refresh)))]) : '');
  async function studioJob(id) {
    await load(); const r = await commerce.get('/studio/jobs/' + id); if (r.status !== 'OK') return failed('seller', r);
    const { host, fill } = page((j, again) => {
      const refresh = async () => { const n = await commerce.get('/studio/jobs/' + id); if (n.status === 'OK') again(n.data); };
      const go = act('/studio/jobs/' + id, again), a = j.shipTo, note = (s) => ask({ title: 'What do you know about this parcel?', body: 'It is shown as “Seller says”. Only the buyer or a carrier can confirm a delivery.', fields: [{ name: 'code', label: 'State', type: 'select', options: [['in_transit', 'In transit'], ['out_for_delivery', 'Out for delivery'], ['delivered', 'Delivered, as far as I know'], ['attempted', 'Delivery was tried'], ['delayed', 'Delayed'], ['address_problem', 'Address problem'], ['damaged', 'Damaged'], ['lost', 'Lost'], ['returned', 'Coming back']] }, { name: 'note', label: 'Note (optional)', max: '160' }], confirm: 'Save', send: async (v) => { const x = await commerce.post('/studio/shipments/' + s.id + '/note', v); if (x.status !== 'OK') return words(x); const n = await commerce.get('/studio/jobs/' + id); if (n.status === 'OK') again(n.data); say('Saved.'); return null; } });
      return [head(j, true), work(j, go), ...issues(j, go, true), j.madeToOrder ? makingPanel(j, true) : '', timeline(j, true),
        ...(j.shipments.length ? parcels(j, true, note, refresh) : []), panel('What was ordered', [facts([['Item', j.title], ['Price', formatMoney(j.amount)], j.note && ['Buyer’s note', '“' + j.note + '”'], a && ['Send to', [a.name, a.line1, a.line2, [a.postal, a.city].filter(Boolean).join(' '), a.region, a.country].filter(Boolean).join(', ')], j.risk && ['Accepted above capacity', 'on ' + date(j.risk.at) + ', limit ' + j.risk.limit]])], { hint: a ? 'Use the address for this parcel only. It is hidden after delivery.' : null }), agreed(j.agreed), ...versions(j, true), news(j, true), returnPanel(j, refresh), changesPanel(j, true), messages(j, go, true)];
    });
    fill(r.data); return [follow(host, '/studio/jobs/' + id, fill), host];
  }

  // ---------- notifications ----------
  async function notifications() {
    const r = await commerce.get('/notifications'); if (r.status !== 'OK') return failed('notifications', r);
    const { host, fill } = page((d) => [panel('Notifications', [d.notifications.length ? el('ul', { class: 'ff-rows' }, ...d.notifications.map((n) => el('li', { class: 'ff-row' + (n.read ? '' : ' ff-unread') }, el('div', { class: 'ff-row-t' }, n.link ? link({ purchases: 'purchases', quotes: 'quotes', 'studio-quotes': 'quotes', income: 'creator', works: 'creator', consents: 'creator', library: 'library' }[n.link.area] || 'seller', n.title, { class: 'ff-link' }, { earnings: 'earnings', income: 'royalties', works: 'licences', consents: 'consents' }[n.link.area] || n.link.id) : el('strong', {}, n.title), meta(n.text)), el('div', { class: 'ff-row-s' }, n.needsAction && !n.read ? chip('Needs you', 'ask') : '', meta(when(n.at)))))) : el('p', { class: 'empty' }, 'No notifications yet.'),
      d.unread ? el('p', { class: 'acct-actions' }, button('Mark all as read', async () => { const x = await commerce.post('/notifications/read', {}); if (x.status !== 'OK') { say(words(x)); return; } say('All read.'); fill({ unread: 0, notifications: d.notifications.map((n) => ({ ...n, read: true })) }); })) : ''], { wide: true, hint: d.unread ? d.unread + ' new' : 'Nothing new. Shown here only; Sercle does not send e-mail or push messages for this yet.' })]);
    fill(r.data); return [host];
  }
  return { purchases, purchase, studio, studioJob, notifications, tools: { send, form, upload, gallery, live: shipping.live } };
}
