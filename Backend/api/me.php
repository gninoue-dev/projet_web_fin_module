<?php
// dit au navigateur qui est connecté
repondre(isset($_SESSION['role']) ? ['role' => $_SESSION['role'], 'nom' => $_SESSION['nom']] : ['role' => null]);
