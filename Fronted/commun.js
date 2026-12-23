// Outils partagés par toutes les interfaces.
const PAGES = {
  connexion: "../Interface connexion/index.html",
  etudiant: "../Interface etudiant/index.html",
  examen: "../Interface examen/index.html",
  resultat: "../Interface resultat/index.html",
  admin: "../Interface d'administrateur/index.html",
};
const aller = (page, parametres = "") => { location.href = encodeURI(PAGES[page]) + parametres; };
const parametre = nom => new URLSearchParams(location.search).get(nom);

// Appel de l'API. Sans données : lecture. Avec données : envoi. Une session expirée renvoie à la connexion.
async function api(action, donnees = null, lecture = {}) {
  const options = donnees ? { method: "POST", headers: { "X-ExamSecure": "1" }, keepalive: action === "log-anomaly",
    body: new URLSearchParams(donnees) } : {};
  const reponse = await fetch("../../Backend/index.php?" + new URLSearchParams({ action, ...lecture }), options);
  const resultat = await reponse.json();
  if (reponse.status === 401 && action !== "login") { aller("connexion"); return new Promise(() => {}); }
  if (!reponse.ok) throw Object.assign(new Error(resultat.error || "Erreur du serveur"), { code: reponse.status, donnees: resultat });
  return resultat;
}

// Crée un élément. Les textes passent par textContent : aucune saisie ne peut injecter de HTML.
function creer(balise, attributs = {}, ...enfants) {
  const el = document.createElement(balise);
  for (const [cle, valeur] of Object.entries(attributs)) {
    if (cle.startsWith("on")) el.addEventListener(cle.slice(2), valeur);
    else if (valeur === true) el.setAttribute(cle, "");
    else if (valeur !== false && valeur != null) el.setAttribute(cle, valeur);
  }
  el.append(...enfants.filter(e => e != null && e !== false));
  return el;
}

async function deconnecter() {
  await api("logout", {});
  aller("connexion");
}

// Analyse du visage avec face-api, entièrement dans le navigateur : aucune image n'est envoyée.
const Visage = (() => {
  const SOURCE = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/";
  const SEUIL = 0.55; // au-delà de cette distance, ce n'est pas la même personne
  let pret = null;
  function charger() {
    pret ??= new Promise((ok, echec) => {
      document.head.append(creer("script", { src: SOURCE + "dist/face-api.js", onload: ok, onerror: () => echec(new Error("Analyse du visage indisponible, vérifiez votre connexion internet")) }));
    }).then(() => Promise.all(["tinyFaceDetector", "faceLandmark68Net", "faceRecognitionNet"].map(r => faceapi.nets[r].loadFromUri(SOURCE + "model/"))));
    pret.catch(() => { pret = null; });
    return pret;
  }
  async function analyser(source) {
    await charger();
    const visages = await faceapi.detectAllFaces(source, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 })).withFaceLandmarks().withFaceDescriptors();
    return visages.map(v => Array.from(v.descriptor));
  }
  return { charger, analyser, memePersonne: (a, b) => faceapi.euclideanDistance(a, b) < SEUIL };
})();
