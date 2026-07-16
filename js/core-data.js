// ═══ DATA ════════════════════════════════════════════════════════════════════

let LITERACY = [
  "Iniciante",
  "Em Desenvolvimento",
  "Intermediario",
  "Avancado",
  "Proficiente",
];

const LITERACY_COLORS = ["#94A3B8", "#D97706", "#2563EB", "#7C3AED", "#059669"];

const LITERACY_BG = ["#F1F5F9", "#FFFBEB", "#EFF6FF", "#F5F3FF", "#ECFDF5"];

const LITERACY_BORDER = ["#CBD5E1", "#FDE68A", "#BFDBFE", "#DDD6FE", "#6EE7B7"];

let LITERACY_DESC = [
  "Nunca ou raramente usou dispositivos digitais. Nao conhece o basico de smartphones, aplicativos ou internet.",
  "Usa o celular para funcoes simples (chamadas, WhatsApp), mas tem dificuldade com apps, senhas e navegacao.",
  "Consegue navegar na internet, baixar apps e usar servicos digitais com alguma orientacao ocasional.",
  "Utiliza servicos digitais com autonomia, cria e-mail, acessa Gov.br, e resolve problemas comuns sozinho.",
  "Domina o ambiente digital com seguranca, orienta outras pessoas e utiliza recursos avancados sem dificuldades.",
];

const DAYS = [
  "Segunda-feira",
  "Terca-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sabado",
  "Domingo",
];

const AVATAR_COLORS = [
  "#2563EB",
  "#059669",
  "#7C3AED",
  "#0D9488",
  "#B45309",
  "#DC2626",
  "#1D4ED8",
];

// Logos institucionais (arquivos em ./img/)
const LOGO_UFPI = "";
const LOGO_FMS = "./img/logo-fms.png";
const LOGO_CAPS = "./img/logo-caps.png";
const LOGO_PET = "./img/logo-pet.png";
const LOGO_SUS = "./img/logo-sus.png";
const BANNER_PET = "./img/banner-pet.png";

let db = {
  classes: [],
  users: [],
  comments: {},
  workshops: [],
  materials: {},
};

let settings = { apiKey: "", projectId: "", appId: "" };
let currentPage = "dashboard";
let detailClassId = null;
let detailWsIdx = 0;
let detailSiIdx = 0;
let editingClassId = null;
let editingUserId = null;
let selectedClassDay = DAYS[0];
let selectedClassWorkshopIds = [];
let selectedLitLevel = LITERACY[0];
let selectedUserClassIds = [];
let selectedComLit = "";
let commentTargetUserId = null;
let commentTargetSk = null;
let commentTargetIdx = null;
let viewingUserId = null;
let repTab = "individual";
let repClassFilter = "";
let userClassFilter = "";
let userLitFilter = "";
let WORKSHOPS = [];

// ═══ STORAGE ═════════════════════════════════════════════════════════════════

function saveDb(triggerSync = true) {
  localStorage.setItem("pet_saude_db", JSON.stringify(db));
  navigate(currentPage, detailClassId);
  if (triggerSync) fbSave();
}

function loadDb() {
  try {
    const raw = localStorage.getItem("pet_saude_db");
    if (raw) db = JSON.parse(raw);
  } catch (e) {}

  if (!db.workshops || db.workshops.length === 0) {
    db.workshops = [
      {
        id: "gov_br",
        label: "Oficina 1 - Gov.br",
        shortLabel: "Gov.br",
        color: "#2563EB",
        light: "#EFF6FF",
        sessions: ["Encontro 1", "Encontro 2", "Encontro 3"],
        topics: [
          "Criacao e acesso a conta Gov.br, niveis de confiabilidade",
          "Autenticacao digital e servicos de identidade",
          "Servicos disponiveis: FGTS, INSS, habilitacao, certidoes",
        ],
      },
      {
        id: "sus_digital",
        label: "Oficina 2 - Meu SUS Digital",
        shortLabel: "SUS Digital",
        color: "#059669",
        light: "#ECFDF5",
        sessions: ["Encontro 1", "Encontro 2", "Encontro 3"],
        topics: [
          "Instalacao e cadastro no aplicativo Meu SUS Digital",
          "Carteira de vacinas digital e historico de atendimentos",
          "Agendamento de consultas, exames e receitas digitais",
        ],
      },
    ];
  }
  WORKSHOPS = (db.workshops || []).filter((w) => !w.deletedAt);
  if (!db.materials) db.materials = {};

  try {
    const s = localStorage.getItem("pet_saude_settings");
    if (s) settings = { ...settings, ...JSON.parse(s) };
  } catch (e) {}
}

function saveSettings() {
  settings.apiKey = document.getElementById("cfg-apiKey").value.trim();
  settings.projectId = document.getElementById("cfg-projectId").value.trim();
  settings.appId = document.getElementById("cfg-appId").value.trim();
  settings.googleClientId = document
    .getElementById("cfg-googleClientId")
    .value.trim();
  settings.driveFolderName = document
    .getElementById("cfg-driveFolderName")
    .value.trim();
  localStorage.setItem("pet_saude_settings", JSON.stringify(settings));
  toast("Configuracoes salvas!", "success");
  updateSyncStatus();
  closeModal("settingsModal");
}

// ═══ UTILS ═══════════════════════════════════════════════════════════════════

function uid() {
  return Date.now() + "_" + Math.random().toString(36).slice(2, 7);
}

function avatarColor(name) {
  let h = 0;
  for (let c of name || "?")
    h = (h * 31 + c.charCodeAt(0)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[h];
}

function initials(name) {
  if (!name) return "?";
  const p = name.trim().split(/\s+/);
  if (p.length === 1) return p[0][0].toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

function mascaraCPF(campo) {
  let v = campo.value.replace(/\D/g, "").slice(0, 11);
  v = v.replace(/(\d{3})(\d)/, "$1.$2");
  v = v.replace(/(\d{3})(\d)/, "$1.$2");
  v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  campo.value = v;
}

function avatarHtml(name, size = 36) {
  const color = avatarColor(name);
  const r = Math.max(8, size * 0.28);
  return `<div class="avatar" style="background:${color};width:${size}px;height:${size}px;font-size:${size * 0.33}px;border-radius:${r}px">${initials(name)}</div>`;
}

function litBadge(level) {
  const i = LITERACY.indexOf(level);
  if (i < 0) return "";
  return `<span class="badge" style="background:${LITERACY_BG[i]};color:${LITERACY_COLORS[i]};border:1px solid ${LITERACY_BORDER[i]}">${level}</span>`;
}

function pbar(pct, color) {
  return `<div class="pbar-wrap"><div class="pbar-fill" style="width:${Math.max(0, Math.min(100, pct))}%;background:${color}"></div></div>`;
}

function dateFmt(iso) {
  return new Date(iso).toLocaleDateString("pt-BR");
}

// ═══ IMPORT / EXPORT JSON ════════════════════════════════════════════════════

function exportJSON() {
  const data = JSON.stringify(db, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pet-saude-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  toast("Backup exportado!", "success");
}

function importJSON() {
  document.getElementById("importFile").click();
}

function handleImport(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (data.users && data.classes) {
        db = data;
        WORKSHOPS = (db.workshops || []).filter((w) => !w.deletedAt);
        saveDb(false);
        toast("Dados importados com sucesso!", "success");
      } else {
        toast("Arquivo invalido.", "error");
      }
    } catch (err) {
      toast("Erro ao ler arquivo.", "error");
    }
    event.target.value = "";
  };
  reader.readAsText(file);
}

// ═══ CONFIG FILE ═════════════════════════════════════════════════════════════

function exportConfigFile() {
  const cfg = {
    apiKey: settings.apiKey || "",
    projectId: settings.projectId || "",
    appId: settings.appId || "",
    googleClientId: settings.googleClientId || "",
    driveFolderName: settings.driveFolderName || "",
  };
  const blob = new Blob([JSON.stringify(cfg, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "pet-saude-config.json";
  a.click();
  URL.revokeObjectURL(url);
  toast("Arquivo de configuracao exportado!", "success");
}

function handleConfigFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const cfg = JSON.parse(e.target.result);
      if (cfg.apiKey !== undefined) {
        settings.apiKey = cfg.apiKey;
        settings.projectId = cfg.projectId || "";
        settings.appId = cfg.appId || "";
        settings.googleClientId = cfg.googleClientId || "";
        settings.driveFolderName =
          cfg.driveFolderName || "PET Saude Digital - Materiais";
        localStorage.setItem("pet_saude_settings", JSON.stringify(settings));
        document.getElementById("cfg-apiKey").value = settings.apiKey;
        document.getElementById("cfg-projectId").value = settings.projectId;
        document.getElementById("cfg-appId").value = settings.appId;
        document.getElementById("cfg-googleClientId").value =
          settings.googleClientId;
        document.getElementById("cfg-driveFolderName").value =
          settings.driveFolderName;
        updateSyncStatus();
        const status = document.getElementById("cfg-file-status");
        status.style.display = "block";
        status.style.background = "var(--gov-green-light)";
        status.style.color = "var(--gov-green)";
        status.textContent = "Configuracoes carregadas com sucesso!";
        toast("Configuracoes importadas!", "success");
      } else {
        throw new Error("Formato invalido");
      }
    } catch (err) {
      const status = document.getElementById("cfg-file-status");
      status.style.display = "block";
      status.style.background = "var(--gov-red-light)";
      status.style.color = "var(--gov-red)";
      status.textContent = "Erro ao ler arquivo de configuracao.";
      toast("Arquivo invalido.", "error");
    }
    event.target.value = "";
  };
  reader.readAsText(file);
}

function handleConfigFileDrop(event) {
  event.preventDefault();
  const dt = event.dataTransfer;
  if (dt.files.length > 0) {
    const input = document.getElementById("configFileInput");
    input.files = dt.files;
    handleConfigFileUpload({ target: input });
  }
}
