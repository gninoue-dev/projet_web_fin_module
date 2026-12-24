<?php
// les examens ouverts pour l'étudiant et les copies qu'il a déjà rendues
$moi = exiger('etudiant');
rendre_copies_expirees($pdo);
$e = lire($pdo, 'SELECT filiere, matricule, empreinte_faciale IS NOT NULL AS empreinte FROM etudiants WHERE id = ?', [$moi])->fetch();
$examens = lire($pdo, "SELECT e.id, e.titre, e.description, e.duree, e.filiere, s.id AS session_id FROM examens e
    LEFT JOIN sessions_examen s ON s.examen_id = e.id AND s.etudiant_id = ?
    WHERE e.statut = 'publie' AND (e.filiere IS NULL OR e.filiere = ?) AND (s.id IS NULL OR s.statut = 'active') ORDER BY e.id DESC", [$moi, $e['filiere']])->fetchAll();
$copies = lire($pdo, "SELECT s.id, e.titre, s.statut, s.date_fin, IF(s.statut = 'corrigee', s.note, NULL) AS note FROM sessions_examen s
    JOIN examens e ON e.id = s.examen_id WHERE s.etudiant_id = ? AND s.statut <> 'active' ORDER BY s.date_fin DESC", [$moi])->fetchAll();
repondre(['nom' => $_SESSION['nom'], 'matricule' => $e['matricule'], 'filiere' => $e['filiere'], 'empreinte' => (bool) $e['empreinte'], 'examens' => $examens, 'copies' => $copies]);
