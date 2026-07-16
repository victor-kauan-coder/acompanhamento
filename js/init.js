// ═══ INIT ════════════════════════════════════════════════════════════════════

loadDb();
driveHandleRedirect();
updateSyncStatus();
navigate("dashboard");

// Apague o bloco if/else do firebaseReady e chame a função diretamente:
fbInit();

// Close modal on overlay click
document.querySelectorAll(".modal-overlay").forEach((overlay) => {
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.classList.remove("open");
  });
});

// ═══ PWA: SERVICE WORKER ═══════════════════════════════════════════════════

if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./sw.js")
    .then((reg) => {
      console.log("PWA: Service Worker registrado.", reg.scope);
      reg.update();
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") reg.update();
      });
    })
    .catch((err) => console.warn("PWA: Falha ao registrar SW:", err));

  navigator.serviceWorker.addEventListener("message", (e) => {
    if (e.data && e.data.type === "SW_UPDATED") showUpdateBanner();
  });

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    showUpdateBanner();
  });

  function showUpdateBanner() {
    if (document.getElementById("pwa-update-banner")) return;
    const banner = document.createElement("div");
    banner.id = "pwa-update-banner";
    banner.style.cssText = `
      position:fixed; bottom:80px; left:50%; transform:translateX(-50%);
      background:var(--gov-blue); color:#fff; padding:14px 20px; border-radius:14px;
      font-size:13px; font-weight:600; z-index:99999;
      box-shadow:var(--shadow-lg); display:flex; align-items:center; gap:12px;
      max-width:calc(100vw - 40px); white-space:nowrap;
    `;
    banner.innerHTML = `
      <i data-lucide="refresh-cw" class="icon" style="width:18px;height:18px"></i>
      <span>Nova versao disponivel!</span>
      <button onclick="window.location.reload()" style="
        background:#fff; color:var(--gov-blue); border:none; border-radius:8px;
        padding:6px 14px; font-size:12px; font-weight:700; cursor:pointer;
      ">Atualizar</button>
      <button onclick="this.closest('#pwa-update-banner').remove()" style="
        background:transparent; color:rgba(255,255,255,.75); border:none;
        font-size:18px; cursor:pointer; padding:0 2px; line-height:1;
      ">&#10005;</button>
    `;
    document.body.appendChild(banner);
    refreshIcons();
  }

  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    setTimeout(() => {
      const t = document.createElement("div");
      t.style.cssText = `
        position:fixed; bottom:80px; left:50%; transform:translateX(-50%);
        background:var(--gov-blue-dark); color:#fff; padding:12px 18px; border-radius:12px;
        font-size:13px; font-weight:600; cursor:pointer; z-index:9999;
        box-shadow:var(--shadow-lg); display:flex; align-items:center; gap:10px;
        max-width:calc(100vw - 40px);
      `;
      t.innerHTML = `<i data-lucide="download" class="icon" style="width:18px;height:18px"></i> Instalar PET Saude Digital`;
      t.onclick = () => {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(() => {
          deferredPrompt = null;
          t.remove();
        });
      };
      document.body.appendChild(t);
      refreshIcons();
      setTimeout(() => t.remove(), 8000);
    }, 2000);
  });
}
