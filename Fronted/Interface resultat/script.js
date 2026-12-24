const $ = id => document.getElementById(id);
const session = Number(parametre("session"));
let admin = false;

async function afficher() {
  admin = (await api("me")).role === "admin";
  const r = await api("report", null, { session_id: session });
  $("nom").textContent = r.etudiant.nom;
  $("matricule").textContent = r.etudiant.matricule;
  $("filiere").textContent = r.etudiant.filiere;
  $("examen").textContent = r.titre;
  animerNote(r.note, r.statut === "corrigee");

  // on montre seulement ce qui a vraiment été enregistré
  const types = new Set(r.anomalies.map(a => a.type));
  const lignes = [
    [!types.has("visage_inconnu"), "Identité : aucun visage inconnu signalé", "Identité : visage différent de l'inscription"],
    [!types.has("plusieurs_visages"), "Aucun second visage signalé", "Plusieurs visages détectés"],
    [!types.has("camera") && !types.has("visage_absent"), "Présence : aucune absence signalée", "Caméra coupée ou visage absent"],
    [!r.anomalies.length, "Aucune anomalie enregistrée", r.anomalies.length + (r.anomalies.length > 1 ? " anomalies enregistrées" : " anomalie enregistrée")],
  ];
  $("securite").replaceChildren(...lignes.map(([ok, bien, mal]) => creer("li", {}, ok ? "✔ " + bien : "⚠ " + mal)));
  if (admin) $("securite").append(...r.anomalies.map(a => creer("li", { class: "anomalie" }, `${a.date_anomalie.slice(11)} : ${a.anomalie} (${a.gravite})`)));

  // les réponses une par une
  $("messageCorrige").hidden = r.corrige;
  $("details").replaceChildren(...r.questions.map((q, i) => question(q, i, r.corrige)));
  $("corriger").hidden = !admin || !r.questions.some(q => q.type === "texte");
}

function question(q, i, corrige) {
  const obtenus = q.obtenus;
  const bloc = creer("div", { class: "bar" }, creer("p", {}, creer("strong", {}, `${i + 1}. `), q.enonce,
    corrige && creer("span", { class: "points" }, ` ${obtenus ?? "?"} / ${q.points}`)));
  if (corrige) bloc.append(creer("div", { class: "progress" }, creer("div", { class: "fill", style: `width: ${(obtenus ?? 0) / q.points * 100}%` })));
  if (q.type === "qcm") {
    for (const o of q.options) {
      const choisie = q.reponse.option_id == o.id;
      bloc.append(creer("p", { class: "choix" + (choisie ? " choisi" : "") }, (choisie ? "◉ " : "○ ") + o.texte + (o.est_correcte ? " ✔ bonne réponse" : "")));
    }
  } else {
    bloc.append(creer("blockquote", {}, q.reponse.texte?.trim() || "Sans réponse"));
    if (admin) bloc.append(creer("label", { class: "saisie" }, `Points sur ${q.points} `, creer("input", { type: "number", min: 0, max: q.points, name: `points[${q.id}]`, value: obtenus })));
  }
  return bloc;
}

// la note monte doucement jusqu'à sa valeur
function animerNote(note, definitive) {
  const debut = performance.now();
  requestAnimationFrame(function pas(t) {
    const part = Math.min(1, Math.max(0, (t - debut) / 900));
    $("score").textContent = (note * part).toLocaleString("fr-FR", { maximumFractionDigits: part < 1 ? 0 : 2 });
    document.querySelector(".circle").style.background = `radial-gradient(#1e293b 60%, transparent 61%), conic-gradient(#22c55e ${note * 5 * part}%, #334155 0)`;
    if (part < 1) requestAnimationFrame(pas);
  });
  $("grade").textContent = !definitive ? "Note provisoire : les réponses écrites attendent leur correction."
    : note >= 16 ? "🎉 Excellent" : note >= 12 ? "👍 Bien" : note >= 10 ? "👌 Passable" : "❌ Échec";
}

$("formulaire").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await api("grade", { session_id: session, ...Object.fromEntries(new FormData($("formulaire"))) });
    await afficher();
    $("retourCorrection").textContent = "Notes enregistrées.";
  } catch (err) { $("retourCorrection").textContent = err.message; }
});
$("retour").addEventListener("click", () => aller(admin ? "admin" : "etudiant"));
afficher().catch(err => { $("grade").textContent = err.message; });
