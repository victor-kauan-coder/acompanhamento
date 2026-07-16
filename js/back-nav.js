// ═══ BOTÃO VOLTAR (ANDROID / NAVEGADOR) ═══════════════════════════════════════
// Este arquivo "envolve" navigate(), openModal(), closeModal() e confirm()
// para que cada troca de tela / abertura de modal empilhe uma entrada no
// histórico do navegador. Assim, o botão voltar do Android navega DENTRO
// do app (fecha modal, volta pra tela anterior) em vez de sair do app.
//
// IMPORTANTE: precisa ser carregado DEPOIS de ui-common.js (que define
// navigate/openModal/closeModal) e ANTES de init.js (que já chama navigate).

(function () {
  const _origNavigate = window.navigate;
  const _origOpenModal = window.openModal;
  const _origCloseModal = window.closeModal;
  const _origConfirm = window.confirm; // função customizada do app (ui-common.js), não o confirm() nativo
  const _origCloseConfirm = window.closeConfirm;
  const _origOpenDossie = window.openDossie; // pode não existir; tratado com segurança abaixo
  const _origCloseDossie = window.closeDossie;

  let __navState = { type: "page", page: "dashboard", extra: null };
  let __ignoreNextPopstate = false;

  function statesEqual(a, b) {
    if (!a || !b) return false;
    if (a.type !== b.type) return false;
    if (a.type === "page") return a.page === b.page && a.extra === b.extra;
    if (a.type === "modal") return a.id === b.id;
    if (a.type === "confirm") return true;
    if (a.type === "dossie") return true;
    return false;
  }

  // Estado inicial: não empilha nada, só marca a entrada atual do histórico.
  history.replaceState(__navState, "");

  // ─── navigate() ──────────────────────────────────────────────────────────
  window.navigate = function (page, extra) {
    const newState = { type: "page", page, extra: extra ?? null };
    const same = statesEqual(newState, __navState);
    _origNavigate(page, extra);
    if (!same) {
      history.pushState(newState, "");
      __navState = newState;
    }
    // Se for igual (ex: saveDb() re-renderizando a mesma página), não
    // empilha nada — evita lotar o histórico a cada salvamento.
  };

  // ─── openModal() ─────────────────────────────────────────────────────────
  window.openModal = function (id) {
    _origOpenModal(id);
    const newState = { type: "modal", id };
    history.pushState(newState, "");
    __navState = newState;
  };

  // ─── closeModal() ────────────────────────────────────────────────────────
  window.closeModal = function (id) {
    _origCloseModal(id);
    if (__navState.type === "modal" && __navState.id === id) {
      __ignoreNextPopstate = true;
      history.back();
    }
  };

  // ─── confirm() / closeConfirm() (dialogo de confirmacao) ────────────────
  if (typeof _origConfirm === "function") {
    window.confirm = function (title, msg, cb) {
      _origConfirm(title, msg, cb);
      const newState = { type: "confirm" };
      history.pushState(newState, "");
      __navState = newState;
    };
  }

  if (typeof _origCloseConfirm === "function") {
    window.closeConfirm = function () {
      _origCloseConfirm();
      if (__navState.type === "confirm") {
        __ignoreNextPopstate = true;
        history.back();
      }
    };
  }

  // ─── openDossie() / closeDossie() (painel de detalhes do participante) ──
  // Só ativa se essas funções existirem no app (users.js).
  if (typeof _origOpenDossie === "function") {
    window.openDossie = function (...args) {
      _origOpenDossie(...args);
      const newState = { type: "dossie" };
      history.pushState(newState, "");
      __navState = newState;
    };
  }

  if (typeof _origCloseDossie === "function") {
    window.closeDossie = function (...args) {
      _origCloseDossie(...args);
      if (__navState.type === "dossie") {
        __ignoreNextPopstate = true;
        history.back();
      }
    };
  }

  // ─── Botão voltar (popstate) ─────────────────────────────────────────────
  window.addEventListener("popstate", function (e) {
    const newState = e.state;

    // Fechamento disparado pelo próprio app (closeModal/closeConfirm/closeDossie
    // chamando history.back() programaticamente) — já fechou tudo, só sincroniza.
    if (__ignoreNextPopstate) {
      __ignoreNextPopstate = false;
      __navState = newState || { type: "page", page: "dashboard", extra: null };
      return;
    }

    // Botão voltar pressionado de verdade pelo usuário.
    if (__navState.type === "modal") {
      _origCloseModal(__navState.id);
    } else if (__navState.type === "confirm" && typeof _origCloseConfirm === "function") {
      _origCloseConfirm();
    } else if (__navState.type === "dossie" && typeof _origCloseDossie === "function") {
      _origCloseDossie();
    } else if (__navState.type === "page") {
      if (newState && newState.type === "page") {
        _origNavigate(newState.page, newState.extra);
      }
      // Se newState for null, voltamos além do que rastreamos (ex: base do
      // app) — deixa o comportamento padrão acontecer (o Android fecha o app).
    }

    __navState = newState || { type: "page", page: "dashboard", extra: null };
  });
})();
