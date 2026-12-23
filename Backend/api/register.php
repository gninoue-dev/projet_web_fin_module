<?php
$d = [];
foreach (['matricule', 'nom', 'prenom', 'age', 'filiere', 'sexe', 'empreinte_faciale'] as $c) $d[$c] = champ($c);
$mdp = is_string($_POST['mdp'] ?? null) ? $_POST['mdp'] : '';
if (in_array('', $d, true) || $mdp === '') erreur('Données manquantes');
if (!preg_match('/^ETU\d{4}-\d{3,10}$/', $d['matricule'])) erreur('Matricule invalide');
if (max(mb_strlen($d['nom']), mb_strlen($d['prenom']), mb_strlen($d['filiere'])) > 100) erreur('Un champ est trop long');
if (!ctype_digit($d['age']) || $d['age'] < 16 || $d['age'] > 99) erreur('Âge invalide');
if (!in_array($d['sexe'], ['Masculin', 'Féminin', 'Autre'], true)) erreur('Sexe invalide');
if (strlen($mdp) < 8) erreur('Le mot de passe doit avoir au moins 8 caractères');
$empreinte = empreinte_valide($d['empreinte_faciale']) ?? erreur('Empreinte du visage invalide');

$q = lire($pdo, 'INSERT IGNORE INTO etudiants (matricule, nom, prenom, age, filiere, sexe, empreinte_faciale, mdp_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [$d['matricule'], $d['nom'], $d['prenom'], $d['age'], $d['filiere'], $d['sexe'], $empreinte, password_hash($mdp, PASSWORD_BCRYPT)]);
if (!$q->rowCount()) erreur('Ce matricule est déjà inscrit', 409);
repondre(['success' => true]);
