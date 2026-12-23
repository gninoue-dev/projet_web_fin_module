<?php
$moi = exiger('admin');
rendre_copies_expirees($pdo);
$un = fn($sql, $p = []) => (int) lire($pdo, $sql, $p)->fetchColumn();
repondre([
    'nom' => $_SESSION['nom'],
    'etudiants' => $un('SELECT COUNT(*) FROM etudiants'),
    'examens' => $un("SELECT COUNT(*) FROM examens WHERE statut = 'publie' AND administrateur_id = ?", [$moi]),
    'a_corriger' => $un("SELECT COUNT(*) FROM sessions_examen s JOIN examens e ON e.id = s.examen_id WHERE s.statut = 'rendue' AND e.administrateur_id = ?", [$moi]),
    'anomalies' => $un('SELECT COUNT(*) FROM surveillance a JOIN sessions_examen s ON s.id = a.session_id JOIN examens e ON e.id = s.examen_id WHERE e.administrateur_id = ?', [$moi]),
]);
