<?php
$moi = exiger('admin');
if (champ('titre') === '' || mb_strlen(champ('titre')) > 200) erreur('Donnez un titre de 200 caractères au plus');
$duree = (int) champ('duree');
if ($duree < 1 || $duree > 480) erreur('La durée va de 1 à 480 minutes');
lire($pdo, 'INSERT INTO examens (administrateur_id, titre, description, duree, filiere) VALUES (?, ?, ?, ?, ?)',
    [$moi, champ('titre'), champ('description'), $duree, champ('filiere') ?: null]);
repondre(['success' => true, 'examen_id' => (int) $pdo->lastInsertId()]);
