# API ExamSecure

Appels à `index.php?action=...`, réponses en JSON. Les écritures sont en POST avec l'en-tête `X-ExamSecure: 1`. En cas d'erreur : code HTTP et `{"error": "..."}`.

| Qui | Lecture | Écriture |
|---|---|---|
| Tous | `me` | `register`, `login`, `logout` |
| Étudiant | `my-exams`, `report` | `start-exam`, `save-answer`, `log-anomaly`, `end-exam`, `delete-face` |
| Administrateur | `dashboard`, `students`, `exams`, `exam-detail`, `monitor`, `copies`, `report` | `create-exam`, `add-question`, `delete-question`, `exam-status`, `grade`, `password` |

`db.php` : connexion et session. `regles.php` : temps, notes, droits et anomalies. `api/` : un fichier par action.
