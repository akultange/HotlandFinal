<?php
// The form's settings. On the server only: copy this file to secrets.php, next to index.php, and fill it in. The web
// server refuses both, and run as a page neither shows anything.
//
// MAIL_TO alone is enough for the form to work. For Telegram, a second copy of the main site's relay with the same
// RELAY_SECRET. With nothing set, applications wait in the outbox for 30 days and the person is told they have not gone.
return [
  'MAIL_TO' => '',               // where applications are sent; several: 'a@hotland.su, b@hotland.su'
  'MAIL_FROM' => '',             // the sender: a mailbox on the page's own domain, or the letters go to spam
  'RELAY_SECRET' => '',          // 40 random letters and digits or more, the same as the relay's
  'TELEGRAM_BOT_TOKEN' => '',    // only on a server outside Russia: Telegram directly, without the relay
  'TELEGRAM_CHAT_ID' => '',
];
