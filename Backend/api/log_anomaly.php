<?php
$s = copie_ouverte($pdo, exiger('etudiant'));
$type = champ('type');
if (!isset(ANOMALIES[$type])) erreur('Anomalie inconnue', 422);
// la même alerte ne compte pas deux fois en 5 secondes
if (!lire($pdo, 'SELECT 1 FROM surveillance WHERE session_id = ? AND type = ? AND date_anomalie > NOW() - INTERVAL 5 SECOND LIMIT 1', [$s['id'], $type])->fetchColumn())
    lire($pdo, 'INSERT INTO surveillance (session_id, type, anomalie, gravite) VALUES (?, ?, ?, ?)', [$s['id'], $type, ...ANOMALIES[$type]]);
repondre(['success' => true]);
