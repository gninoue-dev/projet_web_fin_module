const $ = id => document.getElementById(id);
const STATUTS = { brouillon: "brouillon", publie: "ouvert", termine: "terminé", active: "en cours", rendue: "à corriger", corrigee: "corrigée" };
let section = "";
let minuteur;

function dire(texte, ok = false) {
  $("message").textContent = texte;
  $("message").style.color = ok ? "green" : "#c0392b";
}
// Lance une action et affiche l'erreur éventuelle
const essayer = fonction => async (...args) => {
  dire("");
  try { await fonction(...args); } catch (err) { dire(err.message); }
};
const bouton = (texte, action, classe = "") => creer("button", { type: "button", class: classe, onclick: essayer(action) }, texte);
function tableau(titres, lignes, vide) {
  if (!lignes.length) return creer("p", {}, vide);
  return creer("div", { class: "defile" }, creer("table", {}, creer("thead", {}, creer("tr", {}, ...titres.map(t => creer("th", {}, t)))),
    creer("tbody", {}, ...lignes.map(l => creer("tr", {}, ...l.map(c => c instanceof Node ? creer("td", {}, c) : creer("td", {}, String(c ?? "–"))))))));
}

// ==========================
// MENU
// ==========================
const CHARGER = { dashboard: tableauDeBord, etudiants, examens, surveillance, parametres: () => {} };
const ouvrir = essayer(async nom => {
  section = nom;
  clearTimeout(minuteur);
  for (const s of document.querySelectorAll(".main-content > section")) s.hidden = s.id !== nom;
  for (const b of $("menu").querySelectorAll("button")) b.classList.toggle("actif", b.dataset.section === nom || (nom === "detail" && b.dataset.section === "examens"));
  await CHARGER[nom]?.();
});
$("menu").addEventListener("click", e => { if (e.target.dataset.section) ouvrir(e.target.dataset.section); });

async function tableauDeBord() {
  const d = await api("dashboard");
  $("studentsCount").textContent = d.etudiants;
  $("nbExamens").textContent = d.examens;
  $("nbCorriger").textContent = d.a_corriger;
  $("nbAnomalies").textContent = d.anomalies;
  $("nbAnomalies").classList.toggle("alert", d.anomalies > 0);
}

async function etudiants() {
  const liste = await api("students");
  $("listeEtudiants").replaceChildren(tableau(["Matricule", "Nom", "Filière", "Empreinte", "Copies"],
    liste.map(e => [e.matricule, e.nom, e.filiere, e.empreinte ? "oui" : "non", e.copies]), "Aucun étudiant inscrit."));
}

// ==========================
// EXAMENS
// ==========================
async function examens() {
  const liste = await api("exams");
  $("listeExamens").replaceChildren(tableau(["Titre", "Filière", "Durée", "Questions", "Copies", "Moyenne", "État", ""],
    liste.map(e => [e.titre, e.filiere || "Toutes", e.duree + " min", e.questions, e.copies, e.moyenne === null ? "–" : Number(e.moyenne).toLocaleString("fr-FR") + "/20", STATUTS[e.statut],
      creer("div", { class: "actions" }, bouton("Questions", () => detail(e.id)), bouton("Copies", () => copies(e.id)))]), "Créez votre premier examen ci-dessous."));
}
$("creerExamen").addEventListener("submit", async e => {
  e.preventDefault();
  await essayer(async () => {
    const r = await api("create-exam", Object.fromEntries(new FormData(e.target)));
    e.target.reset();
    await detail(r.examen_id);
  })();
});

async function detail(id) {
  const e = await api("exam-detail", null, { examen_id: id });
  await ouvrir("detail");
  const statut = async s => { await api("exam-status", { examen_id: id, statut: s }); await detail(id); };
  $("detail").replaceChildren(
    bouton("⬅ Retour", () => ouvrir("examens")),
    creer("h2", {}, `${e.titre} (${STATUTS[e.statut]})`),
    creer("p", {}, `${e.description || ""} ${e.duree} min, ${e.filiere || "toutes les filières"}.`),
    creer("div", { class: "actions" },
      e.statut === "brouillon" && bouton("Ouvrir aux étudiants", () => statut("publie")),
      e.statut === "publie" && bouton("Repasser en brouillon", () => statut("brouillon")),
      e.statut === "publie" && bouton("Terminer l'examen", () => statut("termine"), "danger")),
    ...e.questions.map((q, i) => creer("div", { class: "question" },
      creer("p", {}, creer("strong", {}, `${i + 1}. ${q.enonce}`), ` (${q.points} pt)`),
      ...q.options.map(o => creer("p", {}, (o.est_correcte ? "✔ " : "○ ") + o.texte)),
      q.type === "texte" && creer("p", {}, "Réponse écrite, à corriger à la main."),
      e.modifiable && bouton("Supprimer", async () => { await api("delete-question", { examen_id: id, question_id: q.id }); await detail(id); }, "danger"))),
    e.modifiable ? formulaireQuestion(id) : creer("p", {}, "Les questions ne changent plus une fois l'examen ouvert ou commencé."));
}

function formulaireQuestion(id) {
  const options = creer("div", {}, creer("p", {}, "Écrivez les réponses et cochez la bonne."), ...[0, 1, 2, 3].map(i => creer("div", { class: "option" },
    creer("input", { type: "radio", name: "bonne", value: i, "aria-label": `La réponse ${i + 1} est la bonne` }),
    creer("input", { name: `options[${i}]`, placeholder: `Réponse ${i + 1}`, "aria-label": `Réponse ${i + 1}` }))));
  return creer("form", { onsubmit: e => { e.preventDefault(); ajouter(e.target); } },
    creer("h3", {}, "Ajouter une question"),
    creer("label", {}, "Énoncé ", creer("textarea", { name: "enonce", rows: 3, required: true })),
    creer("label", {}, "Type ", creer("select", { name: "type", onchange: e => { options.hidden = e.target.value !== "qcm"; } },
      creer("option", { value: "qcm" }, "QCM, une bonne réponse"), creer("option", { value: "texte" }, "Réponse écrite"))),
    creer("label", {}, "Points ", creer("input", { name: "points", type: "number", min: 1, max: 100, value: 1 })),
    options, creer("button", {}, "Ajouter"));
  async function ajouter(form) {
    await essayer(async () => {
      await api("add-question", { examen_id: id, ...Object.fromEntries(new FormData(form)) });
      await detail(id);
    })();
  }
}

async function copies(id) {
  const d = await api("copies", null, { examen_id: id });
  await ouvrir("detail");
  $("detail").replaceChildren(bouton("⬅ Retour", () => ouvrir("examens")), creer("h2", {}, "Copies : " + d.titre),
    tableau(["Matricule", "Nom", "Note", "Anomalies", "État", ""], d.copies.map(c => [c.matricule, c.nom,
      c.statut === "active" ? "–" : Number(c.note).toLocaleString("fr-FR") + "/20", c.anomalies, STATUTS[c.statut],
      c.statut === "active" ? "" : bouton(c.statut === "rendue" ? "Corriger" : "Voir", () => aller("resultat", "?session=" + c.id))]), "Aucune copie pour cet examen."));
}

// ==========================
// SURVEILLANCE EN DIRECT (toutes les 3 secondes)
// ==========================
async function surveillance() {
  const liste = (await api("exams")).filter(e => e.statut !== "brouillon");
  const avant = $("examenSurveille").value;
  $("examenSurveille").replaceChildren(...liste.map(e => creer("option", { value: e.id, selected: e.id == avant }, `${e.titre} (${STATUTS[e.statut]})`)));
  if (liste.length) actualiser(); else $("status").textContent = "Ouvrez d'abord un examen aux étudiants.";
}
$("examenSurveille").addEventListener("change", () => actualiser());
async function actualiser() {
  clearTimeout(minuteur);
  const id = $("examenSurveille").value;
  try {
    const d = await api("monitor", null, { examen_id: id });
    if (section !== "surveillance" || id !== $("examenSurveille").value) return;
    $("status").textContent = "En direct";
    $("candidats").replaceChildren(...d.candidats.map(c => creer("div", { class: "fiche" + (c.statut === "active" ? " actif" : "") }, creer("strong", {}, c.nom),
      creer("p", {}, `${c.statut === "active" ? Math.ceil(c.restant / 60) + " min restantes" : "Copie rendue"}, ${c.reponses}/${d.questions} réponses, ${c.anomalies} anomalie(s)`))));
    if (!d.candidats.length) $("candidats").append(creer("p", {}, "Personne n'a encore commencé."));
    $("anomalies").replaceChildren(...d.anomalies.map(a => creer("div", { class: "fiche " + a.gravite }, creer("strong", {}, a.nom), creer("p", {}, `${a.heure} : ${a.anomalie}`))));
    if (!d.anomalies.length) $("anomalies").append(creer("p", {}, "Aucune anomalie."));
  } catch (err) { $("status").textContent = "Connexion perdue, nouvel essai..."; }
  if (section === "surveillance") minuteur = setTimeout(actualiser, 3000);
}

// ==========================
// PARAMÈTRES
// ==========================
$("motDePasse").addEventListener("submit", async e => {
  e.preventDefault();
  await essayer(async () => {
    await api("password", Object.fromEntries(new FormData(e.target)));
    e.target.reset();
    dire("Mot de passe changé.", true);
  })();
});
$("deconnexion").addEventListener("click", deconnecter);
ouvrir("dashboard");
