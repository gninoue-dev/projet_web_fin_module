<?php
// Une seule page de connexion : email pour l'administrateur, matricule pour l'étudiant
$identifiant = champ('identifiant');
$mdp = is_string($_POST['mdp'] ?? null) ? $_POST['mdp'] : '';
if (!$identifiant || !$mdp) erreur('Remplissez les deux champs');
$admin = str_contains($identifiant, '@');
$compte = lire($pdo, $admin ? 'SELECT id, nom, mdp_hash FROM administrateurs WHERE email = ?'
    : "SELECT id, CONCAT(prenom, ' ', nom) AS nom, mdp_hash FROM etudiants WHERE matricule = ?", [$identifiant])->fetch();
if (!$compte || !password_verify($mdp, $compte['mdp_hash'])) erreur('Identifiant ou mot de passe incorrect', 401);
session_regenerate_id(true);
$_SESSION = ['id' => $compte['id'], 'nom' => $compte['nom'], 'role' => $admin ? 'admin' : 'etudiant'];
repondre(['success' => true, 'role' => $_SESSION['role']]);
