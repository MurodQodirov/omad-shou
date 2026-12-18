<?php
// @omadshowuzbot uchun oddiy PHP webhook kodi
$botToken = getenv('BOT_TOKEN') ?: 'BU_YERGA_BOT_TOKEN_YOZING';
$webAppUrl = getenv('WEBAPP_URL') ?: 'https://SIZNING-SAYT-MANZILINGIZ';

$update = json_decode(file_get_contents('php://input'), true);
if (!$update || empty($update['message'])) {
    exit('OK');
}

$message = $update['message'];
$chatId = $message['chat']['id'];

function sendTelegram($token, $method, $params) {
    $ch = curl_init("https://api.telegram.org/bot{$token}/{$method}");
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($params));
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
    $res = curl_exec($ch);
    curl_close($ch);
    return $res;
}

if (!empty($message['web_app_data']['data'])) {
    $data = json_decode($message['web_app_data']['data'], true);
    $prize = $data['prize'] ?? 'Sovg\'a';
    $phone = $data['phone'] ?? '930062409';
    sendTelegram($botToken, 'sendMessage', [
        'chat_id' => $chatId,
        'text' => "🎉 Tabriklaymiz!\nSiz yutib oldingiz: {$prize}\n\nSovg'ani olish uchun qo'ng'iroq qiling: {$phone}"
    ]);
    exit('OK');
}

if (($message['text'] ?? '') === '/start') {
    sendTelegram($botToken, 'sendMessage', [
        'chat_id' => $chatId,
        'text' => "🎰 Omad Shou o'yiniga xush kelibsiz!\nBarabanni aylantirish uchun quyidagi tugmani bosing:",
        'reply_markup' => [
            'keyboard' => [[
                ['text' => "🎰 O'yinni boshlash", 'web_app' => ['url' => $webAppUrl]]
            ]],
            'resize_keyboard' => true
        ]
    ]);
}
