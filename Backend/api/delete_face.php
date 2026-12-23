<?php
$moi = exiger('etudiant');
lire($pdo, 'UPDATE etudiants SET empreinte_faciale = NULL WHERE id = ?', [$moi]);
repondre(['success' => true]);
