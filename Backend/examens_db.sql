-- ExamSecure : base de données. À importer dans MySQL ou MariaDB (crée la base examens_db).
CREATE DATABASE IF NOT EXISTS examens_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE examens_db;

CREATE TABLE administrateurs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL UNIQUE,
  nom VARCHAR(100) NOT NULL,
  mdp_hash VARCHAR(255) NOT NULL
);

CREATE TABLE etudiants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  matricule VARCHAR(30) NOT NULL UNIQUE,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  age TINYINT UNSIGNED NOT NULL,
  filiere VARCHAR(100) NOT NULL,
  sexe ENUM('Masculin','Féminin','Autre') NOT NULL,
  empreinte_faciale TEXT NULL, -- 128 nombres calculés dans le navigateur, jamais une photo
  mdp_hash VARCHAR(255) NOT NULL,
  date_inscription DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE examens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  administrateur_id INT NOT NULL,
  titre VARCHAR(200) NOT NULL,
  description TEXT,
  duree INT NOT NULL DEFAULT 60, -- minutes
  filiere VARCHAR(100) NULL, -- NULL : toutes les filières
  statut ENUM('brouillon','publie','termine') NOT NULL DEFAULT 'brouillon',
  date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (administrateur_id) REFERENCES administrateurs(id)
);

CREATE TABLE questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  examen_id INT NOT NULL,
  type ENUM('qcm','texte') NOT NULL,
  enonce TEXT NOT NULL,
  points INT NOT NULL DEFAULT 1,
  ordre INT NOT NULL,
  FOREIGN KEY (examen_id) REFERENCES examens(id) ON DELETE CASCADE
);

CREATE TABLE options_qcm (
  id INT AUTO_INCREMENT PRIMARY KEY,
  question_id INT NOT NULL,
  texte TEXT NOT NULL,
  est_correcte TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE sessions_examen (
  id INT AUTO_INCREMENT PRIMARY KEY,
  etudiant_id INT NOT NULL,
  examen_id INT NOT NULL,
  statut ENUM('active','rendue','corrigee') NOT NULL DEFAULT 'active',
  date_debut DATETIME NOT NULL,
  date_fin DATETIME NULL,
  note DECIMAL(5,2) NULL, -- sur 20
  UNIQUE KEY une_copie (etudiant_id, examen_id),
  FOREIGN KEY (etudiant_id) REFERENCES etudiants(id) ON DELETE CASCADE,
  FOREIGN KEY (examen_id) REFERENCES examens(id)
);

CREATE TABLE reponses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id INT NOT NULL,
  question_id INT NOT NULL,
  option_id INT NULL,
  texte TEXT NULL,
  points INT NULL, -- NULL : pas encore corrigée
  UNIQUE KEY une_reponse (session_id, question_id),
  FOREIGN KEY (session_id) REFERENCES sessions_examen(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id),
  FOREIGN KEY (option_id) REFERENCES options_qcm(id)
);

CREATE TABLE surveillance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id INT NOT NULL,
  type VARCHAR(40) NOT NULL,
  anomalie VARCHAR(200) NOT NULL,
  gravite ENUM('faible','moyenne','forte') NOT NULL,
  date_anomalie DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES sessions_examen(id) ON DELETE CASCADE
);

-- Comptes de démonstration, à supprimer avant une vraie mise en ligne :
--   admin@examsecure.test / admin1234      ETU2026-001 / etudiant1234
INSERT INTO administrateurs (email, nom, mdp_hash) VALUES ('admin@examsecure.test', 'Administrateur', '$2y$10$/4bmCgdI7T1XZWDXPvKGz.J0MFUiaQCRD5VUlCvR8s/8riHEvrLIa');
INSERT INTO etudiants (matricule, nom, prenom, age, filiere, sexe, mdp_hash) VALUES ('ETU2026-001', 'Koffi', 'Jean', 21, 'Informatique', 'Masculin', '$2y$10$q65GpFNTzn3rhw0hCiknQOSPSCvgfo0WSrYWWxoVo4cGX1AX93VRi');
INSERT INTO examens (administrateur_id, titre, description, duree, filiere, statut) VALUES
  (1, 'Systèmes d''exploitation', 'Contrôle de connaissances sur le rôle et le fonctionnement d''un système.', 30, NULL, 'publie');
INSERT INTO questions (examen_id, type, enonce, points, ordre) VALUES
  (1, 'texte', 'Expliquez le rôle d''un système d''exploitation dans un ordinateur.', 4, 1),
  (1, 'qcm', 'Quel composant choisit le processus qui utilise le processeur ?', 2, 2),
  (1, 'qcm', 'Que contient la table des pages ?', 2, 3);
INSERT INTO options_qcm (question_id, texte, est_correcte) VALUES
  (2, 'L''ordonnanceur', 1), (2, 'Le compilateur', 0), (2, 'Le chargeur de démarrage', 0),
  (3, 'La liste des fichiers ouverts', 0), (3, 'La correspondance entre adresses virtuelles et physiques', 1), (3, 'Les pages web en cache', 0);
