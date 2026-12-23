// The form's server part (public/api/index.php): what it takes, what it refuses, and the way of an application to the
// managers.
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
/** A call as the page itself makes it, from a visitor's address of its own. */
async function call(route, body = {}, { from = '203.0.113.1', headers = {} } = {}) {
  const response = await fetch(`${site.address}/api/${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: site.address, 'x-forwarded-for': from, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: response.status, ...(await response.json()) };
}
const pass = async (from) => (await call('start', {}, { from })).pass;
const application = (more) => ({
  role: 'Бармен',
  name: 'Иван',
  phone: '+7 999 111-22-33',
  way: 'Telegram',
  about: 'Пять лет за стойкой',
  consent: true,
  ...more,
});

test('an application needs a pass, three seconds old, and a pass is good once', { skip }, async () => {
  const from = '203.0.113.10';
  assert.equal((await call('apply', application(), { from })).error, 'pass');
  const made = '1797926000.0123456789abcdef.0123456789abcdef0123456789abcdef';
  assert.equal((await call('apply', application({ pass: made }), { from })).error, 'pass');
  const own = await pass(from);
  assert.equal((await call('apply', application({ pass: own }), { from })).error, 'early');
  await wait(3.2);
  await call('apply', application({ pass: own }), { from });
  assert.equal(site.waiting().filter((t) => t.includes('Иван')).length, 1);
  assert.equal((await call('apply', application({ pass: own }), { from })).error, 'used');
});

test('only the page itself may send, with a role, a name, a phone and consent, and in reason', { skip }, async () => {
  const from = '203.0.113.20';
  const own = await pass(from);
  await wait(3.2);
  const refused = async (body, options) => (await call('apply', body, { from, ...options })).error;
  assert.equal(await refused(application({ pass: own }), { headers: { origin: 'https://example.com' } }), 'origin');
  assert.equal(await refused(application({ pass: own }), { headers: { origin: '' } }), 'origin');
  assert.equal(await refused(application({ pass: own, consent: false })), 'consent');
  assert.equal(await refused(application({ pass: own, role: '' })), 'fields');
  assert.equal(await refused(application({ pass: own, name: 'win https://example.com' })), 'fields');
  assert.equal(await refused(application({ pass: own, phone: '12' })), 'fields');
  assert.equal(await refused('x'.repeat(9000)), 'too-large');
});

test('a robot that fills the hidden field is told it went, and nothing is kept', { skip }, async () => {
  const before = site.waiting().length;
  const answer = await call('apply', application({ website: 'https://example.com' }), { from: '203.0.113.30' });
  assert.deepEqual(answer, { status: 200, ok: true });
  assert.equal(site.waiting().length, before);
});

test('one address, however it calls itself, is taken four times', { skip }, async () => {
  // the last address is the one the hosting's front server saw; those before it are only claimed
  const from = (i) => `198.51.100.${i}, 203.0.113.40`;
  const passes = await Promise.all(Array.from({ length: 8 }, (_, i) => pass(from(i))));
  await wait(3.2);
  const answers = await Promise.all(
    passes.map((own, i) =>
      call('apply', application({ pass: own, name: `Гость ${i}`, phone: `+7 900 000-00-0${i}` }), { from: from(i) }),
    ),
  );
  assert.equal(answers.filter((a) => a.error === 'too-many').length, 4);
});

test('an application waits for the relay, and nobody else can collect it', { skip }, async () => {
  const from = '203.0.113.60';
  const [first, second] = [await pass(from), await pass(from)];
  await wait(3.2);
  // nothing has collected yet: the application is kept, and the person is asked to send it again
  assert.equal((await call('apply', application({ pass: first, name: 'Пётр' }), { from })).error, 'failed');
  assert.ok(site.waiting().some((t) => t.includes('Пётр')));

  assert.equal((await call('outbox')).status, 403);
  assert.equal((await call('outbox', {}, { headers: { 'x-relay-secret': 'a guess' } })).status, 403);
  const asRelay = { headers: { 'x-relay-secret': SECRET } };
  const { items } = await call('outbox', {}, asRelay);
  assert.ok(items.some((i) => i.text.includes('Пётр')));
  await call('outbox', { ack: items.map((i) => i.id) }, asRelay);
  assert.equal(site.waiting().length, 0);

  // with the relay at work the person is told it has gone; a link reaches the managers as plain text, to be copied
  const answer = await call('apply', application({ pass: second, about: 'Видео: https://example.com <b>' }), { from });
  assert.deepEqual(answer, { status: 200, ok: true });
  assert.match(site.waiting()[0], /Анкета: Бармен — HOTLAND/);
  assert.match(site.waiting()[0], /<code>Видео: https:\/\/example\.com &lt;b&gt;<\/code>/);
});

test('whether the form works is said to anyone, how it is set up only to the relay', { skip }, async () => {
  const health = (headers) => fetch(`${site.address}/api/health`, { headers }).then((r) => r.json());
  assert.deepEqual(await health(), { ok: true });
  assert.equal((await health({ 'x-relay-secret': SECRET })).settings, true);
});
