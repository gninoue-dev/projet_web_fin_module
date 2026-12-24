<?php
// toutes les demandes passent ici : index.php?action=...
require 'db.php';
require 'regles.php';

$lecture = ['me', 'my-exams', 'report', 'dashboard', 'students', 'exams', 'exam-detail', 'monitor', 'copies'];
$ecriture = ['register', 'login', 'logout', 'start-exam', 'save-answer', 'log-anomaly', 'end-exam', 'delete-face',
    'create-exam', 'add-question', 'delete-question', 'exam-status', 'grade', 'password'];
$action = champ('action');

if (in_array($action, $ecriture, true)) {
    // un autre site ne peut pas ajouter cet en-tête, du coup il ne peut pas agir à la place de l'étudiant (CSRF)
    if ($_SERVER['REQUEST_METHOD'] !== 'POST' || empty($_SERVER['HTTP_X_EXAMSECURE'])) erreur('Requête refusée', 403);
} elseif (!in_array($action, $lecture, true)) {
    erreur('Action inconnue', 404);
}
require 'api/' . str_replace('-', '_', $action) . '.php';
