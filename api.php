<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$storageDir = __DIR__ . '/storage';
$uploadsDir = $storageDir . '/uploads';
$dbFile = $storageDir . '/iuditec_db.json';

if (!is_dir($storageDir)) {
    @mkdir($storageDir, 0775, true);
}
if (!is_dir($uploadsDir)) {
    @mkdir($uploadsDir, 0775, true);
}

$defaultDb = [
    'cursos' => [],
    'alumnos' => [],
    'contenidos' => []
];

function readDatabase($dbFile, $defaultDb) {
    if (!file_exists($dbFile)) {
        file_put_contents($dbFile, json_encode($defaultDb, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
        return $defaultDb;
    }
    $raw = file_get_contents($dbFile);
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        return $defaultDb;
    }
    return [
        'cursos' => isset($data['cursos']) && is_array($data['cursos']) ? $data['cursos'] : [],
        'alumnos' => isset($data['alumnos']) && is_array($data['alumnos']) ? $data['alumnos'] : [],
        'contenidos' => isset($data['contenidos']) && is_array($data['contenidos']) ? $data['contenidos'] : []
    ];
}

function writeDatabase($dbFile, $data) {
    $clean = [
        'cursos' => isset($data['cursos']) && is_array($data['cursos']) ? $data['cursos'] : [],
        'alumnos' => isset($data['alumnos']) && is_array($data['alumnos']) ? $data['alumnos'] : [],
        'contenidos' => isset($data['contenidos']) && is_array($data['contenidos']) ? $data['contenidos'] : []
    ];
    file_put_contents($dbFile, json_encode($clean, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
    return $clean;
}

$action = $_GET['action'] ?? '';
$uri = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
if ($action === '') {
    if (preg_match('#/api/upload$#', $uri)) {
        $action = 'upload';
    } elseif (preg_match('#/api/db$#', $uri)) {
        $action = 'db';
    }
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($action === 'db') {
    if ($method === 'GET') {
        echo json_encode(readDatabase($dbFile, $defaultDb), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'POST') {
        $body = file_get_contents('php://input');
        $incoming = json_decode($body, true);
        if (!is_array($incoming)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'JSON inválido']);
            exit;
        }
        $saved = writeDatabase($dbFile, $incoming);
        echo json_encode(['ok' => true, 'db' => $saved], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'DELETE') {
        $saved = writeDatabase($dbFile, $defaultDb);
        echo json_encode(['ok' => true, 'db' => $saved], JSON_UNESCAPED_UNICODE);
        exit;
    }

    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Método no permitido']);
    exit;
}

if ($action === 'upload') {
    if ($method !== 'POST') {
        http_response_code(405);
        echo json_encode(['ok' => false, 'error' => 'Método no permitido']);
        exit;
    }

    $rawHeaderName = $_SERVER['HTTP_X_FILE_NAME'] ?? 'archivo.bin';
    $decodedName = urldecode($rawHeaderName);
    $ext = strtolower(pathinfo($decodedName, PATHINFO_EXTENSION));
    $allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'mp4', 'webm', 'ogg', 'pdf'];
    if (!in_array($ext, $allowedExt, true)) {
        $ext = 'bin';
    }

    $safeBase = preg_replace('/[^a-zA-Z0-9_-]/', '_', pathinfo($decodedName, PATHINFO_FILENAME));
    if ($safeBase === '') {
        $safeBase = 'file';
    }
    $finalName = date('Ymd_His') . '_' . substr(md5(uniqid((string)mt_rand(), true)), 0, 6) . '_' . $safeBase . '.' . $ext;
    $targetPath = $uploadsDir . '/' . $finalName;

    $rawBytes = file_get_contents('php://input');
    if ($rawBytes === false || strlen($rawBytes) === 0) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Archivo vacío']);
        exit;
    }

    if (file_put_contents($targetPath, $rawBytes, LOCK_EX) === false) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'No se pudo guardar el archivo en el servidor']);
        exit;
    }

    echo json_encode([
        'ok' => true,
        'url' => 'storage/uploads/' . $finalName
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

http_response_code(404);
echo json_encode(['ok' => false, 'error' => 'Endpoint no encontrado']);
