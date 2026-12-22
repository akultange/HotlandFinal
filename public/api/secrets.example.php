<?php
// The forms' settings. On the server only: copy this file to secrets.php, next to index.php, and fill it in. The web
// server refuses both, and run as a page neither shows anything.
//
// MAIL_TO alone is enough for the forms to work. For Telegram, set up the relay (relay/index.ts) and give it the same
// RELAY_SECRET. With nothing set, requests wait in the outbox for 30 days and the guest is told they have not gone.
return [
  'MAIL_TO' => '',               // where requests are sent; several: 'a@hotland.su, b@hotland.su'
  'MAIL_FROM' => '',             // the sender: a mailbox on the site's own domain, or the letters go to spam
  'RELAY_SECRET' => '',          // 40 random letters and digits or more, the same as the relay's
  'TELEGRAM_BOT_TOKEN' => '',    // only on a server outside Russia: Telegram directly, without the relay
  'TELEGRAM_CHAT_ID' => '',
];
