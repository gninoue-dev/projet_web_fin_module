<?php
// les points des réponses écrites, jamais plus que le barème
$moi = exiger('admin');
$s = copie($pdo, champ('session_id'));
if (!$s || $s['administrateur_id'] != $moi) erreur('Copie introuvable', 404);
if ($s['statut'] === 'active') erreur('Copie pas encore rendue', 409);
$points = (array) ($_POST['points'] ?? []);
foreach (questions($pdo, $s['examen_id'], false) as $q) {
    $p = $points[$q['id']] ?? '';
    if ($q['type'] === 'texte' && is_numeric($p))
        lire($pdo, 'INSERT INTO reponses (session_id, question_id, points) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE points = VALUES(points)',
            [$s['id'], $q['id'], max(0, min((int) $q['points'], (int) $p))]);
}
calculer_note($pdo, $s['id']);
repondre(['success' => true]);
