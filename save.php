<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Faqat POST so\'rovi qabul qilinadi']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);

if (!is_array($data) || empty($data['prize'])) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Yaroqsiz ma\'lumot']);
    exit;
}

$file = __DIR__ . '/winners.json';
if (!file_exists($file)) {
    file_put_contents($file, "[]\n", LOCK_EX);
}

$fp = fopen($file, 'c+');
if (!$fp) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Faylni ochib bo\'lmadi']);
    exit;
}

flock($fp, LOCK_EX);
$content = stream_get_contents($fp);
$winners = json_decode($content ?: '[]', true);
if (!is_array($winners)) {
    $winners = [];
}

$entry = [
    'id' => uniqid('win_', true),
    'prize' => (string) $data['prize'],
    'all_prizes' => isset($data['all_prizes']) && is_array($data['all_prizes']) ? $data['all_prizes'] : [],
    'phone' => isset($data['phone']) ? (string) $data['phone'] : '930062409',
    'user' => isset($data['user']) && is_array($data['user']) ? $data['user'] : null,
    'created_at' => date('Y-m-d H:i:s'),
];

$winners[] = $entry;

ftruncate($fp, 0);
rewind($fp);
fwrite($fp, json_encode($winners, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . "\n");
fflush($fp);
flock($fp, LOCK_UN);
fclose($fp);

// Ixtiyoriy: agar BOT_TOKEN va ADMIN_CHAT_ID muhit o'zgaruvchilari berilgan bo'lsa, Telegram'ga ham yuboradi
$botToken = getenv('BOT_TOKEN');
$chatId = getenv('ADMIN_CHAT_ID');
if ($botToken && $chatId) {
    $userName = $entry['user']['first_name'] ?? 'Noma\'lum';
    $username = !empty($entry['user']['username']) ? '@' . $entry['user']['username'] : '';
    $text = "🎉 Yangi g'olib!\n🎁 Sovg'a: {$entry['prize']}\n👤 Foydalanuvchi: {$userName} {$username}\n📞 Aloqa: {$entry['phone']}\n🕒 Vaqt: {$entry['created_at']}";
    $url = "https://api.telegram.org/bot{$botToken}/sendMessage";
    @file_get_contents($url . '?' . http_build_query([
        'chat_id' => $chatId,
        'text' => $text,
    ]));
}

echo json_encode(['ok' => true, 'saved' => $entry], JSON_UNESCAPED_UNICODE);
