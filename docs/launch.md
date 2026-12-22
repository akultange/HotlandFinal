# Before the opening

What stands in the site until the club gives its own, and where it goes.

|                                                               | Now                                                           | Where                                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| WhatsApp                                                      | a stand-in number                                             | `src/data/site.ts`, `whatsapp`                                                  |
| Telegram for guests, Telegram for castings                    | addresses to confirm                                          | `telegram`, `telegramCasting`                                                   |
| VK                                                            | leads to vk.com                                               | `vk`                                                                            |
| E-mail                                                        | to confirm                                                    | `email`                                                                         |
| Sunday's hours                                                | to confirm                                                    | `hours`                                                                         |
| The nights: dates, prices, texts, photographs                 | examples                                                      | `/cms/` or `src/data/events.json`                                               |
| Photographs and films of the club, the residents, their names | examples                                                      | `public/media/`, [content.md](content.md)                                       |
| The occasions' pages (`/membership/birthday/` and the rest)   | made, but nothing leads to them until the club's texts are in | `src/data/content.ts`, `occasions`; then add them to `src/pages/sitemap.xml.ts` |
| Where bookings go                                             | nowhere until it is set                                       | [hosting.md](hosting.md), the forms                                             |

A contact left empty in `site.ts` (`''`) disappears from the whole site by itself.

On the day:

1. `listed: true` in `src/data/site.ts`: search engines may list the site.
2. Build, upload, check ([hosting.md](hosting.md)), one booking from a phone.
3. In Яндекс Вебмастер and Google Search Console: the site, and `https://hotland.su/sitemap.xml`.
