<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, GET");

$logFile = 'server_logs.json';

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';

// Очищення
if ($method === 'POST' && $action === 'clear') {
    file_put_contents($logFile, json_encode([])); // Пишемо пустий масив []
    echo json_encode(["status" => "cleared"]);
    exit;
}

// Читання
if ($method === 'GET') {
    if (file_exists($logFile)) {
        readfile($logFile); // Просто віддаємо файл як є
    } else {
        echo json_encode([]);
    }
    exit;
}

// Запис
if ($method === 'POST') {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);

    if ($data) {
        // Час сервера
        $microtime = microtime(true);
        $seconds = floor($microtime);
        $milliseconds = round(($microtime - $seconds) * 1000);
        $data['server_time'] = date("H:i:s", $seconds) . sprintf(".%03d", $milliseconds);

        
        // Читаємо поточний файл
        $currentData = [];
        if (file_exists($logFile)) {
            $fileContent = file_get_contents($logFile);
            $decoded = json_decode($fileContent, true);
            if (is_array($decoded)) {
                $currentData = $decoded;
            }
        }

        // Додаємо новий елемент
        $currentData[] = $data;

        // Зберігаємо весь масив назад
        file_put_contents($logFile, json_encode($currentData, JSON_PRETTY_PRINT));

        echo json_encode(["status" => "ok"]);
    } else {
        echo json_encode(["error" => "No data"]);
    }
    exit;
}
?>