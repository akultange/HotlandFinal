// The forms' server part (public/api/index.php): what it takes, what it refuses, and the way of a request to the managers.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { SECRET, missing, serve } from './server.mjs';

const skip = missing;
let site;
before(async () => {
  if (!skip) site = await serve({ RELAY_SECRET: SECRET });
});
after(() => site?.stop());

const wait = (seconds) => new Promise((r) => setTimeout(r, seconds * 1000));
/** A call as the site's own page makes it, from a visitor's address of its own. */
async function call(route, body = {}, { from = '203.0.113.1', headers = {} } = {}) {
  const response = await fetch(`${site.address}/api/${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: site.address, 'x-forwarded-for': from, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: response.status, ...(await response.json()) };
}
const pass = async (from) => (await call('start', {}, { from })).pass;
const booking = (more) => ({
  name: 'Иван',
  phone: '+7 999 111-22-33',
  consent: true,
  type: 'table',
  typeLabel: 'Стол',
  lang: 'ru',
  page: '/ru/',
  ...more,
});

test('a request needs a pass, three seconds old, and a pass is good once', { skip }, async () => {
  const from = '203.0.113.10';
  assert.equal((await call('booking', booking(), { from })).error, 'pass');
  assert.equal(
    (await call('booking', booking({ pass: '1797926000.0123456789abcdef.0123456789abcdef0123456789abcdef' }), { from }))
      .error,
    'pass',
  );
  const own = await pass(from);
  assert.equal((await call('booking', booking({ pass: own }), { from })).error, 'early');
  await wait(3.2);
  await call('booking', booking({ pass: own }), { from });
  assert.equal(site.waiting().filter((t) => t.includes('Иван')).length, 1);
  assert.equal((await call('booking', booking({ pass: own }), { from })).error, 'used');
});

test("only the site's own pages may send, with consent, and in reason", { skip }, async () => {
  const from = '203.0.113.20';
  const own = await pass(from);
  await wait(3.2);
  const refused = async (body, options) => (await call('booking', body, { from, ...options })).error;
  assert.equal(await refused(booking({ pass: own }), { headers: { origin: 'https://example.com' } }), 'origin');
  assert.equal(await refused(booking({ pass: own }), { headers: { origin: '' } }), 'origin');
  assert.equal(await refused(booking({ pass: own, consent: false })), 'consent');
  assert.equal(await refused(booking({ pass: own, name: 'win https://example.com' })), 'fields');
  assert.equal(await refused(booking({ pass: own, phone: '12' })), 'fields');
  assert.equal(await refused('x'.repeat(9000)), 'too-large');
});

test('a robot that fills the hidden field is told it went, and nothing is kept', { skip }, async () => {
  const before = site.waiting().length;
  assert.deepEqual(await call('booking', booking({ website: 'https://example.com' }), { from: '203.0.113.30' }), {
    status: 200,
    ok: true,
  });
  assert.equal(site.waiting().length, before);
});

test('one address, however it calls itself, is taken four times', { skip }, async () => {
  // the last address is the one the hosting's front server saw; those before it are only claimed
  const from = (i) => `198.51.100.${i}, 203.0.113.40`;
  const passes = await Promise.all(Array.from({ length: 8 }, (_, i) => pass(from(i))));
  await wait(3.2);
  const answers = await Promise.all(
    passes.map((own, i) =>
      call('booking', booking({ pass: own, name: `Гость ${i}`, phone: `+7 900 000-00-0${i}` }), { from: from(i) }),
    ),
  );
  assert.equal(answers.filter((a) => a.error === 'too-many').length, 4);
});

test('one phone number is taken five times a day, from any address', { skip }, async () => {
  const passes = await Promise.all(Array.from({ length: 7 }, (_, i) => pass(`203.0.113.5${i}`)));
  await wait(3.2);
  const answers = await Promise.all(
    passes.map((own, i) =>
      call('booking', booking({ pass: own, phone: '8 (900) 111-22-33', wishes: String(i) }), {
        from: `203.0.113.5${i}`,
      }),
    ),
  );
  assert.equal(answers.filter((a) => a.error === 'too-many').length, 2);
});

test('a request waits for the relay, and nobody else can collect it', { skip }, async () => {
  const from = '203.0.113.60';
  const [first, second] = [await pass(from), await pass(from)];
  await wait(3.2);
  // nothing has collected yet: the request is kept, and the guest is asked to send it again
  assert.equal((await call('booking', booking({ pass: first, name: 'Пётр' }), { from })).error, 'failed');
  assert.ok(site.waiting().some((t) => t.includes('Пётр')));

  assert.equal((await call('outbox')).status, 403);
  assert.equal((await call('outbox', {}, { headers: { 'x-relay-secret': 'a guess' } })).status, 403);
  const asRelay = { headers: { 'x-relay-secret': SECRET } };
  const { items } = await call('outbox', {}, asRelay);
  assert.ok(items.some((i) => i.text.includes('Пётр')));
  await call('outbox', { ack: items.map((i) => i.id) }, asRelay);
  assert.equal(site.waiting().length, 0);

  // with the relay at work the guest is told the request has gone; a link in it reaches the managers as plain text
  const answer = await call(
    'booking',
    booking({ pass: second, type: 'question', wishes: 'Look: https://example.com <b>' }),
    { from },
  );
  assert.deepEqual(answer, { status: 200, ok: true });
  assert.match(site.waiting()[0], /<code>Look: https:\/\/example\.com &lt;b&gt;<\/code>/);
});

test('whether the forms work is said to anyone, how they are set up only to the relay', { skip }, async () => {
  const health = (headers) => fetch(`${site.address}/api/health`, { headers }).then((r) => r.json());
  assert.deepEqual(await health(), { ok: true });
  assert.equal((await health({ 'x-relay-secret': SECRET })).settings, true);
});

test('the counts take only what the site counts, from its own pages', { skip }, async () => {
  const count = (body, origin = site.address) =>
    fetch(`${site.address}/api/event`, {
      method: 'POST',
      headers: { origin, 'content-type': 'text/plain' },
      body: JSON.stringify(body),
    });
  const before = site.counted().length;
  assert.equal((await count({ e: 'view', p: '/ru/', l: 'ru', m: true })).status, 204);
  await count({ e: 'anything else', p: '/ru/' });
  await count({ e: 'view', p: '/ru/' }, 'https://example.com');
  const kept = site.counted().slice(before);
  assert.equal(kept.length, 1);
  assert.deepEqual(
    { ...kept[0], at: '' },
    { at: '', t: 'event', e: 'view', page: '/ru/', lang: 'ru', from: '', mobile: true },
  );
});
