# The hosting

hotland.su lives on the club's Timeweb hosting: Apache and PHP 7.4 or newer, no Node, no database. The pages are files; one
PHP file (`api/index.php`) takes the forms and the anonymous counts.

## Uploading

1. `npm run build`
2. Zip what is **inside** `dist/`, hidden files included (`.htaccess`).
3. In the hosting panel, «Файловый менеджер»: upload the zip into the site's `public_html`, unpack it there over what is
   there, and **delete the zip**.
4. The first time only: copy `api/secrets.example.php` to `api/secrets.php` and fill it in (below). Later uploads leave it
   alone, and the folder `api/private/` too.

Files that a new version no longer has stay behind and do no harm; for a clean start, empty `public_html` except
`api/secrets.php` and `api/private/`.

**SSL:** «Домены и SSL», the free certificate, once the domain points to the hosting. `.htaccess` sends http to https and
`www.` to the bare name.

## The forms

Bookings, call-backs, questions and job applications go to `api/index.php`. A request is first written to an outbox in
`api/private/`, so that it is never lost, and then goes to the managers by e-mail, by Telegram, or both. The guest reads
«sent» only when it is really on its way; otherwise the form keeps every word and offers to send it again.

`api/secrets.php`, on the server only:

| Setting        |                                                                                        |
| -------------- | -------------------------------------------------------------------------------------- |
| `MAIL_TO`      | where requests are sent; enough for the forms to work                                  |
| `MAIL_FROM`    | a mailbox on the site's own domain (hosting panel, «Почта»), or the letters go to spam |
| `RELAY_SECRET` | 40 random letters and digits or more, the same as the relay's                          |

### Telegram

Servers in Russia can't reach Telegram, so the relay, a Cloudflare Worker outside Russia, comes for the outbox once a
minute, posts what waits to the managers' chat and reports what has gone.

1. In Telegram: @BotFather, `/newbot`, copy the token; add the bot to the managers' group and write something there.
2. `https://api.telegram.org/bot<TOKEN>/getUpdates` shows the group's `chat.id` (it starts with `-100`).
3. `npx wrangler login`, then three secrets, each with `npx wrangler secret put <NAME> -c relay/wrangler.jsonc`:
   `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `RELAY_SECRET`.
4. `npm run deploy:relay`, and the same `RELAY_SECRET` in `api/secrets.php`.

### Against spam

- A form asks the server for a pass when it opens. A pass is good for one request, from three seconds to three hours
  later, for the address that asked. A script that only knows the forms' address gets nowhere.
- One address is taken 4 times in 10 minutes, 8 in an hour, 15 in a day; one phone number, 5 times in a day; everyone
  together, 60 in an hour. Past that the managers get one warning an hour, not a flood.
- Only the site's own pages may send, with consent, up to 8 KB. A link in a request reaches the managers as plain text.

The limits stand at the top of `api/index.php`.

### What is kept

In `api/private/`, which the server never shows: requests until they have gone (30 days at most), the limits' marks (a day;
addresses only as hashes), and monthly counts without anything about a person.

## After an upload

`npm test` covers the build; these are the hosting's own part. With `H=https://hotland.su`:

```sh
curl -sI $H/ru/ | grep -iE '^HTTP|cache-control|content-encoding|strict-transport|content-security'
for f in api/secrets.php api/private/ .htaccess .git/config site.zip; do curl -s -o /dev/null -w "%{http_code} $f\n" $H/$f; done   # 403 or 404, each
curl -s $H/api/health          # {"ok":true}
curl -s -H "X-Relay-Secret: …" $H/api/health     # settings found, relay collecting, how the visitor's address comes
```

Then one booking from a phone, seen in the managers' chat.

Timeweb's front server gives out pictures, fonts and scripts itself. If they come without a long lifetime, ask its support
to set one: every such file has a fingerprint in its name or address, so any lifetime is safe.

## Moving to another host

Any Apache with PHP takes the same files. On nginx the rules of `public/.htaccess` have to be written in its own language:
https, the address `/api/<name>` to `api/index.php?route=<name>`, the content policy (with the fingerprints the build puts
into `dist/.htaccess`), and a refusal for `api/private/`, `api/secrets.php` and hidden files.
