# Before the opening

What stands in the site until the club gives its own, and where it goes.

|                                                                                           | Now                                                              | Where                                            |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------ |
| WhatsApp                                                                                  | a stand-in number                                                | `src/data/site.ts`, `whatsapp`                   |
| Telegram for guests, Telegram for castings                                                | addresses to confirm                                             | `telegram`, `telegramCasting`                    |
| VK                                                                                        | leads to vk.com                                                  | `vk`                                             |
| E-mail                                                                                    | to confirm                                                       | `email`                                          |
| Sunday's hours                                                                            | to confirm                                                       | `hours`                                          |
| The nights on the Афиша: names, dates, drawings                                           | examples                                                         | `src/data/events.json`, [content.md](content.md) |
| The nights in the gallery, and which drawings are of which                                | examples                                                         | `src/data/gallery.ts`                            |
| The residents: names, words, portraits                                                    | examples, drawn from photographs we had                          | `src/data/artists.ts`, [content.md](content.md)  |
| The occasions' pages (`/membership/birthday/` and the rest): what each evening is made of | our wording, to approve                                          | `src/data/content.ts`, `occasions`               |
| The H over the door on the first screen                                                   | our drawing of the letter; the club's own to be put in its place | `src/scenes/hero/street.js`                      |
| Where bookings go                                                                         | nowhere until it is set                                          | [hosting.md](hosting.md), the forms              |

A contact left empty in `site.ts` (`''`) disappears from the whole site by itself.

On the day:

1. `listed: true` in `src/data/site.ts`: search engines may list the site.
2. Build, upload, check ([hosting.md](hosting.md)), one booking from a phone.
3. In Яндекс Вебмастер and Google Search Console: the site, and `https://hotland.su/sitemap.xml`.
