<?php
/* Ce code permet de commencer un examen ou de le reprendre.
   La base refuse une deuxième copie du même étudiant, du coup personne ne peut recommencer. */
$moi = exiger('etudiant');
$examen_id = (int) champ('examen_id');
$etudiant = lire($pdo, 'SELECT filiere, empreinte_faciale FROM etudiants WHERE id = ?', [$moi])->fetch();
$examen = lire($pdo, "SELECT id, titre FROM examens WHERE id = ? AND statut = 'publie' AND (filiere IS NULL OR filiere = ?)", [$examen_id, $etudiant['filiere']])->fetch();
if (!$examen) erreur('Examen indisponible', 404);
lire($pdo, 'INSERT IGNORE INTO sessions_examen (etudiant_id, examen_id, date_debut) VALUES (?, ?, NOW())', [$moi, $examen_id]);
$s = copie($pdo, lire($pdo, 'SELECT id FROM sessions_examen WHERE etudiant_id = ? AND examen_id = ?', [$moi, $examen_id])->fetchColumn());
if ($s['statut'] === 'active' && $s['restant'] <= 0) {
    rendre_copie($pdo, $s['id']);
    $s['statut'] = 'rendue';
}
if ($s['statut'] !== 'active') repondre(['error' => 'Copie déjà rendue', 'session_id' => $s['id']], 409);
repondre([
    'success' => true, 'session_id' => $s['id'], 'titre' => $s['titre'], 'restant' => (int) $s['restant'],
    'empreinte' => json_decode($etudiant['empreinte_faciale'] ?? ''),
    'questions' => questions($pdo, $examen_id, false),
    'reponses' => lire($pdo, 'SELECT question_id, option_id, texte FROM reponses WHERE session_id = ?', [$s['id']])->fetchAll(),
]);
