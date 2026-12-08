<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
date_default_timezone_set('Europe/Moscow');

function respond(int $code, array $payload): void
{
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function esc(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function textLen(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value) : strlen($value);
}

function cut(string $value, int $limit): string
{
    if (textLen($value) <= $limit) return $value;
    return function_exists('mb_substr') ? mb_substr($value, 0, $limit) . '…' : substr($value, 0, $limit) . '…';
}

function hostName(string $value): string
{
    return strtolower((string)preg_replace('/^www\./i', '', $value));
}

function telegramRequest(string $token, string $method, array $params): array
{
    $url = 'https://api.telegram.org/bot' . $token . '/' . $method;
    $error = '';
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => http_build_query($params),
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 6,
            CURLOPT_TIMEOUT => 15,
        ]);
        $body = curl_exec($ch);
        $error = curl_error($ch);
        curl_close($ch);
    } else {
        $context = stream_context_create(['http' => [
            'method' => 'POST',
            'header' => "Content-type: application/x-www-form-urlencoded\r\n",
            'content' => http_build_query($params),
            'timeout' => 15,
            'ignore_errors' => true,
        ]]);
        $body = @file_get_contents($url, false, $context);
        if ($body === false) $error = 'нет исходящего соединения';
    }
    $json = is_string($body) ? json_decode($body, true) : null;
    if (is_array($json) && !empty($json['ok'])) {
        return ['ok' => true, 'error' => '', 'result' => $json['result'] ?? null];
    }
    $description = is_array($json) ? (string)($json['description'] ?? '') : '';
    if ($description === '') $description = $error !== '' ? $error : 'нет ответа от Telegram';
    return ['ok' => false, 'error' => $description, 'result' => null];
}

function rateLimit(string $file, string $ip, int $max, int $window): bool
{
    $fp = @fopen($file, 'c+');
    if (!$fp) return true;
    flock($fp, LOCK_EX);
    $data = json_decode((string)stream_get_contents($fp), true);
    if (!is_array($data)) $data = [];
    $now = time();
    foreach ($data as $key => $times) {
        $fresh = [];
        foreach ((array)$times as $t) {
            if (is_int($t) && $t > $now - $window) $fresh[] = $t;
        }
        if ($fresh) $data[$key] = $fresh; else unset($data[$key]);
    }
    $hits = $data[$ip] ?? [];
    if (count($hits) >= $max) {
        flock($fp, LOCK_UN);
        fclose($fp);
        return false;
    }
    $hits[] = $now;
    $data[$ip] = $hits;
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, (string)json_encode($data));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return true;
}

$config = null;
$privateDir = '';
foreach ([__DIR__ . '/../../gsetup-private/config.php', __DIR__ . '/../../../gsetup-private/config.php'] as $path) {
    if (@is_file($path)) {
        $config = require $path;
        $privateDir = dirname($path);
        break;
    }
}
if (!is_array($config)) {
    respond(500, ['ok' => false, 'error' => 'Сервер не настроен: не найден gsetup-private/config.php']);
}

$token = (string)($config['telegram_token'] ?? '');
$chatId = (string)($config['telegram_chat_id'] ?? '');
$testKey = (string)($config['test_key'] ?? '');
$maxLeads = (int)($config['max_per_10min'] ?? 5);

if (isset($_GET['test'])) {
    if ($testKey === '' || !hash_equals($testKey, (string)($_GET['key'] ?? ''))) {
        respond(403, ['ok' => false, 'error' => 'Неверный ключ проверки']);
    }
    $me = $token !== '' ? telegramRequest($token, 'getMe', []) : ['ok' => false, 'error' => 'не задан telegram_token', 'result' => null];
    $send = ($token !== '' && $chatId !== '')
        ? telegramRequest($token, 'sendMessage', ['chat_id' => $chatId, 'text' => 'GSETUP: проверка связи с сервером ' . date('d.m.Y H:i')])
        : ['ok' => false, 'error' => 'не задан telegram_chat_id', 'result' => null];
    $probe = @file_put_contents($privateDir . '/write-test.txt', 'ok ' . date('c'));
    $botName = is_array($me['result']) ? (string)($me['result']['username'] ?? 'ok') : 'ok';
    respond(200, [
        'ok' => $me['ok'] && $send['ok'] && $probe !== false,
        'php' => PHP_VERSION,
        'curl' => function_exists('curl_init'),
        'bot' => $me['ok'] ? $botName : $me['error'],
        'message' => $send['ok'] ? 'отправлено' : $send['error'],
        'storage' => $probe !== false ? 'папка доступна для записи' : 'НЕТ записи в gsetup-private',
    ]);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, ['ok' => false, 'error' => 'Только POST']);
}

$origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
if ($origin !== '') {
    $originHost = parse_url($origin, PHP_URL_HOST);
    $selfHost = hostName((string)($_SERVER['HTTP_HOST'] ?? ''));
    $allowed = [
        $selfHost,
        'gsetup.ru',
        'www.gsetup.ru',
    ];
    // Разрешаем любой *.beget.tech для тестов
    if (is_string($originHost) && preg_match('/\.beget\.tech$/i', $originHost)) {
        // ok
    } elseif (is_string($originHost) && !in_array(hostName($originHost), $allowed, true)) {
        respond(403, ['ok' => false, 'error' => 'Запрос с другого домена отклонён']);
    }
}

$raw = file_get_contents('php://input');
if (!is_string($raw) || strlen($raw) > 65536) {
    respond(413, ['ok' => false, 'error' => 'Слишком большой запрос']);
}
$data = json_decode($raw, true);
if (!is_array($data)) {
    respond(400, ['ok' => false, 'error' => 'Некорректный формат заявки']);
}

$location = is_array($data['location'] ?? null) ? $data['location'] : [];
$estimate = is_array($data['estimate'] ?? null) ? $data['estimate'] : null;
$items = is_array($data['items'] ?? null) ? $data['items'] : [];

$name = trim((string)($data['name'] ?? ''));
$contact = trim((string)($data['contact'] ?? ''));
$comment = trim((string)($data['comment'] ?? ''));
$city = trim((string)($location['city'] ?? ''));
$region = trim((string)($location['region'] ?? ''));
$kind = (string)($data['requestKind'] ?? 'general');

if (textLen($name) < 2 || textLen($name) > 80) respond(422, ['ok' => false, 'error' => 'Укажите имя']);
if (textLen($contact) < 3 || textLen($contact) > 120) respond(422, ['ok' => false, 'error' => 'Укажите телефон, Telegram или WhatsApp']);
if (textLen($comment) > 3000) respond(422, ['ok' => false, 'error' => 'Комментарий слишком длинный']);

$ip = (string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
if (!rateLimit($privateDir . '/rate.json', $ip, $maxLeads, 600)) {
    respond(429, ['ok' => false, 'error' => 'Слишком много заявок подряд. Позвоните нам, пожалуйста.']);
}

$id = (string)preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($data['id'] ?? ''));
if ($id === '') $id = bin2hex(random_bytes(4));
$id = substr($id, 0, 24);

$record = [
    'id' => $id,
    'received_at' => date('c'),
    'ip' => $ip,
    'name' => $name,
    'contact' => $contact,
    'comment' => $comment,
    'city' => $city,
    'region' => $region,
    'kind' => $kind,
    'items' => $items,
    'estimate' => $estimate,
];
$saved = @file_put_contents($privateDir . '/leads.jsonl', json_encode($record, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);

$kinds = ['general' => 'Общая заявка', 'design' => 'Заявка на проект', 'mounting' => 'Заявка на монтаж', 'estimate' => 'Расчёт сметы'];
$lines = [];
$lines[] = '🟢 <b>' . esc($kinds[$kind] ?? 'Заявка') . ' · GSETUP</b>';
$lines[] = '<b>Имя:</b> ' . esc($name);
$lines[] = '<b>Контакт:</b> ' . esc($contact);
if ($city !== '') {
    $lines[] = '<b>Город:</b> ' . esc($region !== '' && $region !== $city ? $city . ' (' . $region . ')' : $city);
}
if ($estimate !== null) {
    $area = $estimate['area'] ?? null;
    if (is_numeric($area)) $lines[] = '<b>Площадь:</b> ' . esc((string)$area) . ' м²';
    $totals = is_array($estimate['totals'] ?? null) ? $estimate['totals'] : [];
    if (isset($totals['knownTotal']) && is_numeric($totals['knownTotal'])) {
        $lines[] = '<b>Предварительно:</b> от ' . number_format((float)$totals['knownTotal'], 0, ',', ' ') . ' ₽';
    }
}
if ($items) {
    $lines[] = '<b>Позиции (' . count($items) . '):</b>';
    foreach (array_slice($items, 0, 25) as $item) {
        if (!is_array($item)) continue;
        $qty = $item['quantity'] ?? null;
        $lines[] = '• ' . esc((string)($item['name'] ?? '')) . (is_numeric($qty) ? ' × ' . esc((string)$qty) : '');
    }
}
if ($comment !== '') $lines[] = '<b>Комментарий:</b> ' . esc(cut($comment, 700));
$lines[] = '<i>' . date('d.m.Y H:i') . ' · id ' . esc($id) . '</i>';
$text = cut(implode("\n", $lines), 3900);

if ($token === '' || $chatId === '') {
    respond(500, ['ok' => false, 'error' => 'Доставка заявок не настроена. Позвоните нам, пожалуйста.']);
}

$send = telegramRequest($token, 'sendMessage', ['chat_id' => $chatId, 'text' => $text, 'parse_mode' => 'HTML']);
if (!$send['ok'] && stripos($send['error'], 'parse') !== false) {
    $send = telegramRequest($token, 'sendMessage', ['chat_id' => $chatId, 'text' => strip_tags($text)]);
}

if ($saved === false && !$send['ok']) {
    respond(500, ['ok' => false, 'error' => 'Не удалось сохранить заявку. Позвоните нам, пожалуйста.']);
}
respond(200, ['ok' => true, 'delivered' => $send['ok'], 'id' => $id]);
