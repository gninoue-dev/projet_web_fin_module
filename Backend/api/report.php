<?php
// Copie rendue : l'étudiant voit la sienne, l'administrateur celles de ses examens
$s = copie($pdo, champ('session_id'));
$admin = ($_SESSION['role'] ?? '') === 'admin';
if (!$s || !isset($_SESSION['id']) || $s[$admin ? 'administrateur_id' : 'etudiant_id'] != $_SESSION['id']) erreur('Copie introuvable', 404);
if ($s['statut'] === 'active') erreur('Copie pas encore rendue', 409);
// Le corrigé reste caché aux étudiants tant que d'autres peuvent composer
$corrige = $admin || $s['statut_examen'] === 'termine';
$questions = questions($pdo, $s['examen_id'], $corrige);
$reponses = array_column(lire($pdo, 'SELECT question_id, option_id, texte, points FROM reponses WHERE session_id = ?', [$s['id']])->fetchAll(), null, 'question_id');
foreach ($questions as &$q) {
    $r = $reponses[$q['id']] ?? null;
    $q['reponse'] = ['option_id' => $r['option_id'] ?? null, 'texte' => $r['texte'] ?? null];
    if ($corrige) $q['obtenus'] = $r['points'] ?? (trim($r['texte'] ?? '') === '' ? 0 : null);
}
repondre([
    'etudiant' => lire($pdo, "SELECT CONCAT(prenom, ' ', nom) AS nom, matricule, filiere FROM etudiants WHERE id = ?", [$s['etudiant_id']])->fetch(),
    'titre' => $s['titre'], 'statut' => $s['statut'], 'note' => (float) $s['note'], 'corrige' => $corrige, 'questions' => $questions,
    'anomalies' => lire($pdo, 'SELECT type, anomalie, gravite, date_anomalie FROM surveillance WHERE session_id = ? ORDER BY id', [$s['id']])->fetchAll(),
]);
