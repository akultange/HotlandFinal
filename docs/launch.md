# Opening the pages

## What stands in it until the club gives its own

|                                                | Now                                             | Where                            |
| ---------------------------------------------- | ----------------------------------------------- | -------------------------------- |
| the words about each job, and what it asks for | drafts to confirm                               | `src/data/roles.ts`              |
| pay, hours, housing, training                  | said in person; nothing is promised on the page | `src/data/roles.ts`, `questions` |
| Telegram for castings                          | an address to confirm                           | `src/data/site.ts`, `telegram`   |
| the mail for questions about personal data     | to confirm                                      | `src/data/site.ts`, `email`      |
| the page's own Metrica counter                 | none: no Metrica, and no question about cookies | `src/data/site.ts`, `metrika`    |
| where applications go                          | nowhere until it is set                         | below                            |

With a counter's number in `metrika`, the question about cookies, the policy on them and its link come by themselves.

## The hosting

The same as the main site's: Apache and PHP 7.4 or newer, no Node, no database.

1. `npm run build`
2. Zip what is **inside** `dist/`, hidden files included (`.htaccess`), unpack it in the site's `public_html` on the hosting,
   and delete the zip.
3. The first time only: copy `api/secrets.example.php` to `api/secrets.php` and fill it in. Later uploads leave it alone, and
   the folder `api/private/` too.
4. The free SSL certificate, once the domain points to the hosting.

On the day: `listed: true` in `src/data/site.ts`, a new build, one application from a phone.

## Where applications go

An application is first written to an outbox in `api/private/`, so that it is never lost, and then goes to the managers. The
person reads «Анкета у нас» only when it is really on its way; otherwise the form keeps every word and offers to send it
again.

- **By mail:** `MAIL_TO` and `MAIL_FROM` in `api/secrets.php` are enough.
- **To Telegram:** servers in Russia can't reach it, so a second copy of the main site's relay comes for the outbox once a
  minute, with a `RELAY_SECRET` of its own.
- **To Huntflow**, the club's recruiting system: once the club has an account, `handleApply()` in `public/api/index.php` is the
  place. Its keys are for the server only (`api/secrets.php`), and the policy and the consent (`src/data/legal.ts`) then have to
  name it.

Against spam: a request needs a pass the page asks for when someone begins on the form, good once, from three seconds to
three hours later; one address is taken 4 times in 10 minutes, one phone number 5 times in a day. The limits stand at the top
of `api/index.php`.
