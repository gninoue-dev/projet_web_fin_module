<?php
$s = copie($pdo, champ('session_id'));
if (!$s || $s['etudiant_id'] != exiger('etudiant')) erreur('Copie introuvable', 404);
rendre_copie($pdo, $s['id']);
repondre(['success' => true]);
