<?php
$e = examen_admin($pdo, champ('examen_id'), exiger('admin'));
$e['questions'] = questions($pdo, $e['id'], true);
$e['modifiable'] = $e['statut'] === 'brouillon' && !lire($pdo, 'SELECT COUNT(*) FROM sessions_examen WHERE examen_id = ?', [$e['id']])->fetchColumn();
repondre($e);
