<?php
$e = examen_admin($pdo, champ('examen_id'), exiger('admin'));
$permis = ['brouillon' => ['publie'], 'publie' => ['brouillon', 'termine'], 'termine' => []];
$nouveau = champ('statut');
if (!in_array($nouveau, $permis[$e['statut']], true)) erreur('Changement impossible', 409);
if ($nouveau === 'publie' && !questions($pdo, $e['id'], false)) erreur('Ajoutez au moins une question avant de publier');
// si on repassait l'examen en brouillon, ça fermerait la copie d'un étudiant qui compose
if ($nouveau === 'brouillon' && lire($pdo, 'SELECT COUNT(*) FROM sessions_examen WHERE examen_id = ?', [$e['id']])->fetchColumn()) erreur('Des étudiants ont déjà commencé', 409);
lire($pdo, 'UPDATE examens SET statut = ? WHERE id = ?', [$nouveau, $e['id']]);
rendre_copies_expirees($pdo);
repondre(['success' => true]);
