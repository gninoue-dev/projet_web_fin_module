<?php
// Qui est connecté ?
repondre(isset($_SESSION['role']) ? ['role' => $_SESSION['role'], 'nom' => $_SESSION['nom']] : ['role' => null]);
