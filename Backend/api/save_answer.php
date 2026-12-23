<?php
$s = copie_ouverte($pdo, exiger('etudiant'));
$question_id = (int) champ('question_id');
$type = lire($pdo, 'SELECT type FROM questions WHERE id = ? AND examen_id = ?', [$question_id, $s['examen_id']])->fetchColumn();
if (!$type) erreur('Question inconnue', 422);
$option_id = $texte = null;
if ($type === 'qcm') {
    $option_id = (int) champ('option_id');
    if (!lire($pdo, 'SELECT 1 FROM options_qcm WHERE id = ? AND question_id = ?', [$option_id, $question_id])->fetchColumn()) erreur('Réponse inconnue', 422);
} else {
    $texte = mb_substr(champ('texte'), 0, 10000);
}
lire($pdo, 'INSERT INTO reponses (session_id, question_id, option_id, texte) VALUES (?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE option_id = VALUES(option_id), texte = VALUES(texte)', [$s['id'], $question_id, $option_id, $texte]);
repondre(['success' => true]);
