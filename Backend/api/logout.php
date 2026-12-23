<?php
$_SESSION = [];
session_destroy();
repondre(['success' => true]);
