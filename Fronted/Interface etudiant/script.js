const $ = id => document.getElementById(id);

async function afficher() {
  const d = await api("my-exams");
  $("identite").textContent = `${d.nom}, ${d.matricule}, ${d.filiere}`;
  $("examens").replaceChildren(...d.examens.map(e => creer("div", { class: "ligne" },
    creer("h3", {}, e.titre), creer("p", {}, `${e.description || ""} Durée : ${e.duree} min.`),
    creer("button", { onclick: () => aller("examen", "?examen=" + e.id) }, e.session_id ? "Reprendre" : "Ouvrir"))));
  if (!d.examens.length) $("examens").append(creer("p", { class: "ligne" }, "Aucun examen ouvert pour votre filière."));
  $("copies").replaceChildren(...d.copies.map(c => creer("div", { class: "ligne" },
    creer("h3", {}, c.titre), creer("p", {}, c.statut === "corrigee" ? `Note : ${Number(c.note).toLocaleString("fr-FR")}/20` : "En attente de correction"),
    creer("button", { onclick: () => aller("resultat", "?session=" + c.id) }, "Voir ma copie"))));
  if (!d.copies.length) $("copies").append(creer("p", { class: "ligne" }, "Vous n'avez encore rendu aucune copie."));
  $("empreinte").textContent = d.empreinte ? "Enregistrée : 128 nombres qui servent à vous reconnaître pendant les examens. Votre photo n'est pas gardée."
    : "Aucune empreinte : pendant un examen, seule la présence d'un visage est vérifiée.";
  $("effacer").hidden = !d.empreinte;
}
$("effacer").addEventListener("click", async () => {
  if ($("effacer").dataset.sur) { await api("delete-face", {}); afficher(); return; }
  $("effacer").dataset.sur = "1";
  $("effacer").textContent = "Cliquez encore : c'est définitif";
});
$("deconnexion").addEventListener("click", deconnecter);
afficher().catch(err => { $("identite").textContent = err.message; });
