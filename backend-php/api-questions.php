<?php
/**
 * AzmoonNegar PHP Backend Endpoint v0.2.7
 * ذخیره و خواندن سوالات ویرایشگر آزمون‌نگار در MySQL (PDO)
 */
header('Content-Type: application/json; charset=utf-8');

$dsn = 'mysql:host=127.0.0.1;dbname=azmoon_db;charset=utf8mb4';
$user = 'root';
$pass = '';

try {
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);

    // ایجاد خودکار جدول سوالات در اولین اجرا
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS exam_questions (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            subject VARCHAR(60) DEFAULT 'general',
            question_type VARCHAR(60) DEFAULT 'descriptive',
            score DECIMAL(5,2) DEFAULT 2.00,
            answer_lines INT DEFAULT 2,
            body_html LONGTEXT NOT NULL,
            answer_html LONGTEXT NULL,
            editor_version VARCHAR(20) DEFAULT '0.2.7',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ");

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data || empty($data['body_html'])) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'body_html is required']);
            exit;
        }
        $stmt = $pdo->prepare(
            'INSERT INTO exam_questions (title, subject, question_type, score, answer_lines, body_html, answer_html)
             VALUES (:title, :subject, :type, :score, :lines, :body, :answer)'
        );
        $stmt->execute([
            ':title'   => $data['title'] ?? 'سوال بدون عنوان',
            ':subject' => $data['subject'] ?? 'general',
            ':type'    => $data['type'] ?? 'descriptive',
            ':score'   => (float)($data['score'] ?? 2),
            ':lines'   => (int)($data['answer_lines'] ?? 2),
            ':body'    => $data['body_html'],
            ':answer'  => $data['answer_html'] ?? '',
        ]);
        echo json_encode(['ok' => true, 'id' => $pdo->lastInsertId(), 'version' => '0.2.7']);
        exit;
    }

    // GET: دریافت فهرست سوالات
    $rows = $pdo->query('SELECT * FROM exam_questions ORDER BY id DESC LIMIT 100')->fetchAll();
    echo json_encode(['ok' => true, 'version' => '0.2.7', 'questions' => $rows]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
