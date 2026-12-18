<?php
$file = __DIR__ . '/winners.json';
$winners = [];
if (file_exists($file)) {
    $decoded = json_decode(file_get_contents($file), true);
    if (is_array($decoded)) {
        $winners = array_reverse($decoded);
    }
}
?>
<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Omad Shou — G'oliblar ro'yxati</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #0d0821;
      color: #fff;
      margin: 0;
      padding: 24px;
    }
    .wrap {
      max-width: 960px;
      margin: 0 auto;
    }
    h1 {
      color: #ffd13b;
      margin-bottom: 6px;
    }
    .sub {
      color: #b7aed4;
      margin-bottom: 20px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 12px;
      overflow: hidden;
    }
    th, td {
      padding: 12px 14px;
      text-align: left;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      font-size: 14px;
    }
    th {
      background: rgba(255, 209, 59, 0.14);
      color: #ffd13b;
    }
    .empty {
      padding: 24px;
      text-align: center;
      color: #b7aed4;
      background: rgba(255, 255, 255, 0.04);
      border-radius: 12px;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>🏆 Omad Shou — G'oliblar (<?= count($winners) ?>)</h1>
    <p class="sub">Barcha yutuqlar <code>winners.json</code> faylida saqlanmoqda.</p>

    <?php if (empty($winners)): ?>
      <div class="empty">Hozircha g'oliblar yo'q.</div>
    <?php else: ?>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Sovg'a</th>
            <th>Foydalanuvchi</th>
            <th>Telefon</th>
            <th>Vaqt</th>
          </tr>
        </thead>
        <tbody>
          <?php foreach ($winners as $i => $w): ?>
            <tr>
              <td><?= $i + 1 ?></td>
              <td><strong><?= htmlspecialchars($w['prize'] ?? '') ?></strong></td>
              <td>
                <?php
                  $u = $w['user'] ?? null;
                  if ($u) {
                      $name = htmlspecialchars($u['first_name'] ?? 'Foydalanuvchi');
                      $uname = !empty($u['username']) ? ' (@' . htmlspecialchars($u['username']) . ')' : '';
                      echo $name . $uname;
                  } else {
                      echo 'Brauzer foydalanuvchisi';
                  }
                ?>
              </td>
              <td><?= htmlspecialchars($w['phone'] ?? '') ?></td>
              <td><?= htmlspecialchars($w['created_at'] ?? '') ?></td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    <?php endif; ?>
  </div>
</body>
</html>
