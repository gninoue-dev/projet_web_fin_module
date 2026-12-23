<?php
$e = examen_admin($pdo, champ('examen_id'), exiger('admin'));
if ($e['statut'] !== 'brouillon' || lire($pdo, 'SELECT COUNT(*) FROM sessions_examen WHERE examen_id = ?', [$e['id']])->fetchColumn()) erreur('Examen non modifiable', 409);
$type = champ('type') === 'texte' ? 'texte' : 'qcm';
$options = array_filter(array_map(fn($o) => is_string($o) ? trim($o) : '', (array) ($_POST['options'] ?? [])), fn($o) => $o !== '');
$bonne = champ('bonne');
if (champ('enonce') === '') erreur("Écrivez l'énoncé");
if ($type === 'qcm' && count($options) < 2) erreur('Un QCM demande au moins deux réponses');
if ($type === 'qcm' && ($bonne === '' || !isset($options[(int) $bonne]))) erreur('Cochez la bonne réponse');
$pdo->beginTransaction();
$ordre = lire($pdo, 'SELECT COALESCE(MAX(ordre), 0) + 1 FROM questions WHERE examen_id = ?', [$e['id']])->fetchColumn();
lire($pdo, 'INSERT INTO questions (examen_id, type, enonce, points, ordre) VALUES (?, ?, ?, ?, ?)', [$e['id'], $type, champ('enonce'), max(1, min(100, (int) champ('points'))), $ordre]);
$id = $pdo->lastInsertId();
if ($type === 'qcm') foreach ($options as $i => $texte) lire($pdo, 'INSERT INTO options_qcm (question_id, texte, est_correcte) VALUES (?, ?, ?)', [$id, $texte, $i === (int) $bonne ? 1 : 0]);
$pdo->commit();
repondre(['success' => true]);
