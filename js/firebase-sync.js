// ═══ FIREBASE SYNC ═══════════════════════════════════════════════════════════

let fbApp = null;
let fbDb = null;
let _syncDebounce = null;

async function fbInit() {
  if (!settings.apiKey || !settings.projectId) return;
  try {
    // 1. Importa tudo o que precisamos, incluindo o Auth
    const { initializeApp, getApps } =
      await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js");
    const { getFirestore, doc, setDoc, getDoc, onSnapshot } =
      await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
    const { getAuth, signInAnonymously } =
      await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");

    const firebaseConfig = {
      apiKey: settings.apiKey,
      authDomain: `${settings.projectId}.firebaseapp.com`,
      projectId: settings.projectId,
      appId: settings.appId || "",
    };

    // 2. Inicializa o App com segurança
    if (!getApps().length) {
      fbApp = initializeApp(firebaseConfig);
    } else {
      fbApp = getApps()[0];
    }

    fbDb = getFirestore(fbApp);
    const auth = getAuth(fbApp);

    // 3. FAZ O LOGIN ANÔNIMO PRIMEIRO
    await signInAnonymously(auth);
    console.log("Firebase Auth: Login anônimo realizado com sucesso!");

    // 4. AGORA SIM: Escuta as mudanças remotas
    const docRef = doc(fbDb, "pet_saude", "dados"); // Seu caminho correto

    onSnapshot(docRef, (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      console.log("Firebase: Dados recebidos com sucesso!");

      // Como o sistema antigo não salvava a data global (_updatedAt),
      // vamos comparar o conteúdo em texto para saber se precisamos atualizar.
      const tempLocal = { ...db };
      delete tempLocal._lastSync;
      delete tempLocal._updatedAt;

      const tempRemote = { ...db, ...data };
      delete tempRemote._lastSync;
      delete tempRemote._updatedAt;

      // Se os dados do Firebase forem diferentes do que temos no app...
      if (JSON.stringify(tempLocal) !== JSON.stringify(tempRemote)) {
        console.log(
          "Firebase: Dados novos encontrados! Atualizando o sistema...",
        );

        // 1. Atualizamos o nosso banco local com os dados da nuvem
        db = { ...db, ...data };

        // 2. Injetamos a data atual para o novo sistema usar daqui pra frente
        db._lastSync = new Date().toISOString();

        WORKSHOPS = (db.workshops || []).filter((w) => !w.deletedAt);

        // 3. Salva no navegador
        localStorage.setItem("pet_saude_db", JSON.stringify(db));

        // 4. Atualiza a tela suavemente
        try {
          if (typeof renderClasses === "function") renderClasses();
          if (typeof renderUsers === "function") renderUsers();
          if (typeof renderReports === "function") renderReports();
          if (
            typeof navigate === "function" &&
            typeof currentPage !== "undefined"
          )
            navigate(currentPage);

          toast("Dados do Firebase carregados!", "success");
        } catch (e) {
          // Se houver qualquer erro na transição, recarrega a página para puxar os dados novos
          console.warn("Recarregando interface...");
          window.location.reload();
        }
      } else {
        console.log("Firebase: Sincronizado. Nenhuma mudança nova.");
      }
    });
    updateSyncStatus();
    console.log("Firebase Firestore: Conectado e escutando dados.");
  } catch (err) {
    console.warn("Firebase: Erro na inicialização ou login:", err);
  }
}

async function fbSave() {
  if (!fbDb || !settings.apiKey) return;
  clearTimeout(_syncDebounce);
  _syncDebounce = setTimeout(async () => {
    try {
      const { doc, setDoc } =
        await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
      const docRef = doc(fbDb, "petsaude", "main");

      const now = new Date().toISOString();
      db._lastSync = now;
      db._updatedAt = now; // Mantemos a correção do _updatedAt

      await setDoc(docRef, db);
      const dot = document.getElementById("syncDot");
      if (dot) dot.className = "sync-dot ok";
    } catch (err) {
      console.warn("Firebase: Erro ao salvar dados:", err);
      const dot = document.getElementById("syncDot");
      if (dot) dot.className = "sync-dot error";
    }
  }, 2000);
}

async function testFirebaseConnection() {
  if (!settings.apiKey || !settings.projectId) {
    toast("Preencha API Key e Project ID.", "error");
    return;
  }
  const status = document.getElementById("settings-status");
  status.textContent = "Testando conexão...";
  status.style.borderColor = "var(--gov-amber)";
  status.style.background = "var(--gov-amber-light)";

  try {
    if (!fbApp) await fbInit();
    const { doc, getDoc } =
      await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
    const docRef = doc(fbDb, "petsaude", "main");
    await getDoc(docRef);
    status.textContent = "Conexão estabelecida com sucesso!";
    status.style.borderColor = "var(--gov-green)";
    status.style.background = "var(--gov-green-light)";
    toast("Conexão Firebase OK!", "success");
  } catch (err) {
    status.textContent = "Erro: " + err.message;
    status.style.borderColor = "var(--gov-red)";
    status.style.background = "var(--gov-red-light)";
    toast("Falha na conexão.", "error");
  }
}
