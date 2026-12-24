<?php
// ce que l'administrateur voit pendant que les étudiants composent
$e = examen_admin($pdo, champ('examen_id'), exiger('admin'));
rendre_copies_expirees($pdo);
repondre([
    'questions' => (int) lire($pdo, 'SELECT COUNT(*) FROM questions WHERE examen_id = ?', [$e['id']])->fetchColumn(),
    'candidats' => lire($pdo, "SELECT s.id, s.statut, CONCAT(u.prenom, ' ', u.nom) AS nom, GREATEST(0, ? * 60 - TIMESTAMPDIFF(SECOND, s.date_debut, NOW())) AS restant,
        (SELECT COUNT(*) FROM reponses r WHERE r.session_id = s.id AND (r.option_id IS NOT NULL OR TRIM(r.texte) <> '')) AS reponses,
        (SELECT COUNT(*) FROM surveillance a WHERE a.session_id = s.id) AS anomalies
        FROM sessions_examen s JOIN etudiants u ON u.id = s.etudiant_id WHERE s.examen_id = ? ORDER BY s.statut = 'active' DESC, s.date_debut DESC", [$e['duree'], $e['id']])->fetchAll(),
    'anomalies' => lire($pdo, "SELECT a.anomalie, a.gravite, DATE_FORMAT(a.date_anomalie, '%H:%i:%s') AS heure, CONCAT(u.prenom, ' ', u.nom) AS nom FROM surveillance a
        JOIN sessions_examen s ON s.id = a.session_id JOIN etudiants u ON u.id = s.etudiant_id WHERE s.examen_id = ? ORDER BY a.id DESC LIMIT 50", [$e['id']])->fetchAll(),
]);
