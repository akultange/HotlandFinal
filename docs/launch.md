# Before the opening

What stands in the site until the club gives its own, and where it goes.

|                                                               | Now                                                           | Where                                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| WhatsApp                                                      | no account: the button opens whatsapp.com                     | `src/data/site.ts`, `whatsapp`                                                  |
| Telegram for guests, for castings, the channel                | no accounts: the buttons open telegram.org                    | `telegram`, `telegramCasting`, `telegramChannel`                                |
| VK                                                            | no group: the button opens vk.ru                              | `vk`                                                                            |
| E-mail                                                        | to confirm                                                    | `email`                                                                         |
| Sunday's hours                                                | to confirm                                                    | `hours`                                                                         |
| The nights: names, dates, photographs, films                  | examples                                                      | `src/data/events.json`                                                          |
| Photographs and films of the club, the residents, their names | examples                                                      | `public/media/`, [content.md](content.md)                                       |
| The occasions' pages (`/membership/birthday/` and the rest)   | made, but nothing leads to them until the club's texts are in | `src/data/content.ts`, `occasions`; then add them to `src/pages/sitemap.xml.ts` |
| Where bookings go                                             | nowhere until it is set                                       | [hosting.md](hosting.md), the forms                                             |

A contact left empty in `site.ts` (`''`) disappears from the whole site by itself.

While a messenger's button opens the messenger's own site, the lines that send a guest there to write are left out. An
account's address (`https://wa.me/79…`, `https://t.me/…`) brings them back.

On the day:

1. `listed: true` in `src/data/site.ts`: search engines may list the site.
2. Build, upload, check ([hosting.md](hosting.md)), one booking from a phone.
3. In Яндекс Вебмастер and Google Search Console: the site, and `https://hotland.su/sitemap.xml`.
