<?php
// Connexion, session et réponses JSON. Réglable avec EXAMSECURE_DB_HOST, _NAME, _USER et _PASS.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function repondre($donnees, $code = 200) {
    http_response_code($code);
    exit(json_encode($donnees, JSON_UNESCAPED_UNICODE));
}
function erreur($message, $code = 400) {
    repondre(['error' => $message], $code);
}
// Champ texte envoyé par le formulaire (une liste envoyée à la place est ignorée)
function champ($nom) {
    $v = $_POST[$nom] ?? $_GET[$nom] ?? '';
    return is_string($v) ? trim($v) : '';
}

try {
    $pdo = new PDO(
        'mysql:host=' . (getenv('EXAMSECURE_DB_HOST') ?: 'localhost') . ';dbname=' . (getenv('EXAMSECURE_DB_NAME') ?: 'examens_db') . ';charset=utf8mb4',
        getenv('EXAMSECURE_DB_USER') ?: 'root', getenv('EXAMSECURE_DB_PASS') ?: '',
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false]
    );
} catch (PDOException $e) {
    error_log('ExamSecure, connexion : ' . $e->getMessage());
    erreur('Base de données inaccessible', 503);
}
set_exception_handler(function ($e) {
    error_log('ExamSecure : ' . $e->getMessage());
    erreur('Erreur du serveur', 500);
});

session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS'])]);
session_start();
