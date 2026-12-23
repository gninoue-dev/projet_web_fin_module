# ExamSecure

Plateforme d'examens en ligne surveillés. Projet web de fin de module, Licence 2, réalisé en équipe.

- **Isaac1752** : conception et réalisation des pages (dossier `Fronted`).
- **Gninoue** : API PHP, base de données, liaison des pages avec le serveur et surveillance.

## Ce que fait le site

**Étudiant** : inscription avec empreinte du visage, liste des examens de sa filière, examen chronométré avec enregistrement automatique, copie et note.

**Administrateur** : création d'examens (QCM et réponses écrites), ouverture par filière, surveillance en direct, correction, résultats, liste des étudiants.

**Surveillance** : visage absent, inconnu ou plusieurs visages, caméra coupée, changement de fenêtre, sortie du plein écran, copier-coller, clic droit, raccourcis du navigateur.

## Installer

1. Copier le dossier dans `htdocs` (XAMPP) et démarrer Apache et MySQL.
2. Importer `Backend/examens_db.sql` avec phpMyAdmin.
3. Ouvrir `http://localhost/projet_web_fin_module/Fronted/`.

| Compte de démonstration | Identifiant | Mot de passe |
|---|---|---|
| Administrateur | `admin@examsecure.test` | `admin1234` |
| Étudiant | `ETU2026-001` | `etudiant1234` |

Ces deux comptes sont à supprimer avant une vraie mise en ligne. La caméra demande `localhost` ou HTTPS, et l'analyse du visage une connexion internet (elle charge [face-api](https://github.com/vladmandic/face-api)).

Pour une autre base : variables `EXAMSECURE_DB_HOST`, `EXAMSECURE_DB_NAME`, `EXAMSECURE_DB_USER`, `EXAMSECURE_DB_PASS`.

## Sécurité

- Le temps, la note et les droits sont vérifiés par le serveur. Les bonnes réponses ne sont jamais envoyées pendant l'examen.
- Une seule copie par étudiant et par examen, rendue automatiquement à la fin du temps.
- Mots de passe hachés, requêtes préparées, protection contre les requêtes venues d'un autre site.
- Le visage est analysé dans le navigateur. Seuls 128 nombres sont gardés, jamais de photo, et l'étudiant peut les effacer.

**Limites** : l'analyse du visage peut se tromper et ne détecte pas une photo tenue devant la caméra. Les anomalies sont des indices à vérifier par une personne, pas des preuves.

## Tester

Sur une base fraîchement importée, `python3 tests/parcours.py http://localhost/projet_web_fin_module/` joue un examen complet (48 vérifications, environ 80 secondes).
