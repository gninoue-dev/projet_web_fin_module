<?php
exiger('admin');
repondre(lire($pdo, "SELECT e.matricule, CONCAT(e.prenom, ' ', e.nom) AS nom, e.filiere, e.empreinte_faciale IS NOT NULL AS empreinte,
    (SELECT COUNT(*) FROM sessions_examen s WHERE s.etudiant_id = e.id) AS copies FROM etudiants e ORDER BY e.nom, e.prenom")->fetchAll());
