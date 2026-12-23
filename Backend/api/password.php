<?php
$moi = exiger('admin');
$ancien = is_string($_POST['ancien'] ?? null) ? $_POST['ancien'] : '';
$nouveau = is_string($_POST['nouveau'] ?? null) ? $_POST['nouveau'] : '';
if (!password_verify($ancien, lire($pdo, 'SELECT mdp_hash FROM administrateurs WHERE id = ?', [$moi])->fetchColumn())) erreur('Mot de passe actuel incorrect', 403);
if (strlen($nouveau) < 8) erreur('Le nouveau mot de passe doit avoir au moins 8 caractères');
lire($pdo, 'UPDATE administrateurs SET mdp_hash = ? WHERE id = ?', [password_hash($nouveau, PASSWORD_BCRYPT), $moi]);
repondre(['success' => true]);
