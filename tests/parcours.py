#!/usr/bin/env python3
"""Ce code permet de tester un examen complet contre l'API, sur une base qui vient d'être importée.
Pour lancer : python3 tests/parcours.py http://localhost/projet_web_fin_module/ (environ 80 secondes)
"""
import http.cookiejar, json, random, sys, time, urllib.error, urllib.parse, urllib.request
URL = sys.argv[1].rstrip('/') + '/Backend/index.php?action='
bilan = [0, 0]
def verifier(nom, ok):
    bilan[not ok] += 1; print(('OK    ' if ok else 'ÉCHEC ') + nom)

class Client:
    def __init__(self): self.o = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def _faire(self, r):
        try: rep = self.o.open(r)
        except urllib.error.HTTPError as e: rep = e
        self.code, self.texte = rep.status, rep.read().decode()
        try: self.d = json.loads(self.texte)
        except ValueError: self.d = {}; verifier('réponse JSON valide : ' + self.texte[:150], False)
        return self.d
    def lire(self, action, **p): return self._faire(URL + action + ''.join(f'&{k}={v}' for k, v in p.items()))
    def envoyer(self, action, d=None, entete=True): return self._faire(urllib.request.Request(URL + action, urllib.parse.urlencode(d or {}).encode(), {'X-ExamSecure': '1'} if entete else {}))

admin, jean, awa, anonyme = Client(), Client(), Client(), Client()
admin.envoyer('login', {'identifiant': 'admin@examsecure.test', 'mdp': 'admin1234'}); verifier('connexion administrateur', admin.d.get('role') == 'admin')
jean.envoyer('login', {'identifiant': 'ETU2026-001', 'mdp': 'etudiant1234'}); verifier('connexion étudiant', jean.d.get('role') == 'etudiant')
anonyme.envoyer('login', {'identifiant': 'ETU2026-001', 'mdp': 'faux'}); verifier('mauvais mot de passe refusé', anonyme.code == 401)
anonyme.envoyer('login', {'identifiant': 'ETU2026-001', 'mdp': 'etudiant1234'}, entete=False); verifier('requête sans en-tête refusée', anonyme.code == 403)
verifier('actions admin interdites aux étudiants', all((jean.lire(a, examen_id=1), jean.code)[1] == 401 for a in ('dashboard', 'students', 'exams', 'exam-detail', 'monitor', 'copies')))
verifier('actions fermées aux visiteurs', all((anonyme.lire(a, session_id=1), anonyme.code)[1] in (401, 404) for a in ('my-exams', 'students', 'report')))
anonyme.lire('../db'); verifier('action inconnue refusée', anonyme.code == 404)

# l'inscription
visage = json.dumps([round(random.uniform(-.2, .2), 4) for _ in range(128)])
mat = f'ETU2026-{random.randrange(10**6, 10**7)}'
f = dict(matricule=mat, nom='<b>Bamba</b>', prenom='Awa', age=20, filiere='Droit', sexe='Féminin', mdp='motdepasse1', empreinte_faciale=visage)
for nom, change in (('photo à la place de l\'empreinte', {'empreinte_faciale': 'data:image/jpeg;base64,xx'}), ('mot de passe court', {'mdp': 'court'}), ('âge invalide', {'age': 9}), ('matricule invalide', {'matricule': 'X'})):
    anonyme.envoyer('register', {**f, **change}); verifier(nom + ' refusé', anonyme.code == 400)
anonyme.envoyer('register', f); verifier('inscription', anonyme.code == 200)
anonyme.envoyer('register', f); verifier('matricule déjà pris refusé', anonyme.code == 409)
awa.envoyer('login', {'identifiant': mat, 'mdp': 'motdepasse1'}); verifier('connexion du nouveau compte', awa.code == 200)

# on prépare l'examen
admin.envoyer('create-exam', {'titre': 'Test', 'description': '', 'duree': 1, 'filiere': ''}); ex = admin.d['examen_id']
admin.envoyer('exam-status', {'examen_id': ex, 'statut': 'publie'}); verifier('ouverture sans question refusée', admin.code == 400)
qcm = {'examen_id': ex, 'type': 'qcm', 'enonce': '2+2 ?', 'points': 2, 'options[0]': '3', 'options[1]': '4'}
admin.envoyer('add-question', qcm); verifier('QCM sans bonne réponse refusé', admin.code == 400)
admin.envoyer('add-question', {**qcm, 'bonne': 1}); admin.envoyer('add-question', {'examen_id': ex, 'type': 'texte', 'enonce': 'Expliquez', 'points': 2})
jean.envoyer('start-exam', {'examen_id': ex}); verifier('brouillon fermé aux étudiants', jean.code == 404)
admin.envoyer('exam-status', {'examen_id': ex, 'statut': 'publie'}); verifier('ouverture', admin.code == 200)
admin.envoyer('add-question', {**qcm, 'bonne': 1}); verifier('questions figées après ouverture', admin.code == 409)
admin.envoyer('create-exam', {'titre': 'Droit seulement', 'duree': 5, 'filiere': 'Droit'}); droit = admin.d['examen_id']
admin.envoyer('add-question', {'examen_id': droit, 'type': 'texte', 'enonce': 'x', 'points': 1}); admin.envoyer('exam-status', {'examen_id': droit, 'statut': 'publie'})
visible = lambda c: droit in [e['id'] for e in c.lire('my-exams')['examens']]
verifier('examen réservé à sa filière', visible(awa) and not visible(jean) and (jean.envoyer('start-exam', {'examen_id': droit}), jean.code)[1] == 404)

# les étudiants composent
a, b = jean.envoyer('start-exam', {'examen_id': ex}), awa.envoyer('start-exam', {'examen_id': ex}); debut = time.time()
q1, q2 = a['questions']; bonne = q1['options'][1]['id']; s = a['session_id']
verifier('bonne réponse absente de la page', 'est_correcte' not in jean.texte)
verifier('chrono donné par le serveur', 50 <= a['restant'] <= 60)
verifier("empreinte rendue à l'étudiant seulement", len(b['empreinte']) == 128 and a['empreinte'] is None)
admin.envoyer('exam-status', {'examen_id': ex, 'statut': 'brouillon'}); verifier('retour en brouillon refusé en cours', admin.code == 409)
rep = lambda c, **d: (c.envoyer('save-answer', d), c.code)[1]
verifier('réponse QCM enregistrée', rep(jean, session_id=s, question_id=q1['id'], option_id=bonne) == 200)
verifier('réponse écrite enregistrée', rep(jean, session_id=s, question_id=q2['id'], texte='<script>alert(1)</script>') == 200)
verifier("option d'une autre question refusée", rep(jean, session_id=s, question_id=q1['id'], option_id=1) == 422)
verifier("question d'un autre examen refusée", rep(jean, session_id=s, question_id=2, option_id=1) == 422)
verifier("copie d'un autre refusée", rep(awa, session_id=s, question_id=q1['id'], option_id=bonne) == 404)
jean.envoyer('log-anomaly', {'session_id': s, 'type': 'fenetre'}); jean.envoyer('log-anomaly', {'session_id': s, 'type': '<b>'}); verifier('anomalie inventée refusée', jean.code == 422)
m = admin.lire('monitor', examen_id=ex); verifier('surveillance en direct', len(m['candidats']) == 2 and len(m['anomalies']) == 1)
r = jean.envoyer('start-exam', {'examen_id': ex}); verifier('reprise : même copie, réponses gardées', r['session_id'] == s and len(r['reponses']) == 2)
jean.lire('report', session_id=s); verifier('résultat fermé avant la remise', jean.code == 409)

# ils rendent et on corrige
awa.envoyer('end-exam', {'session_id': s}); verifier("impossible de rendre la copie d'un autre", awa.code == 404)
jean.envoyer('end-exam', {'session_id': s}); r = jean.lire('report', session_id=s)
verifier('note provisoire 10/20', r['note'] == 10 and r['statut'] == 'rendue')
verifier('corrigé caché', not r['corrige'] and 'est_correcte' not in jean.texte and 'obtenus' not in jean.texte)
verifier('réponse après remise refusée', rep(jean, session_id=s, question_id=q1['id'], option_id=bonne) == 409)
jean.envoyer('start-exam', {'examen_id': ex}); verifier('pas de deuxième essai', jean.code == 409)
awa.lire('report', session_id=s); verifier("copie d'un autre illisible", awa.code == 404)
jean.envoyer('grade', {'session_id': s, f"points[{q2['id']}]": 2}); verifier("l'étudiant ne peut pas se noter", jean.code == 401)
admin.envoyer('grade', {'session_id': s, f"points[{q2['id']}]": 99}); r = admin.lire('report', session_id=s); verifier('correction plafonnée, 20/20', r['note'] == 20 and r['statut'] == 'corrigee')
admin.envoyer('password', {'ancien': 'faux', 'nouveau': 'nouveau1234'}); verifier('changement de mot de passe protégé', admin.code == 403)

print('Attente de la fin du temps...'); time.sleep(max(0, debut + 77 - time.time()))
verifier('réponse hors délai refusée', rep(awa, session_id=b['session_id'], question_id=q1['id'], option_id=bonne) == 409)
c = admin.lire('copies', examen_id=ex)['copies']; verifier('copie abandonnée rendue automatiquement', len(c) == 2 and all(x['statut'] != 'active' for x in c))
admin.envoyer('exam-status', {'examen_id': ex, 'statut': 'termine'}); r = jean.lire('report', session_id=s); verifier("corrigé visible après l'examen", r['corrige'] and 'est_correcte' in jean.texte)
awa.envoyer('delete-face'); verifier('empreinte effacée', awa.lire('my-exams')['empreinte'] is False)
d = admin.lire('dashboard'); verifier('tableau de bord', d['etudiants'] >= 2 and d['anomalies'] == 1)
jean.envoyer('logout'); jean.lire('my-exams'); verifier('déconnexion', jean.code == 401)
print(f'{bilan[0]} réussis, {bilan[1]} échoués'); sys.exit(bool(bilan[1]))
