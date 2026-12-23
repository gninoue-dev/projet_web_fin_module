<?php
$moi = exiger('admin');
rendre_copies_expirees($pdo);
repondre(lire($pdo, "SELECT e.*, (SELECT COUNT(*) FROM questions q WHERE q.examen_id = e.id) AS questions, COUNT(s.id) AS copies,
    ROUND(AVG(IF(s.statut = 'active', NULL, s.note)), 2) AS moyenne FROM examens e LEFT JOIN sessions_examen s ON s.examen_id = e.id
    WHERE e.administrateur_id = ? GROUP BY e.id ORDER BY e.id DESC", [$moi])->fetchAll());
