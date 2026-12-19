// MASTER-031: buying a first Sercle membership. Commerce lists what may be bought (GET /v1/me/plans -> firstPurchase) only to whom it may sell it,
// and only while checkout is open; otherwise nothing is shown. The purchase is the one Commerce checkout (POST /v1/me/checkout { planId }) and its
// payment page, where the person reads and accepts the renewal terms. Every figure comes from Commerce; the page sends only the plan's id.
import { el, button, panel, facts, confirmDialog } from './ui.mjs';
import { formatMoney } from './commerce.mjs';

const num = (n) => (Number.isFinite(n) ? n.toLocaleString('en-US') : '—');
const EVERY = { month: 'month', year: 'year' };
const usable = (p) => !!(p && typeof p.planId === 'string' && p.name && p.price && Number.isFinite(p.price.amountMinor) && Object.hasOwn(EVERY, p.interval) && Number.isFinite(p.monthlyCredits) && p.autoRenew === true);
const term = (p) => p.name + (p.interval === 'year' ? ', yearly' : ', monthly');
const per = (p) => formatMoney(p.price) + ' per ' + EVERY[p.interval];
const renews = (p) => 'Renews automatically each ' + EVERY[p.interval] + ' until you cancel';
const WORDS = {
  ALREADY_SUBSCRIBED: 'You already have a membership. Nothing more was charged.', UNKNOWN_PLAN: 'This plan is no longer on sale. Nothing was charged.',
  PAYMENT_IN_PROGRESS: 'A payment is already in progress. Finish or cancel it first. Nothing more was charged.',
  SESSION_INVALID: 'Your session has ended. Please reload the page and sign in again.',
  COMMERCE_UNAVAILABLE: 'We could not hear back. Nothing is charged until you pay on the next page. Please try again.'
};

/** The panels for a person without a membership, or none. `first` is firstPurchase of /v1/me/plans; a Commerce without it shows nothing. */
export function createMembershipBuy({ commerce, say, payPage, openPay, reload }) {
  let busy = false;
  async function buy(p) {
    if (busy) return;
    busy = true;
    try {
      if (!(await confirmDialog({ title: 'Buy ' + term(p) + '?', confirm: 'Continue to payment',
        body: p.name + ' costs ' + per(p) + ', before tax, with ' + num(p.monthlyCredits) + ' credits each month. It ' + renews(p).toLowerCase() + '. You can cancel in Billing & Payments. The next page shows the total and the renewal terms. Nothing is charged until you pay there.' }))) return;
      // no key is needed: while the first bill waits, Commerce answers with that same bill, also after a lost answer
      const r = await commerce.post('/checkout', { planId: p.planId });
      const url = r.status === 'OK' && r.data ? payPage(r.data.payUrl) : null;
      if (url) { await openPay(url); return; }
      if (r.code !== 'COMMERCE_UNAVAILABLE') await reload();
      say(r.status === 'NOT_AVAILABLE' ? 'Buying a membership is not available right now. Nothing was charged.' : WORDS[r.code] || 'This did not work. Nothing was charged. Please try again later.');
    } finally { busy = false; }
  }
  return function panels(first) {
    if (!first) return [];
    const out = [], open = usable(first.open) ? first.open : null, url = open && payPage(open.payUrl);
    if (open && url) out.push(panel('Finish your purchase', [facts([['Plan', term(open)], ['Price', per(open) + ', before tax'], ['Credits', num(open.monthlyCredits) + ' each month'], ['Renewal', renews(open)], ['Status', 'Waiting for payment']]),
      el('p', { class: 'hint' }, 'Your membership starts when the payment is confirmed. If you have just paid, this can take a few minutes. If you do not pay, nothing is charged.'),
      el('p', { class: 'acct-actions ms-plan-actions' }, el('a', { href: url, class: 'btn btn-primary' }, 'Continue to payment'))], { wide: true }));
    const plans = (Array.isArray(first.plans) ? first.plans : []).filter(usable);
    if (plans.length) out.push(panel(open ? 'Choose another plan' : 'Choose a membership', [el('ul', { class: 'list' }, ...plans.map((p) => {
      const b = button('Choose', () => buy(p)); b.setAttribute('aria-label', 'Choose ' + term(p) + ' for ' + per(p));
      return el('li', {}, el('span', { class: 'ms-plan' }, el('strong', {}, term(p)), el('small', { class: 'meta ms-block' }, per(p) + ', before tax · ' + num(p.monthlyCredits) + ' credits each month'), el('small', { class: 'meta ms-block' }, renews(p))), b);
    }))], { wide: true, hint: open ? 'Choosing another plan replaces the one that is waiting for payment.' : 'You confirm the total and the renewal terms on the next page.' }));
    return out;
  };
}
