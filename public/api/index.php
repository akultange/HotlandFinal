<?php
// HOTLAND's forms on regular PHP hosting (Timeweb's virtual hosting): what worker/index.ts does on Cloudflare.
//   POST /api/booking  — booking requests, call-back requests and questions
//   POST /api/careers  — job applications
//   POST /api/start    — a pass for one of them, asked for when a form opens
//   POST /api/event    — anonymous page views and button taps (no personal data)
//   POST /api/outbox   — for the Cloudflare worker only (with the shared secret): the requests waiting for Telegram
// The site's .htaccess sends those addresses here.
//
// How a request reaches the managers' Telegram from Russia, where servers can't reach Telegram (blocked in 2026):
// every request is first written to the outbox (a private folder, so it is never lost). Once a minute the Cloudflare
// worker, which runs outside Russia, collects the outbox, posts each request to the managers' chat and tells this
// file which ones went, and they are removed. The connection goes from outside Russia in, which the blocks don't
// stop. Two more ways can be set up alongside: an e-mail copy through the host, and Telegram directly (for hosting
// outside Russia). The visitor is told "sent" when the request is on its way: the worker has been collecting (it came
// in the last 10 minutes and nothing waits longer than that), or the e-mail or Telegram took it. Otherwise the
// visitor is asked to try again or write in a messenger, and the request still waits in the outbox, 30 days at most.
// The e-mail alone is enough: with no worker set up, a request the e-mail took leaves nothing behind here.
//
// What the forms keep (the outbox, the counts' logs, the rate limits) goes to api/private, inside the site: the web
// server refuses that folder, and every file in it is a PHP file that shows nothing even if run. (Not next to
// public_html: an isolated site on Timeweb, «Изолировать сайт», can't read there, and what it writes there lands in
// a copy of its own that nobody else sees.) Only if api/private can't be written, hotland-private next to
// public_html. The settings (secrets.php, see api/secrets.example.php): api/secrets.php, or hotland-private where the
// site can read it. GET /api/health says which is in use (no settings in it).
// Written for PHP 7.4 and later.

declare(strict_types=1);
ini_set('display_errors', '0');
header_remove('X-Powered-By');

const MAX_BODY = 8192;               // bytes: the longest real request is under 3 KB
const LOG_CAP = 20 * 1024 * 1024;    // a month's counts stop growing past 20 MB
const EVENTS_PER_MIN = 60;
// How many requests are taken (the security audit of 2026-12-22: one address could send 720 a day), as seconds =>
// how many; every line holds at once. A guest sends one or two.
const FROM_ONE = [600 => 4, 3600 => 8, 86400 => 15];   // from one address
const FOR_ONE_PHONE = [86400 => 5];                    // naming one phone number, whatever the address
const FROM_ALL = [3600 => 60, 86400 => 300];           // from everyone together: past it, a flood from many addresses
const PASSES = [600 => 40];                            // passes given to one address
const PASS_FROM = 3;                                   // seconds: nobody fills a form in sooner
const PASS_FOR = 3 * 3600;                             // seconds: how long a form may stand open (then the page asks for a new pass)
const COLLECTED_WITHIN = 600;        // seconds: the worker counts as collecting if it came this recently
const OUTBOX_MAX = 500;              // requests waiting at most (spam can't fill the disk)
const OUTBOX_DAYS = 30;              // and for how long: a guest's name and number are not kept here longer

function reply($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

set_exception_handler(function (): void { reply(['ok' => false, 'error' => 'server'], 500); });

/** The first line of every file the forms keep: run as a page, the file shows nothing. */
const GUARD = "<?php exit; ?>\n";

/** Where the forms keep things: api/private inside the site, else hotland-private next to it (see the top). '' when
 *  neither can be written. */
function store(): string
{
    static $root = null;
    if ($root !== null) return $root;
    $root = '';
    foreach ([__DIR__ . '/private', dirname(__DIR__, 2) . '/hotland-private'] as $dir) {
        if ((@is_dir($dir) || @mkdir($dir, 0700, true)) && @is_writable($dir)) { $root = $dir; break; }
    }
    if ($root === __DIR__ . '/private' && !is_file($root . '/.htaccess')) @file_put_contents($root . '/.htaccess', "Require all denied\n");
    return $root;
}

/** A folder in the store ('' when there is no store). */
function privateDir(string $sub): string
{
    $root = store();
    if ($root === '') return '';
    $dir = $root . '/' . $sub;
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    return $dir;
}

/** A kept file's contents, without its first line. */
function readKept(string $file): string
{
    $s = (string) @file_get_contents($file);
    return strncmp($s, GUARD, strlen(GUARD)) === 0 ? substr($s, strlen(GUARD)) : $s;
}

function settings(): array
{
    static $s = null;
    if ($s === null) {
        $s = [];
        // (a file the site can see but not open is passed over: an isolated site on Timeweb sees hotland-private but may
        // not read it, and a failed `require` would stop the whole request)
        foreach ([__DIR__ . '/secrets.php', __DIR__ . '/private/secrets.php', dirname(__DIR__, 2) . '/hotland-private/secrets.php'] as $file) {
            if (!@is_file($file) || !@is_readable($file)) continue;
            $v = @include $file;
            if (is_array($v)) { $s = $v; break; }
        }
    }
    return $s;
}

function setting(string $key): string
{
    return trim((string) (settings()[$key] ?? ''));
}

/** Plain, single-line, length-limited text from what a visitor sent. */
function clean($v, int $max = 300): string
{
    if (is_bool($v)) $v = $v ? 'true' : 'false';
    $s = is_scalar($v) ? (string) $v : '';
    $s = (string) preg_replace('/[\x00-\x1F\x7F]/u', ' ', $s);
    $s = trim((string) preg_replace('/\s+/u', ' ', $s));
    return preg_match('/^.{0,' . $max . '}/us', $s, $m) ? $m[0] : '';
}

/** Escaped for Telegram's HTML mode. */
function esc(string $s): string
{
    return str_replace(['&', '<', '>'], ['&amp;', '&lt;', '&gt;'], $s);
}

/** Words that hold a link (an address, a domain, a mail). In the managers' chat such words are shown and never made
 *  pressable: a "guest" can't send the staff to a page of theirs. */
const LINK = '~https?:|www\.|[\w-]+\.(?:ru|com|net|org|su|info|xyz|top|site|online|shop|store|club|pro|app|link|io|me|cc|ly|рф)(?![\w-])~iu';

function line(string $label, string $value): string
{
    if ($value === '') return '';
    return "<b>{$label}:</b> " . (preg_match(LINK, $value) ? '<code>' . esc($value) . '</code>' : esc($value));
}

/** The visitor's address, or addresses. Behind the host's front server it comes in a header that server writes: the
 *  last one in X-Forwarded-For (whatever stands before it is what the visitor claimed), or X-Real-IP. Which of the two
 *  the host writes and which it only passes on isn't known here, so where they differ both are counted, and a claimed
 *  one gains nothing. An IPv6 address counts by its network (/64: one line has billions of them). */
function visitors(): array
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
    $all = [$ip];
    if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
        $chain = explode(',', (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? ''));
        $told = array_filter([trim((string) end($chain)), trim((string) ($_SERVER['HTTP_X_REAL_IP'] ?? ''))], function ($a) { return filter_var($a, FILTER_VALIDATE_IP) !== false; });
        if ($told) $all = array_values($told);
    }
    return array_values(array_unique(array_map(function ($a) {
        $bin = @inet_pton($a);
        return $bin !== false && strlen($bin) === 16 ? bin2hex(substr($bin, 0, 8)) . '/64' : $a;
    }, $all)));
}

/** Sent from anywhere but the site's own pages (a browser always says from where). */
function foreign(): bool
{
    $own = strtolower((string) preg_replace('/:\d+$/', '', (string) ($_SERVER['HTTP_HOST'] ?? '')));
    $from = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($from === '') $from = (string) ($_SERVER['HTTP_REFERER'] ?? '');
    return $own === '' || strtolower((string) parse_url($from, PHP_URL_HOST)) !== $own;
}

/** Counts one hit by $who, unless one of the limits (seconds => how many) is reached already. */
function allowed(string $kind, string $who, array $limits): bool
{
    $dir = privateDir('limits');
    if ($dir === '') return true;
    $h = @fopen($dir . '/' . $kind . '-' . substr(hash('sha256', $who . '|' . $kind), 0, 24) . '.php', 'c+');
    if (!$h) return true;
    flock($h, LOCK_EX);
    $now = time();
    $raw = (string) stream_get_contents($h);
    if (strncmp($raw, GUARD, strlen(GUARD)) === 0) $raw = substr($raw, strlen(GUARD));
    $within = function (array $hits, int $window) use ($now): array { return array_values(array_filter($hits, function ($t) use ($now, $window) { return $t > $now - $window; })); };
    $hits = $within(array_map('intval', explode(',', $raw)), max(array_keys($limits)));
    $ok = true;
    foreach ($limits as $window => $max) if (count($within($hits, $window)) >= $max) $ok = false;
    if ($ok) $hits[] = $now;
    ftruncate($h, 0);
    rewind($h);
    fwrite($h, GUARD . implode(',', $hits));
    flock($h, LOCK_UN);
    fclose($h);
    if (mt_rand(1, 200) === 1) {   // now and then, forget what hasn't been seen for a day
        foreach ([$dir, privateDir('passes')] as $d) foreach ((array) glob($d . '/*.php') as $old) if (is_file($old) && filemtime($old) < $now - 86400) @unlink($old);
        foreach ((array) glob(privateDir('outbox') . '/r-*.php') as $old) if (is_file($old) && filemtime($old) < $now - OUTBOX_DAYS * 86400) @unlink($old);
    }
    return $ok;
}

/** The same, for every address the visitor may be at. */
function allowedHere(string $kind, array $limits): bool
{
    $ok = true;
    foreach (visitors() as $who) if (!allowed($kind, $who, $limits)) $ok = false;
    return $ok;
}

/** The passes' seal: a key made here once and kept in the private folder. */
function seal(string $words): string
{
    static $key = null;
    if ($key === null) {
        $file = privateDir('keys') . '/pass.php';
        $key = trim(readKept($file));
        if (strlen($key) !== 64) {
            $new = bin2hex(random_bytes(32));
            $h = @fopen($file, 'x');
            if ($h) { fwrite($h, GUARD . $new); fclose($h); $key = $new; } else { usleep(100000); $key = trim(readKept($file)); }
        }
    }
    return substr(hash_hmac('sha256', $words, $key), 0, 32);
}

/** What is wrong with a request's pass; '' when it is good, and then it is used up. */
function passWrong(string $pass): string
{
    $dir = privateDir('passes');
    if ($dir === '') return '';   // (nothing can be kept here at all: /api/health says so)
    if (!preg_match('/^(\d{10})\.([a-f0-9]{16})\.([a-f0-9]{32})$/', $pass, $m) || !hash_equals(seal("{$m[1]}.{$m[2]}"), $m[3])) return 'pass';
    $age = time() - (int) $m[1];
    if ($age < PASS_FROM) return 'early';
    if ($age > PASS_FOR) return 'pass';
    $h = @fopen("{$dir}/{$m[2]}.php", 'x');
    if (!$h) return 'used';
    fwrite($h, GUARD);
    fclose($h);
    return '';
}

/** POST /api/start: a pass, good for one request, from three seconds after now to three hours. The page asks for it
 *  when a form opens (src/scripts/send.ts), so a script that only knows the forms' address gets nowhere, a request
 *  can't be sent twice, and how long the form was open is this clock's word, not the visitor's. */
function handleStart(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(['ok' => false, 'error' => 'method'], 405);
    if (foreign()) reply(['ok' => false, 'error' => 'origin'], 403);
    if (!allowedHere('start', PASSES)) reply(['ok' => false, 'error' => 'too-many'], 429);
    $words = time() . '.' . bin2hex(random_bytes(8));
    reply(['ok' => true, 'pass' => $words . '.' . seal($words)]);
}

/** The request's body as JSON, refusing anything long. */
function body(): array
{
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > MAX_BODY) reply(['ok' => false, 'error' => 'too-large'], 413);
    $raw = (string) file_get_contents('php://input', false, null, 0, MAX_BODY + 1);
    if (strlen($raw) > MAX_BODY) reply(['ok' => false, 'error' => 'too-large'], 413);
    $b = json_decode($raw, true);
    return is_array($b) ? $b : [];
}

function post(string $url, string $json, array $headers = []): int
{
    if (function_exists('curl_init')) {
        $c = curl_init($url);
        curl_setopt_array($c, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $json,
            CURLOPT_HTTPHEADER => array_merge(['Content-Type: application/json'], $headers),
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 3,
            CURLOPT_TIMEOUT => 6,
        ]);
        curl_exec($c);
        $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE);
        curl_close($c);
        return $code;
    }
    $ctx = stream_context_create(['http' => ['method' => 'POST', 'header' => implode("\r\n", array_merge(['Content-Type: application/json'], $headers)) . "\r\n", 'content' => $json, 'timeout' => 6, 'ignore_errors' => true]]);
    @file_get_contents($url, false, $ctx);
    return isset($http_response_header[0]) && preg_match('/\s(\d{3})\s?/', $http_response_header[0], $m) ? (int) $m[1] : 0;
}

/** Telegram directly (blocked from Russia in 2026, kept for hosts outside it). */
function viaTelegram(string $text): ?bool
{
    $token = setting('TELEGRAM_BOT_TOKEN');
    $chat = setting('TELEGRAM_CHAT_ID');
    if ($token === '' || $chat === '') return null;
    $code = post("https://api.telegram.org/bot{$token}/sendMessage", (string) json_encode(['chat_id' => $chat, 'text' => $text, 'parse_mode' => 'HTML', 'disable_web_page_preview' => true], JSON_UNESCAPED_UNICODE));
    return $code >= 200 && $code < 300;
}

/** The outbox: one file per request, until the worker has posted it to Telegram. The same request sent again
 *  (a visitor trying again) replaces its waiting copy instead of adding another. */
function outboxPut(string $kind, string $text): string
{
    $dir = privateDir('outbox');
    if ($dir === '') return '';
    $id = substr(hash('sha256', $text), 0, 16);
    if (!is_file("{$dir}/r-{$id}.php") && count((array) glob($dir . '/r-*.php')) >= OUTBOX_MAX) return '';
    $ok = @file_put_contents("{$dir}/r-{$id}.php", GUARD . json_encode(['id' => $id, 'at' => time(), 'kind' => $kind, 'text' => $text], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX);
    return $ok === false ? '' : $id;
}

function outboxDrop(string $id): void
{
    $dir = privateDir('outbox');
    if ($dir !== '' && preg_match('/^[a-f0-9]{16}$/', $id)) @unlink("{$dir}/r-{$id}.php");
}

/** The requests waiting, oldest first. */
function outboxWaiting(int $max = 20): array
{
    $dir = privateDir('outbox');
    if ($dir === '') return [];
    $items = [];
    foreach ((array) glob($dir . '/r-*.php') as $file) {
        $item = json_decode(readKept($file), true);
        if (is_array($item) && isset($item['id'], $item['text'])) $items[] = $item;
    }
    usort($items, function ($a, $b) { return ($a['at'] ?? 0) <=> ($b['at'] ?? 0); });
    return array_slice($items, 0, $max);
}

/** The worker is collecting: it came in the last 10 minutes, and nothing has waited longer than that (so it is also
 *  managing to post what it collects). */
function collecting(): bool
{
    $dir = privateDir('outbox');
    if (setting('RELAY_SECRET') === '' || $dir === '') return false;
    $seen = (int) @filemtime($dir . '/collected.php');
    if ($seen < time() - COLLECTED_WITHIN) return false;
    $oldest = outboxWaiting(1)[0]['at'] ?? time();
    return $oldest >= time() - COLLECTED_WITHIN;
}

/** POST /api/outbox from the worker: {ack: [ids it posted]} → those are removed; the answer lists what still waits. */
function handleOutbox(): void
{
    $secret = setting('RELAY_SECRET');
    if ($secret === '') reply(['ok' => false, 'error' => 'not-found'], 404);
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(['ok' => false, 'error' => 'method'], 405);
    if (!hash_equals($secret, (string) ($_SERVER['HTTP_X_RELAY_SECRET'] ?? ''))) reply(['ok' => false, 'error' => 'forbidden'], 403);
    $b = body();
    foreach ((array) ($b['ack'] ?? []) as $id) outboxDrop((string) $id);
    $dir = privateDir('outbox');
    if ($dir !== '') @file_put_contents($dir . '/collected.php', GUARD);
    $items = array_map(function ($i) { return ['id' => $i['id'], 'text' => $i['text']]; }, outboxWaiting());
    reply(['ok' => true, 'items' => $items]);
}

/** E-mail through the host. The sender goes to the mail server too (-f, as Timeweb asks): without it the letter leaves
 *  from the server's own technical address, and mail services put such letters into spam. */
function viaMail(string $subject, string $text): ?bool
{
    $to = setting('MAIL_TO');
    if ($to === '' || !function_exists('mail')) return null;
    $host = preg_replace('/[^a-z0-9.-]/i', '', (string) ($_SERVER['HTTP_HOST'] ?? 'localhost'));
    $from = filter_var(setting('MAIL_FROM'), FILTER_VALIDATE_EMAIL) ?: "noreply@{$host}";
    $plain = html_entity_decode(strip_tags($text), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $headers = implode("\r\n", ["From: HOTLAND <{$from}>", 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: 8bit']);
    return @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $plain, $headers, '-f' . $from);
}

/** Gone by a way that needs no collecting: Telegram directly, or the e-mail when no worker is set up. */
function gone(array $tried): bool
{
    return ($tried['telegram'] ?? null) === true || (($tried['mail'] ?? null) === true && setting('RELAY_SECRET') === '');
}

/** One line in a monthly file in the private folder. */
function keep(string $name, array $entry): void
{
    $dir = privateDir('logs');
    if ($dir === '') return;
    $file = $dir . '/' . $name . '-' . gmdate('Y-m') . '.php';
    if (is_file($file) && filesize($file) > LOG_CAP) return;
    $line = json_encode(['at' => gmdate('c')] + $entry, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n";
    @file_put_contents($file, (is_file($file) ? '' : GUARD) . $line, FILE_APPEND | LOCK_EX);
}

/** GET /api/health: whether the forms can keep requests and where, whether they are set up, whether the Cloudflare
 *  worker is collecting, how the visitor's address comes. No settings in it, and once there is a RELAY_SECRET, only for
 *  who sends it (X-Relay-Secret); anyone else learns that the forms are there. */
function handleHealth(): void
{
    $secret = setting('RELAY_SECRET');
    if ($secret !== '' && !hash_equals($secret, (string) ($_SERVER['HTTP_X_RELAY_SECRET'] ?? ''))) reply(['ok' => true]);
    $root = store();
    reply([
        'ok' => true,
        'store' => $root === '' ? 'none' : ($root === __DIR__ . '/private' ? 'inside' : 'outside'),
        'settings' => setting('RELAY_SECRET') !== '' || setting('MAIL_TO') !== '' || setting('TELEGRAM_BOT_TOKEN') !== '',
        'collecting' => collecting(),
        'address' => filter_var((string) ($_SERVER['REMOTE_ADDR'] ?? ''), FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) !== false ? 'direct'
            : (count(visitors()) > 1 ? 'two headers that differ' : (isset($_SERVER['HTTP_X_FORWARDED_FOR']) || isset($_SERVER['HTTP_X_REAL_IP']) ? 'header' : 'unknown')),
    ]);
}

/** More requests than a club gets: the managers are told, once an hour, and new ones aren't taken for a while. */
function flood(): void
{
    if (!allowed('flood', 'all', [3600 => 1])) return;
    $at = (new DateTime('now', new DateTimeZone('Europe/Moscow')))->format('d.m, H:i');
    $text = "⚠️ <b>Слишком много заявок с сайта — HOTLAND</b>\nБольше " . FROM_ALL[3600] . " за час, похоже на спам. Новые заявки временно не принимаются, приём откроется сам.\n<i>{$at}</i>";
    $id = outboxPut('flood', $text);
    if (gone(['telegram' => viaTelegram($text), 'mail' => viaMail('Слишком много заявок с сайта — HOTLAND', $text)])) outboxDrop($id);
}

function handleForm(string $kind): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(['ok' => false, 'error' => 'method'], 405);
    $type = (string) ($_SERVER['CONTENT_TYPE'] ?? $_SERVER['HTTP_CONTENT_TYPE'] ?? '');
    if (strpos($type, 'application/json') === false) reply(['ok' => false, 'error' => 'type'], 415);
    if (foreign()) reply(['ok' => false, 'error' => 'origin'], 403);
    $b = body();
    if (!$b) reply(['ok' => false, 'error' => 'json'], 400);

    // Spam, from the cheapest check to the dearest: a hidden field people never fill; a name with a link in it; no
    // consent; a pass that is missing, too young, too old or used (/api/start); then the limits: from this address, for
    // this phone number (nobody's number can be signed up all night), from everyone together.
    if (clean($b['website'] ?? '') !== '') reply(['ok' => true]);
    $name = clean($b['name'] ?? '', 80);
    $phone = clean($b['phone'] ?? '', 40);
    $digits = (string) preg_replace('/\D/', '', $phone);
    if ($name === '' || strlen($digits) < 6 || preg_match('~https?:|www\.|\w\.\w+/~iu', $name)) reply(['ok' => false, 'error' => 'fields'], 422);
    if (($b['consent'] ?? null) !== true) reply(['ok' => false, 'error' => 'consent'], 422);
    $wrong = passWrong(clean($b['pass'] ?? '', 80));
    if ($wrong !== '') reply(['ok' => false, 'error' => $wrong], 403);
    if (!allowedHere('form', FROM_ONE) || !allowed('phone', substr($digits, -10), FOR_ONE_PHONE)) reply(['ok' => false, 'error' => 'too-many'], 429);
    if (!allowed('all', 'all', FROM_ALL)) { flood(); reply(['ok' => false, 'error' => 'too-many'], 429); }

    $lang = clean($b['lang'] ?? '', 5);
    $page = clean($b['page'] ?? '', 120);
    // The site never shows the club's number: a visitor asks for a call back or sends a question (Ask.astro),
    // through the same address as a booking.
    $ask = clean($b['type'] ?? '', 20);
    // (a guest from the English or the Chinese site: the managers see which language to answer in)
    $guestLang = ['en' => 'английский', 'zh' => 'китайский'][$lang] ?? '';
    $foot = ($guestLang !== '' ? line('Язык гостя', $guestLang) . "\n" : '') . '<i>' . esc($page) . ' · ' . esc($lang) . '</i>';
    if ($kind === 'booking' && ($ask === 'callback' || $ask === 'question')) {
        $subject = $ask === 'callback' ? 'Заказ звонка — HOTLAND' : 'Вопрос — HOTLAND';
        $lines = [
            ($ask === 'callback' ? '📞' : '❓') . " <b>{$subject}</b>",
            line('Имя', $name),
            line('Телефон', $phone),
            $ask === 'question' ? line('Ответить', clean($b['messenger'] ?? '', 30)) : '',
            $ask === 'question' ? line('Вопрос', clean($b['wishes'] ?? '', 800)) : '',
            $foot,
        ];
    } elseif ($kind === 'booking') {
        $subject = 'Новая заявка — HOTLAND';
        $what = clean($b['typeLabel'] ?? '', 60);
        $lines = [
            "🔔 <b>{$subject}</b>",
            line('Что', $what !== '' ? $what : clean($b['type'] ?? '', 60)),
            line('Вечер', clean($b['night'] ?? '', 80)),
            line('Гостей', clean($b['guests'] ?? '', 5)),
            line('Повод', clean($b['occasionLabel'] ?? '', 60)),
            line('Имя', $name),
            line('Телефон', $phone),
            line('Связаться', clean($b['messenger'] ?? '', 30)),
            line('Пожелания', clean($b['wishes'] ?? '', 600)),
            $foot,
        ];
    } else {
        $subject = 'Анкета — работа в HOTLAND';
        $lines = [
            "💼 <b>{$subject}</b>",
            line('Должность', clean($b['role'] ?? '', 60)),
            line('Имя', $name),
            line('Телефон', $phone),
            line('Связаться', clean($b['messenger'] ?? '', 30)),
            line('О себе', clean($b['about'] ?? '', 800)),
            $foot,
        ];
    }
    $text = implode("\n", array_values(array_filter($lines, function ($l) { return $l !== ''; })));

    // first into the outbox, so nothing is lost whatever happens next; once it has gone it is taken out again
    $id = outboxPut($kind, $text);
    $tried = ['telegram' => viaTelegram($text), 'mail' => viaMail($subject, $text)];
    if (gone($tried)) outboxDrop($id);
    $tried['outbox'] = $id !== '' && !gone($tried) && collecting() ? true : null;
    $sent = in_array(true, $tried, true);
    $set = $tried['telegram'] !== null || $tried['mail'] !== null || setting('RELAY_SECRET') !== '';
    $result = $sent ? 'sent' : ($set ? 'failed' : 'not-configured');
    keep('events', ['t' => 'form', 'kind' => $kind, 'result' => $result, 'via' => implode(',', array_keys(array_filter($tried, function ($r) { return $r === true; }))), 'lang' => $lang, 'page' => $page]);
    if ($sent) reply(['ok' => true]);
    // not on its way yet: it waits in the outbox, and the visitor is asked to try again or write in a messenger
    reply(['ok' => false, 'error' => $result], $result === 'not-configured' ? 503 : 502);
}

const EVENTS = ['view', 'book', 'call', 'whatsapp', 'telegram', 'channel', 'vk', 'route', 'booking_open', 'booking_sent', 'booking_failed', 'booking_whatsapp', 'careers_open', 'careers_sent', 'careers_failed', 'callback_open', 'question_open', 'callback_sent', 'question_sent', 'contact_failed', 'consent_yes', 'consent_no'];

function handleEvent(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(405); exit; }
    $b = body();
    $name = clean($b['e'] ?? '', 30);
    if (in_array($name, EVENTS, true) && !foreign() && allowedHere('event', [60 => EVENTS_PER_MIN])) {
        keep('events', ['t' => 'event', 'e' => $name, 'page' => clean($b['p'] ?? '', 120), 'lang' => clean($b['l'] ?? '', 5), 'from' => clean($b['r'] ?? '', 120), 'mobile' => !empty($b['m'])]);
    }
    http_response_code(204);
    exit;
}

$route = (string) ($_GET['route'] ?? '');
if ($route === 'booking' || $route === 'careers') handleForm($route);
if ($route === 'start') handleStart();
if ($route === 'event') handleEvent();
if ($route === 'outbox') handleOutbox();
if ($route === 'health') handleHealth();
reply(['ok' => false, 'error' => 'not-found'], 404);
