<?php
// Les règles des examens : qui a le droit, le temps, les réponses, les notes et les alertes.

// pour chaque alerte : son texte et sa gravité. Le navigateur envoie juste le type, comme ça il ne peut pas tricher sur le reste
const ANOMALIES = [
    'fenetre'           => ["A quitté la fenêtre d'examen", 'moyenne'],
    'plein_ecran'       => ['Est sorti du plein écran', 'moyenne'],
    'clic_droit'        => ['A essayé le clic droit', 'faible'],
    'copier_coller'     => ['A essayé de copier ou coller', 'moyenne'],
    'outils'            => ["A essayé d'ouvrir les outils du navigateur", 'moyenne'],
    'camera'            => ['Caméra coupée ou refusée', 'forte'],
    'visage_absent'     => ['Aucun visage devant la caméra', 'moyenne'],
    'plusieurs_visages' => ['Plusieurs visages devant la caméra', 'forte'],
    'visage_inconnu'    => ["Le visage ne correspond pas à l'inscription", 'forte'],
];
const MARGE_ENVOI = 15; // on laisse quelques secondes après la fin, au cas où la connexion est lente

function exiger($role) {
    if (($_SESSION['role'] ?? '') !== $role) erreur('Connexion requise', 401);
    return $_SESSION['id'];
}
function lire($pdo, $sql, $parametres = []) {
    $q = $pdo->prepare($sql);
    $q->execute($parametres);
    return $q;
}
// l'empreinte du visage c'est exactement 128 nombres, sinon on refuse
function empreinte_valide($json) {
    $e = json_decode($json, true);
    if (!is_array($e) || count($e) !== 128 || array_filter($e, fn($n) => !is_int($n) && !is_float($n))) return null;
    return json_encode(array_map(fn($n) => round($n, 5), array_values($e)));
}
function examen_admin($pdo, $examen_id, $admin_id) {
    return lire($pdo, 'SELECT * FROM examens WHERE id = ? AND administrateur_id = ?', [(int) $examen_id, $admin_id])->fetch()
        ?: erreur('Examen introuvable', 404);
}
function questions($pdo, $examen_id, $avec_corrige) {
    $questions = lire($pdo, 'SELECT id, type, enonce, points FROM questions WHERE examen_id = ? ORDER BY ordre, id', [$examen_id])->fetchAll();
    foreach ($questions as &$q)
        $q['options'] = lire($pdo, 'SELECT id, texte' . ($avec_corrige ? ', est_correcte' : '') . ' FROM options_qcm WHERE question_id = ? ORDER BY id', [$q['id']])->fetchAll();
    return $questions;
}
// le temps restant est calculé par la base, jamais par le navigateur, sinon l'étudiant pourrait changer son heure
function copie($pdo, $session_id) {
    return lire($pdo, "SELECT s.*, e.titre, e.administrateur_id, e.statut AS statut_examen,
        e.duree * 60 - TIMESTAMPDIFF(SECOND, s.date_debut, NOW()) AS restant
        FROM sessions_examen s JOIN examens e ON e.id = s.examen_id WHERE s.id = ?", [(int) $session_id])->fetch();
}
// la copie que l'étudiant est en train de faire
function copie_ouverte($pdo, $etudiant_id) {
    $s = copie($pdo, champ('session_id'));
    if (!$s || $s['etudiant_id'] != $etudiant_id) erreur('Copie introuvable', 404);
    if ($s['statut'] !== 'active' || $s['restant'] <= -MARGE_ENVOI || $s['statut_examen'] !== 'publie') erreur('Copie fermée', 409);
    return $s;
}
// la note sur 20. La copie est corrigée quand toutes les réponses écrites ont leurs points
function calculer_note($pdo, $session_id) {
    $n = lire($pdo, "SELECT SUM(q.points) AS total, SUM(COALESCE(r.points, 0)) AS obtenus,
        SUM(q.type = 'texte' AND r.points IS NULL AND COALESCE(TRIM(r.texte), '') <> '') AS a_corriger
        FROM sessions_examen s JOIN questions q ON q.examen_id = s.examen_id
        LEFT JOIN reponses r ON r.question_id = q.id AND r.session_id = s.id WHERE s.id = ?", [$session_id])->fetch();
    lire($pdo, 'UPDATE sessions_examen SET note = ?, statut = ? WHERE id = ?',
        [$n['total'] > 0 ? round($n['obtenus'] / $n['total'] * 20, 2) : 0, $n['a_corriger'] > 0 ? 'rendue' : 'corrigee', $session_id]);
}
function rendre_copie($pdo, $session_id) {
    $q = lire($pdo, "UPDATE sessions_examen SET statut = 'rendue', date_fin = NOW() WHERE id = ? AND statut = 'active'", [$session_id]);
    if (!$q->rowCount()) return; // elle est déjà rendue
    lire($pdo, "UPDATE reponses r JOIN questions q ON q.id = r.question_id LEFT JOIN options_qcm o ON o.id = r.option_id
        SET r.points = IF(o.est_correcte = 1, q.points, 0) WHERE r.session_id = ? AND q.type = 'qcm'", [$session_id]);
    calculer_note($pdo, $session_id);
}
// rend les copies dont le temps est fini, même si l'étudiant a fermé la page
function rendre_copies_expirees($pdo) {
    $ids = lire($pdo, "SELECT s.id FROM sessions_examen s JOIN examens e ON e.id = s.examen_id WHERE s.statut = 'active'
        AND (e.statut = 'termine' OR TIMESTAMPDIFF(SECOND, s.date_debut, NOW()) > e.duree * 60 + ?)", [MARGE_ENVOI])->fetchAll(PDO::FETCH_COLUMN);
    foreach ($ids as $id) rendre_copie($pdo, $id);
}
