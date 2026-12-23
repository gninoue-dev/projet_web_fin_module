<?php
$e = examen_admin($pdo, champ('examen_id'), exiger('admin'));
if ($e['statut'] !== 'brouillon' || lire($pdo, 'SELECT COUNT(*) FROM sessions_examen WHERE examen_id = ?', [$e['id']])->fetchColumn()) erreur('Examen non modifiable', 409);
lire($pdo, 'DELETE FROM questions WHERE id = ? AND examen_id = ?', [(int) champ('question_id'), $e['id']]);
repondre(['success' => true]);
