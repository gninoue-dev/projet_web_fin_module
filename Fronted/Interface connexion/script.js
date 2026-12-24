const form = document.getElementById("loginForm");
const message = document.getElementById("message");
const video = document.getElementById("video");
const boutonCamera = document.getElementById("startCamera");
const dire = (texte, ok) => { message.style.color = ok ? "green" : "#c0392b"; message.textContent = texte; };

// s'il est déjà connecté, on l'emmène direct dans son espace
api("me").then(moi => { if (moi.role) aller(moi.role); }).catch(() => dire("Le serveur ne répond pas.", false));

form.addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const r = await api("login", { identifiant: form.identifiant.value, mdp: form.password.value });
    dire("Connexion réussie", true);
    aller(r.role);
  } catch (err) {
    dire(err.message, false);
  }
});

// on essaie la caméra ici pour ne pas avoir de surprise pendant l'examen
boutonCamera.addEventListener("click", async () => {
  boutonCamera.disabled = true;
  try {
    const flux = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = flux;
    video.hidden = false;
    await video.play();
    dire("Analyse en cours...", true);
    const nb = (await Visage.analyser(video)).length;
    dire(nb === 1 ? "Caméra prête : votre visage est bien visible." : nb ? "Plusieurs visages visibles. Restez seul devant la caméra." : "Aucun visage visible. Placez-vous face à la lumière.", nb === 1);
    flux.getTracks().forEach(p => p.stop());
    video.hidden = true;
  } catch (err) {
    dire(err.name === "NotAllowedError" ? "Caméra refusée. Autorisez-la dans le navigateur." : "Caméra ou analyse indisponible.", false);
  }
  boutonCamera.disabled = false;
});
