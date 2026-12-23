const $ = id => document.getElementById(id);
const examenId = Number(parametre("examen"));
let examen = null;      // réponse de start-exam
let courante = 0;       // question affichée
let rendue = false;
const reponses = {};    // question_id -> { option_id, texte }
const aEnvoyer = new Set();

// ==========================
// DÉMARRAGE
// ==========================
(async () => {
  const infos = await api("my-exams");
  const e = infos.examens.find(x => x.id == examenId);
  if (!e) { aller("etudiant"); return; }
  if (e.session_id) { commencer(); return; } // reprise après un rechargement
  $("titre").textContent = e.titre;
  $("description").textContent = e.description || "";
  $("duree").textContent = e.duree;
  $("sansEmpreinte").hidden = infos.empreinte;
  $("consignes").hidden = false;
})().catch(err => { $("titre").textContent = err.message; });

$("commencer").addEventListener("click", () => {
  document.documentElement.requestFullscreen?.().catch(() => {});
  commencer();
});

async function commencer() {
  try {
    examen = await api("start-exam", { examen_id: examenId });
  } catch (err) {
    if (err.donnees?.session_id) aller("resultat", "?session=" + err.donnees.session_id);
    else $("description").textContent = err.message;
    return;
  }
  for (const r of examen.reponses) reponses[r.question_id] = r;
  $("titre").textContent = examen.titre;
  $("consignes").hidden = true;
  $("epreuve").hidden = false;
  $("sommaire").replaceChildren(...examen.questions.map((q, i) => creer("button", { type: "button", "aria-label": "Question " + (i + 1), onclick: () => afficher(i) }, String(i + 1))));
  afficher(0);
  lancerChrono();
  surveillerComportement();
  surveillerVisage();
}

// ==========================
// QUESTIONS
// ==========================
const estRemplie = q => Boolean(reponses[q.id]?.option_id || reponses[q.id]?.texte?.trim());

function afficher(i) {
  courante = i;
  const q = examen.questions[i];
  $("numero").textContent = `Question ${i + 1} sur ${examen.questions.length} (${q.points} pt${q.points > 1 ? "s" : ""})`;
  $("enonce").textContent = q.enonce;
  if (q.type === "qcm") {
    $("reponse").replaceChildren(...q.options.map(o => creer("label", { class: "option" },
      creer("input", { type: "radio", name: "option", value: o.id, checked: reponses[q.id]?.option_id == o.id, onchange: () => noter(q, { option_id: o.id }) }), o.texte)));
  } else {
    let attente;
    const zone = creer("textarea", { placeholder: "Tapez votre réponse ici...", maxlength: 10000, "aria-label": "Votre réponse" });
    zone.value = reponses[q.id]?.texte || "";
    zone.addEventListener("input", () => {
      reponses[q.id] = { texte: zone.value };
      clearTimeout(attente);
      attente = setTimeout(() => noter(q, { texte: zone.value }), 1000);
    });
    zone.addEventListener("change", () => { clearTimeout(attente); noter(q, { texte: zone.value }); });
    $("reponse").replaceChildren(zone);
  }
  $("precedent").disabled = i === 0;
  $("suivant").disabled = i === examen.questions.length - 1;
  majSommaire();
}
function majSommaire() {
  [...$("sommaire").children].forEach((b, i) => {
    b.classList.toggle("courante", i === courante);
    b.classList.toggle("remplie", estRemplie(examen.questions[i]));
  });
}
$("precedent").addEventListener("click", () => afficher(courante - 1));
$("suivant").addEventListener("click", () => afficher(courante + 1));

// ==========================
// ENREGISTREMENT AUTOMATIQUE
// ==========================
function noter(q, r) {
  reponses[q.id] = r;
  aEnvoyer.add(q.id);
  majSommaire();
  envoyer();
}
let envoiEnCours = null;
function envoyer() {
  return envoiEnCours ??= (async () => {
    while (aEnvoyer.size) {
      const id = aEnvoyer.values().next().value;
      aEnvoyer.delete(id);
      $("etat").textContent = "Enregistrement...";
      try {
        await api("save-answer", { session_id: examen.session_id, question_id: id, ...reponses[id] });
        $("etat").textContent = "Réponses enregistrées.";
      } catch (err) {
        if (err.code === 409) { terminer(); break; } // copie fermée par le serveur
        aEnvoyer.add(id);
        $("etat").textContent = "Connexion perdue : nouvel essai automatique, ne fermez pas la page.";
        break;
      }
    }
  })().finally(() => { envoiEnCours = null; });
}
setInterval(() => { if (aEnvoyer.size && !rendue) envoyer(); }, 4000);

// ==========================
// REMISE DE LA COPIE
// ==========================
async function terminer() {
  if (rendue) return;
  rendue = true;
  $("rendre").disabled = true;
  // Toutes les réponses partent avant la remise
  for (const q of examen.questions) if (reponses[q.id] && (reponses[q.id].option_id || reponses[q.id].texte != null)) {
    const { option_id, texte } = reponses[q.id];
    await api("save-answer", { session_id: examen.session_id, question_id: q.id, ...(option_id ? { option_id } : { texte: texte || "" }) }).catch(() => {});
  }
  try {
    await api("end-exam", { session_id: examen.session_id });
    aller("resultat", "?session=" + examen.session_id);
  } catch (err) {
    rendue = false;
    $("rendre").disabled = false;
    $("etat").textContent = "La copie n'est pas partie : " + err.message + ". Réessayez.";
  }
}
let confirme = false;
$("rendre").addEventListener("click", () => {
  if (confirme) { terminer(); return; }
  const vides = examen.questions.filter(q => !estRemplie(q)).length;
  $("rendre").textContent = (vides ? vides + " sans réponse. " : "") + "Cliquez encore pour rendre définitivement";
  confirme = true;
  setTimeout(() => { confirme = false; if (!rendue) $("rendre").textContent = "Rendre ma copie"; }, 6000);
});

// ==========================
// TIMER D'EXAMEN (la vraie limite est vérifiée par le serveur)
// ==========================
function lancerChrono() {
  const fin = Date.now() + examen.restant * 1000;
  const horloge = setInterval(tic, 1000);
  function tic() {
    const reste = Math.max(0, Math.round((fin - Date.now()) / 1000));
    $("time").textContent = Math.floor(reste / 60) + ":" + String(reste % 60).padStart(2, "0");
    $("time").style.color = reste < 60 ? "#f87171" : "";
    if (!reste) { clearInterval(horloge); terminer(); }
  }
  tic();
}

// ==========================
// ANTI-TRICHE : COMPORTEMENT
// ==========================
const MESSAGES = {
  fenetre: "vous avez quitté la fenêtre d'examen", plein_ecran: "vous êtes sorti du plein écran", clic_droit: "clic droit interdit",
  copier_coller: "copier-coller interdit", outils: "raccourci interdit", camera: "caméra coupée ou refusée",
  visage_absent: "aucun visage visible", plusieurs_visages: "plusieurs visages visibles", visage_inconnu: "visage non reconnu",
};
const dernier = {};
let masquer;
function signaler(type) {
  if (rendue || Date.now() - (dernier[type] || 0) < 10000) return;
  dernier[type] = Date.now();
  $("alerte").textContent = "⚠️ Signalé : " + MESSAGES[type];
  $("alerte").hidden = false;
  clearTimeout(masquer);
  masquer = setTimeout(() => { $("alerte").hidden = true; }, 5000);
  api("log-anomaly", { session_id: examen.session_id, type }).catch(() => {});
}
function surveillerComportement() {
  const bloquer = type => e => { e.preventDefault(); signaler(type); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) signaler("fenetre"); });
  document.addEventListener("contextmenu", bloquer("clic_droit"));
  for (const evenement of ["copy", "cut", "paste"]) document.addEventListener(evenement, bloquer("copier_coller"));
  document.addEventListener("keydown", e => {
    const touche = e.key.toLowerCase();
    if (touche === "f12" || (e.ctrlKey && ["u", "s", "p"].includes(touche)) || (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(touche))) bloquer("outils")(e);
  });
  // Le navigateur n'accepte le plein écran qu'après un clic
  document.addEventListener("click", () => { if (!document.fullscreenElement && !rendue) document.documentElement.requestFullscreen?.().catch(() => {}); });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) signaler("plein_ecran"); });
}

// ==========================
// ANTI-TRICHE : RECONNAISSANCE FACIALE
// ==========================
async function surveillerVisage() {
  const etat = (texte, ok) => { $("faceStatus").textContent = (ok ? "✅ " : "❌ ") + texte; $("faceStatus").parentElement.style.borderLeftColor = ok ? "#22c55e" : "#f87171"; };
  let flux;
  try {
    flux = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
  } catch (err) {
    etat("Caméra non accessible", false);
    signaler("camera");
    return;
  }
  $("video").srcObject = flux;
  flux.getVideoTracks()[0].addEventListener("ended", () => { etat("Caméra coupée", false); signaler("camera"); });
  try { await Visage.charger(); } catch (err) { etat("Caméra active, analyse indisponible", false); return; }
  const NOMS = { visage_absent: "Visage absent", plusieurs_visages: "Plusieurs visages", visage_inconnu: "Visage non reconnu" };
  let precedent = "";
  (async function verifier() {
    if (rendue) return;
    let constat = "";
    try {
      const visages = await Visage.analyser($("video"));
      if (!visages.length) constat = "visage_absent";
      else if (visages.length > 1) constat = "plusieurs_visages";
      else if (examen.empreinte && !Visage.memePersonne(visages[0], examen.empreinte)) constat = "visage_inconnu";
      etat(NOMS[constat] || (examen.empreinte ? "Visage reconnu, candidat validé" : "Visage présent"), !constat);
      if (constat && constat === precedent) signaler(constat); // deux constats de suite, pour ignorer un simple mouvement
    } catch (err) { console.warn("Analyse du visage :", err.message); }
    precedent = constat;
    setTimeout(verifier, 5000);
  })();
}
