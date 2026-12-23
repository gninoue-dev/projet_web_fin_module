<?php
$e = examen_admin($pdo, champ('examen_id'), exiger('admin'));
rendre_copies_expirees($pdo);
repondre(['titre' => $e['titre'], 'copies' => lire($pdo, "SELECT s.id, s.statut, s.note, u.matricule, CONCAT(u.prenom, ' ', u.nom) AS nom,
    (SELECT COUNT(*) FROM surveillance a WHERE a.session_id = s.id) AS anomalies FROM sessions_examen s JOIN etudiants u ON u.id = s.etudiant_id
    WHERE s.examen_id = ? ORDER BY u.nom, u.prenom", [$e['id']])->fetchAll()]);
