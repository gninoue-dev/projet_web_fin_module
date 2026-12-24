/* Ce code permet à un étudiant de s'inscrire avec son visage,
   comme ça pendant l'examen on peut vérifier que c'est bien lui. */

document.addEventListener('DOMContentLoaded', () => {

    // Les éléments de la page
    const form = document.getElementById('registrationForm');
    const successMessage = document.getElementById('successMessage');

    // les champs
    const matriculeInput = document.getElementById('matricule');
    const nomInput = document.getElementById('nom');
    const prenomInput = document.getElementById('prenom');
    const ageInput = document.getElementById('age');
    const sexeSelect = document.getElementById('sexe');
    const filiereSelect = document.getElementById('filiere');
    const motDePasseInput = document.getElementById('motDePasse');
    const confirmerMotDePasseInput = document.getElementById('confirmerMotDePasse');
    const empreinteHidden = document.getElementById('empreinteFaciale');

    // les messages d'erreur
    const errorSpans = {
        matricule: document.getElementById('matriculeError'),
        nom: document.getElementById('nomError'),
        prenom: document.getElementById('prenomError'),
        age: document.getElementById('ageError'),
        sexe: document.getElementById('sexeError'),
        filiere: document.getElementById('filiereError'),
        motDePasse: document.getElementById('motDePasseError'),
        confirmerMotDePasse: document.getElementById('confirmerMotDePasseError'),
        empreinte: document.getElementById('empreinteError'),
    };

    // la caméra
    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    const cameraContainer = document.getElementById('cameraContainer');
    const cameraPlaceholder = document.getElementById('cameraPlaceholder');
    const capturedPreview = document.getElementById('capturedPreview');
    const capturedImage = document.getElementById('capturedImage');
    const startCameraBtn = document.getElementById('startCameraBtn');
    const captureBtn = document.getElementById('captureBtn');
    const retakeBtn = document.getElementById('retakeBtn');

    // le mot de passe
    const strengthBar = document.getElementById('strengthBar');
    const togglePassword1 = document.getElementById('togglePassword1');
    const togglePassword2 = document.getElementById('togglePassword2');

    // la liste de ce que le mot de passe doit avoir
    const checkLength = document.getElementById('checkLength');
    const checkUpper = document.getElementById('checkUpper');
    const checkLower = document.getElementById('checkLower');
    const checkNumber = document.getElementById('checkNumber');
    const checkSpecial = document.getElementById('checkSpecial');

    // Ce qui change pendant l'inscription
    let mediaStream = null;
    let faceCaptured = false;
    let faceDataURL = '';

    // Propose un matricule tout prêt
    function generateMatricule() {
        const year = new Date().getFullYear();
        const randomNum = Math.floor(100 + Math.random() * 900); // trois chiffres
        return `ETU${year}-${randomNum}`;
    }

    // on en propose un, l'étudiant peut le changer
    if (!matriculeInput.value) {
        matriculeInput.value = generateMatricule();
    }

    // On vérifie pendant que l'étudiant tape, il n'attend pas la fin pour voir ses erreurs
    function clearError(fieldName) {
        if (errorSpans[fieldName]) {
            errorSpans[fieldName].textContent = '';
        }
        const input = document.getElementById(fieldName);
        if (input) {
            input.classList.remove('error');
        }
    }

    function setError(fieldName, message) {
        if (errorSpans[fieldName]) {
            errorSpans[fieldName].textContent = message;
        }
        const input = document.getElementById(fieldName);
        if (input) {
            input.classList.add('error');
        }
    }

    matriculeInput.addEventListener('input', () => {
        const val = matriculeInput.value.trim();
        if (!val) {
            setError('matricule', 'Le matricule est requis.');
        } else if (!/^ETU\d{4}-\d{3,}$/.test(val)) {
            setError('matricule', 'Format attendu : ETU2024-001');
        } else {
            clearError('matricule');
        }
    });

    nomInput.addEventListener('input', () => {
        const val = nomInput.value.trim();
        if (!val) setError('nom', 'Le nom est requis.');
        else if (val.length < 2) setError('nom', 'Minimum 2 caractères.');
        else clearError('nom');
    });

    prenomInput.addEventListener('input', () => {
        const val = prenomInput.value.trim();
        if (!val) setError('prenom', 'Le prénom est requis.');
        else if (val.length < 2) setError('prenom', 'Minimum 2 caractères.');
        else clearError('prenom');
    });

    ageInput.addEventListener('input', () => {
        const val = parseInt(ageInput.value, 10);
        if (!ageInput.value) setError('age', 'L\'âge est requis.');
        else if (isNaN(val) || val < 16 || val > 99) setError('age', 'Âge valide : 16 à 99 ans.');
        else clearError('age');
    });

    sexeSelect.addEventListener('change', () => {
        if (!sexeSelect.value) setError('sexe', 'Veuillez choisir votre sexe.');
        else clearError('sexe');
    });

    filiereSelect.addEventListener('change', () => {
        if (!filiereSelect.value) setError('filiere', 'Veuillez choisir votre filière.');
        else clearError('filiere');
    });

    // Le mot de passe
    function evaluatePasswordStrength(password) {
        let score = 0;
        const checks = {
            length: password.length >= 8,
            upper: /[A-Z]/.test(password),
            lower: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[^A-Za-z0-9]/.test(password),
        };

        if (checks.length) score++;
        if (checks.upper) score++;
        if (checks.lower) score++;
        if (checks.number) score++;
        if (checks.special) score++;

        // on coche ce qui est bon
        checkLength.textContent = (checks.length ? '✅' : '❌') + ' 8 caractères minimum';
        checkUpper.textContent = (checks.upper ? '✅' : '❌') + ' Au moins une majuscule';
        checkLower.textContent = (checks.lower ? '✅' : '❌') + ' Au moins une minuscule';
        checkNumber.textContent = (checks.number ? '✅' : '❌') + ' Au moins un chiffre';
        checkSpecial.textContent = (checks.special ? '✅' : '❌') + ' Au moins un caractère spécial';

        // et on le met en couleur
        [checkLength, checkUpper, checkLower, checkNumber, checkSpecial].forEach((el, i) => {
            const keys = ['length', 'upper', 'lower', 'number', 'special'];
            if (checks[keys[i]]) {
                el.classList.add('valid');
            } else {
                el.classList.remove('valid');
            }
        });

        strengthBar.classList.remove('weak', 'medium', 'strong', 'very-strong');
        if (score <= 1) strengthBar.classList.add('weak');
        else if (score === 2) strengthBar.classList.add('medium');
        else if (score === 3) strengthBar.classList.add('strong');
        else if (score >= 4) strengthBar.classList.add('very-strong');

        return { score, checks };
    }

    motDePasseInput.addEventListener('input', () => {
        const password = motDePasseInput.value;
        evaluatePasswordStrength(password);

        if (!password) {
            setError('motDePasse', 'Le mot de passe est requis.');
        } else if (password.length < 8) {
            setError('motDePasse', 'Minimum 8 caractères.');
        } else {
            clearError('motDePasse');
        }

        // si le mot de passe change, la confirmation peut devenir fausse
        if (confirmerMotDePasseInput.value) {
            checkPasswordMatch();
        }
    });

    function checkPasswordMatch() {
        const pass = motDePasseInput.value;
        const confirm = confirmerMotDePasseInput.value;
        if (!confirm) {
            setError('confirmerMotDePasse', 'Veuillez confirmer le mot de passe.');
        } else if (pass !== confirm) {
            setError('confirmerMotDePasse', 'Les mots de passe ne correspondent pas.');
        } else {
            clearError('confirmerMotDePasse');
        }
    }

    confirmerMotDePasseInput.addEventListener('input', checkPasswordMatch);

    // l'oeil pour voir le mot de passe
    togglePassword1.addEventListener('click', () => {
        const type = motDePasseInput.getAttribute('type') === 'password' ? 'text' : 'password';
        motDePasseInput.setAttribute('type', type);
        togglePassword1.textContent = type === 'password' ? '👁️' : '🙈';
    });

    togglePassword2.addEventListener('click', () => {
        const type = confirmerMotDePasseInput.getAttribute('type') === 'password' ? 'text' : 'password';
        confirmerMotDePasseInput.setAttribute('type', type);
        togglePassword2.textContent = type === 'password' ? '👁️' : '🙈';
    });

    // La caméra et la photo du visage
    async function startCamera() {
        try {
            mediaStream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: 'user',
                },
                audio: false,
            });

            video.srcObject = mediaStream;
            video.classList.add('active');
            cameraPlaceholder.style.display = 'none';
            capturedPreview.style.display = 'none';
            cameraContainer.classList.add('active');
            captureBtn.disabled = false;
            startCameraBtn.textContent = '📷 Caméra active';
            startCameraBtn.style.background = '#d4edda';
            startCameraBtn.style.borderColor = '#2ecc71';
            faceCaptured = false;
            faceDataURL = '';
            empreinteHidden.value = '';
            retakeBtn.style.display = 'none';
            clearError('empreinte');

        } catch (err) {
            console.error('Erreur caméra :', err);
            setError('empreinte', 'Impossible d\'accéder à la caméra. Vérifiez les permissions.');
        }
    }

    function stopCamera() {
        if (mediaStream) {
            mediaStream.getTracks().forEach(track => track.stop());
            mediaStream = null;
        }
        video.srcObject = null;
        video.classList.remove('active');
        cameraContainer.classList.remove('active');
        cameraPlaceholder.style.display = 'flex';
        capturedPreview.style.display = 'none';
        captureBtn.disabled = true;
        startCameraBtn.textContent = '📷 Démarrer la caméra';
        startCameraBtn.style.background = '#eef3f9';
        startCameraBtn.style.borderColor = '#dce3ea';
        retakeBtn.style.display = 'none';
        faceCaptured = false;
        faceDataURL = '';
        empreinteHidden.value = '';
    }

    async function captureFace() {
        if (!mediaStream || !video.videoWidth) {
            setError('empreinte', 'La caméra n\'est pas active.');
            return;
        }

        // la photo prend la taille de la vidéo
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        faceDataURL = canvas.toDataURL('image/jpeg', 0.85); // juste pour la montrer à l'étudiant

        // l'empreinte est calculée ici dans le navigateur : on envoie 128 nombres, jamais la photo
        captureBtn.disabled = true;
        setError('empreinte', 'Analyse du visage en cours...');
        let visages;
        try {
            visages = await Visage.analyser(canvas);
        } catch (err) {
            setError('empreinte', 'Analyse impossible. Vérifiez votre connexion internet puis réessayez.');
            captureBtn.disabled = false;
            return;
        }
        if (visages.length !== 1) {
            setError('empreinte', visages.length ? 'Plusieurs visages visibles. Restez seul devant la caméra.' : 'Aucun visage trouvé. Placez-vous face à la lumière.');
            captureBtn.disabled = false;
            return;
        }
        empreinteHidden.value = JSON.stringify(visages[0]);
        faceCaptured = true;

        capturedImage.src = faceDataURL;
        capturedPreview.style.display = 'block';
        video.classList.remove('active');
        cameraPlaceholder.style.display = 'none';
        captureBtn.disabled = true;
        retakeBtn.style.display = 'inline-flex';
        startCameraBtn.textContent = '📷 Caméra active';
        startCameraBtn.style.background = '#d4edda';
        clearError('empreinte');

        // on éteint la caméra, elle ne sert plus
        if (mediaStream) {
            mediaStream.getTracks().forEach(track => track.stop());
            mediaStream = null;
            video.srcObject = null;
        }
    }

    function retakeFace() {
        capturedPreview.style.display = 'none';
        faceCaptured = false;
        faceDataURL = '';
        empreinteHidden.value = '';
        retakeBtn.style.display = 'none';
        startCamera();
    }

    // le même bouton allume et éteint la caméra
    startCameraBtn.addEventListener('click', () => {
        if (mediaStream && video.srcObject) {
            stopCamera();
        } else if (faceCaptured) {
            retakeFace();
        } else {
            startCamera();
        }
    });

    captureBtn.addEventListener('click', captureFace);
    retakeBtn.addEventListener('click', retakeFace);

    // s'il quitte la page, la caméra ne doit pas rester allumée
    window.addEventListener('beforeunload', () => {
        stopCamera();
    });

    // Quand on vide le formulaire, on remet tout à zéro
    form.addEventListener('reset', () => {
        stopCamera();
        faceCaptured = false;
        faceDataURL = '';
        empreinteHidden.value = '';
        capturedPreview.style.display = 'none';
        retakeBtn.style.display = 'none';

        Object.keys(errorSpans).forEach(key => {
            clearError(key);
        });

        [matriculeInput, nomInput, prenomInput, ageInput, sexeSelect, filiereSelect,
            motDePasseInput, confirmerMotDePasseInput
        ].forEach(el => {
            if (el) el.classList.remove('error', 'success');
        });

        strengthBar.classList.remove('weak', 'medium', 'strong', 'very-strong');
        strengthBar.style.width = '0%';
        checkLength.textContent = '❌ 8 caractères minimum';
        checkUpper.textContent = '❌ Au moins une majuscule';
        checkLower.textContent = '❌ Au moins une minuscule';
        checkNumber.textContent = '❌ Au moins un chiffre';
        checkSpecial.textContent = '❌ Au moins un caractère spécial';
        [checkLength, checkUpper, checkLower, checkNumber, checkSpecial].forEach(el => el.classList.remove('valid'));

        // on propose un nouveau matricule
        matriculeInput.value = generateMatricule();

        successMessage.style.display = 'none';
        form.style.display = '';
        document.querySelector('.form-header').style.display = '';
        document.querySelector('.form-actions').style.display = '';
    });

    // Quand on clique sur s'inscrire
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        let isValid = true;

        // on revérifie tout une dernière fois
        const validations = [
            { field: 'matricule', value: matriculeInput.value.trim(),
                rule: (v) => v && /^ETU\d{4}-\d{3,}$/.test(v),
                msg: 'Matricule invalide (format: ETU2024-001).' },
            { field: 'nom', value: nomInput.value.trim(), rule: (v) => v && v.length >= 2,
                msg: 'Nom invalide (min. 2 caractères).' },
            { field: 'prenom', value: prenomInput.value.trim(), rule: (v) => v && v.length >= 2,
                msg: 'Prénom invalide (min. 2 caractères).' },
            { field: 'age', value: ageInput.value, rule: (v) => v && parseInt(v) >= 16 && parseInt(v) <= 99,
                msg: 'Âge invalide (16-99 ans).' },
            { field: 'sexe', value: sexeSelect.value, rule: (v) => v !== '', msg: 'Sexe requis.' },
            { field: 'filiere', value: filiereSelect.value, rule: (v) => v !== '', msg: 'Filière requise.' },
            { field: 'motDePasse', value: motDePasseInput.value, rule: (v) => v && v.length >= 8,
                msg: 'Mot de passe invalide (min. 8 caractères).' },
            { field: 'confirmerMotDePasse', value: confirmerMotDePasseInput.value,
                rule: (v) => v === motDePasseInput.value, msg: 'Les mots de passe ne correspondent pas.' },
        ];

        validations.forEach(({ field, value, rule, msg }) => {
            if (!rule(value)) {
                setError(field, msg);
                isValid = false;
            } else {
                clearError(field);
            }
        });

        // sans visage pas d'inscription
        if (!faceCaptured || !faceDataURL) {
            setError('empreinte', 'Veuillez capturer votre empreinte faciale.');
            isValid = false;
        } else {
            clearError('empreinte');
        }

        if (!isValid) {
            // on remonte jusqu'à la première erreur pour qu'il la voie
            const firstError = form.querySelector('.error');
            if (firstError) {
                firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }

        // On envoie au serveur
        const submitBtn = document.getElementById('submitBtn');
        submitBtn.disabled = true;
        try {
            await api('register', {
                matricule: matriculeInput.value.trim(),
                nom: nomInput.value.trim(),
                prenom: prenomInput.value.trim(),
                age: parseInt(ageInput.value, 10),
                sexe: sexeSelect.value,
                filiere: filiereSelect.value,
                mdp: motDePasseInput.value,
                empreinte_faciale: empreinteHidden.value,
            });
        } catch (err) {
            setError(err.code === 409 ? 'matricule' : 'confirmerMotDePasse', err.message);
            matriculeInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        } finally {
            submitBtn.disabled = false;
        }

        form.style.display = 'none';
        document.querySelector('.form-header').style.display = 'none';
        document.querySelector('.form-actions').style.display = 'none';
        successMessage.style.display = 'block';
        successMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });

        successMessage.style.animation = 'fadeInUp 0.5s ease';
    });

    // L'animation du message, ajoutée ici directement
    const styleAnimation = document.createElement('style');
    styleAnimation.textContent = `
        @keyframes fadeInUp {
            from {
                opacity: 0;
                transform: translateY(30px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        .success-message {
            animation: fadeInUp 0.5s ease;
        }
    `;
    document.head.appendChild(styleAnimation);

});