const app=document.getElementById('app');
const demoSchools=[{name:'Escola Exemplo',city:'Juazeiro–BA',cnpj:'00.000.000/0001-00',students:32,status:'Ativa'},{name:'Colégio Modelo',city:'Petrolina–PE',cnpj:'11.111.111/0001-11',students:18,status:'Pendente'}];
const demoStudents=[{name:'Ana Exemplo',level:'N1',school:'Escola Exemplo',type:'Institucional'},{name:'Bruno Modelo',level:'N2',school:'—',type:'Individual'},{name:'Carla Exemplo',level:'N3',school:'Colégio Modelo',type:'Institucional'}];
let view='inicio',adminTab='visao',schoolTab='visao';
// Controle de autenticação administrativa
let adminSession = null;
let adminProfile = null;
let adminPermissions = [];
let adminAuthChecked = false;
let adminAuthLoading = false;
let adminAuthMessage = "";
let institutionSession = null;
let institutionProfile = null;
let institutionMembership = null;
let institutionData = null;
let institutionAuthMessage = "";
let institutionActiveTab = "inicio";
let institutionStudents = [];
let institutionStudentsLoaded = false;
let institutionStudentsLoading = false;
// Materiais de estudo da instituição
let institutionStudyMaterials = [];
let institutionStudyMaterialsLoaded = false;
let institutionStudyMaterialsLoading = false;
let institutionStudyMaterialsMessage = "";
let institutionStudentsMessage = "";

let institutionStudentFormOpen = false;
let institutionEditingStudentId = null;
let adminUsers = [];
let adminUsersLoading = false;
let adminUsersLoaded = false;
let adminTeamMessage = "";
let adminAuditRows = [];
let adminEditingUserId = null;
let adminEditingPermissions = [];

const ADMIN_PERMISSION_OPTIONS = [
  ["manage_users", "Gerenciar usuários"],
  ["manage_institutions", "Gerenciar instituições"],
  ["manage_students", "Gerenciar estudantes"],
  ["manage_individuals", "Gerenciar participantes individuais"],
  ["manage_registrations", "Gerenciar inscrições"],
  ["manage_admins", "Gerenciar administradores"],
  ["view_reports", "Consultar relatórios e auditoria"],
  ["manage_settings", "Gerenciar configurações"]
];
let participantSession = null;
let participantRegistration = null;
let participantAuthChecked = false;
let participantAuthLoading = false;
let participantAuthMessage = "";
let participantTab = "overview";
let participantAnnouncements = [];
let participantAnnouncementsLoaded = false;
let participantAnnouncementsLoading = false;
let participantAnnouncementsMessage = "";
const TURNSTILE_SITE_KEY = '0x4AAAAAAGi6a4F4QB9KdHch';
const SUPABASE_URL = 'https://ddrxxuwgnzdlkivicazd.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_2dbDGTclnqKDFSEp_Bomng_Zcbiia0O';
let passwordRecoveryMode = false;

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
supabaseClient.auth.onAuthStateChange(event => {
  if (event === "PASSWORD_RECOVERY") {
    passwordRecoveryMode = true;
    render();
  }
});
function go(v){view=v;render();window.scrollTo(0,0)}
function home(){return `<section class="hero"><p class="eyebrow">OLIMPÍADA NACIONAL DE MATEMÁTICA FUNDAMENTAL</p><h1>Bem-vindo ao <span>Portal ONMF</span></h1><p class="lead">Um espaço para organizar inscrições, instituições de ensino e participantes da ONMF 2027.</p><div class="grid">
<a class="card access" href="#" data-view="participante"><span class="num">01 · PARTICIPANTE</span><h2>Área do participante</h2><p>Acesso individual para estudantes inscritos diretamente na olimpíada.</p><span class="action">Entrar na área →</span></a>
<a class="card access" href="#" data-view="instituicao"><span class="num">02 · INSTITUIÇÃO</span><h2>Instituição de ensino</h2><p>Área do professor responsável e representantes autorizados da escola.</p><span class="action">Entrar na área →</span></a>
</div>
<div class="notice"><b>Versão de demonstração.</b> As telas e os fluxos estão em teste. Não use dados reais, CPF, CNPJ, senhas ou informações de estudantes nesta versão.</div>
<footer class="portal-footer">
  <span>Olimpíada Nacional de Matemática Fundamental · 2027</span>
  <a href="#" data-view="administracao">Acesso administrativo</a>
</footer>
</section>`}
function login(kind){let title=kind==='admin'?'Administração':kind==='school'?'Instituição de ensino':'Participante';let desc=kind==='admin'?'Acesso reservado à equipe organizadora.':kind==='school'?'Acesso do professor responsável ou representante autorizado.':'Acesso individual do estudante inscrito diretamente.';return `<div class="page-head"><div><a href="#" class="back" data-view="inicio">← Início</a><p class="eyebrow">PORTAL ONMF</p><h1>${title}</h1><p class="muted">${desc}</p></div></div><div class="card form"><h2 class="section-title">Entrar</h2><label class="field"><span>E-mail</span><input type="email" placeholder="seuemail@exemplo.com" disabled></label><label class="field"><span>Senha</span><input type="password" placeholder="Sua senha" disabled></label><button class="btn" disabled>Entrar</button><p class="help">A autenticação será ativada após a configuração do banco de dados e do serviço de contas. Nenhuma senha deve ser enviada pelo chat.</p><div class="notice">Esta tela é apenas uma prévia visual. O acesso real ainda não está ativo.</div></div>`}
async function loadAdminIdentity(session) {
  if (!session?.user?.id) {
    throw new Error("Sessão administrativa inválida.");
  }

  const { data: profile, error: profileError } = await supabaseClient
    .from("profiles")
    .select("id, display_name, account_type, is_active")
    .eq("id", session.user.id)
    .maybeSingle();

if (profileError) {
  console.error("ERRO AO CONSULTAR PERFIL ADMINISTRATIVO:", profileError);

  throw new Error(
    "Erro ao consultar perfil: " + profileError.message
  );
}

  if (
    !profile ||
    profile.is_active !== true ||
    !["admin_general", "admin_auxiliar"].includes(profile.account_type)
  ) {
    throw new Error(
      "Esta conta não possui autorização para acessar a administração."
    );
  }

  let permissions = [];

  if (profile.account_type === "admin_auxiliar") {
    const { data, error } = await supabaseClient
      .from("admin_permissions")
      .select("permission_key")
      .eq("user_id", session.user.id);

    if (error) {
      throw new Error(
        "Não foi possível consultar as permissões desta conta."
      );
    }

    permissions = (data || []).map(item => item.permission_key);
  }

  adminSession = session;
  adminProfile = profile;
  adminPermissions = permissions;
}
async function loadInstitutionIdentity(session) {
  if (!session?.user?.id) {
    throw new Error("Sessão institucional inválida.");
  }

  const { data: profile, error: profileError } = await supabaseClient
    .from("profiles")
    .select("id, display_name, account_type, is_active")
    .eq("id", session.user.id)
    .maybeSingle();

  if (profileError) throw profileError;

  if (
    !profile ||
    profile.account_type !== "institution" ||
    profile.is_active !== true
  ) {
    throw new Error(
      "Esta conta não possui autorização para acessar a área institucional."
    );
  }

  const { data: membership, error: membershipError } = await supabaseClient
    .from("institution_members")
    .select("institution_id, member_role, is_active")
    .eq("user_id", session.user.id)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (membershipError) throw membershipError;

  if (!membership) {
    throw new Error(
      "Não foi encontrado um vínculo institucional ativo para esta conta."
    );
  }

  const { data: institution, error: institutionError } = await supabaseClient
    .from("institutions")
    .select("id, legal_name, display_name, inep, contact_email, status")
    .eq("id", membership.institution_id)
    .maybeSingle();

  if (institutionError) throw institutionError;

  if (!institution || institution.status !== "active") {
    throw new Error("Esta instituição não está ativa.");
  }

  return {
    session,
    profile,
    membership,
    institution
  };
}

async function initializeAdminSession() {
  if (adminAuthLoading || adminAuthChecked) return;

  adminAuthLoading = true;

  try {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) throw error;

    if (data.session) {
      await loadAdminIdentity(data.session);
    } else {
      adminSession = null;
      adminProfile = null;
      adminPermissions = [];
    }

    adminAuthMessage = "";

  } catch (error) {
    adminSession = null;
    adminProfile = null;
    adminPermissions = [];

    adminAuthMessage =
      error.message || "Não foi possível verificar o acesso.";

  } finally {
    adminAuthChecked = true;
    adminAuthLoading = false;

    if (view === "administracao") {
      render();
    }
  }
}


function adminLoginScreen() {
  queueMicrotask(() => {
    const form = document.getElementById("admin-login-form");
    const message = document.getElementById("admin-login-message");

    if (!form || form.dataset.bound === "true") return;

    form.dataset.bound = "true";

    form.addEventListener("submit", async event => {
      event.preventDefault();

      const email = document
        .getElementById("admin-login-email")
        .value.trim()
        .toLowerCase();

      const password = document
        .getElementById("admin-login-password")
        .value;

      const button = form.querySelector("button[type='submit']");

            button.disabled = true;
      message.textContent = "Verificando acesso...";

      let authenticated = false;

      try {
        const { data, error } =
          await supabaseClient.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;

        authenticated = true;

        await loadAdminIdentity(data.session);

        adminAuthMessage = "";
        adminAuthChecked = true;
        adminTab = "visao";

        render();

      } catch (error) {
        if (authenticated) {
          await supabaseClient.auth.signOut();
        }

        adminSession = null;
        adminProfile = null;
        adminPermissions = [];

        message.textContent =
          error.message || "Não foi possível entrar.";

        button.disabled = false;
      }
    });
  });

  return `
    <div class="page-head">
      <div>
        <a href="#" class="back" data-view="inicio">← Início</a>
        <p class="eyebrow">ÁREA RESTRITA</p>
        <h1>Administração</h1>
        <p class="muted">
          Acesso exclusivo à equipe autorizada da ONMF.
        </p>
      </div>
    </div>

    <div class="card form">
      <h2 class="section-title">Entrar na administração</h2>

      <form id="admin-login-form">

        <label class="field">
          <span>E-mail</span>
          <input
            id="admin-login-email"
            type="email"
            autocomplete="username"
            placeholder="E-mail cadastrado"
            required
          >
        </label>

        <label class="field">
          <span>Senha</span>
          <input
            id="admin-login-password"
            type="password"
            autocomplete="current-password"
            placeholder="Sua senha"
            required
          >
        </label>

        <button class="btn" type="submit">
          Entrar
        </button>

        <p
          class="help"
          id="admin-login-message"
          aria-live="polite"
        >${escapeHtml(adminAuthMessage)}</p>

      </form>

      <p class="help">
        Somente contas administrativas ativas podem acessar esta área.
        Se você não recebeu acesso da organização, não conseguirá entrar.
      </p>
    </div>
  `;
}
function admin() {

  if (!adminAuthChecked && !adminAuthLoading) {
    queueMicrotask(initializeAdminSession);
  }

  if (adminAuthLoading || !adminAuthChecked) {
    return `
      <div class="page-head">
        <div>
          <a href="#" class="back" data-view="inicio">← Início</a>
          <p class="eyebrow">ÁREA RESTRITA</p>
          <h1>Verificando acesso...</h1>
        </div>
      </div>

      <div class="card form">
        <p class="help">
          Aguarde enquanto verificamos sua conta.
        </p>
      </div>
    `;
  }

  if (!adminSession || !adminProfile) {
    return adminLoginScreen();
  }

  // Área dos administradores auxiliares
  if (adminProfile.account_type === "admin_auxiliar") {

    return `
      <div class="page-head">
        <div>
          <a href="#" class="back" data-view="inicio">← Início</a>

          <p class="eyebrow">ÁREA RESTRITA</p>

          <h1>Área administrativa</h1>

          <p class="muted">
            Olá,
            ${escapeHtml(
              adminProfile.display_name || adminSession.user.email
            )}.
          </p>
        </div>

        <button
          class="btn light"
          id="admin-logout"
          type="button"
        >
          Sair
        </button>
      </div>

      <div class="card">
        <h2 class="section-title">Acesso autorizado</h2>

        <p>
          Seu acesso administrativo está ativo.
          Os módulos serão exibidos conforme as permissões
          atribuídas pela Administração Geral.
        </p>

        <p class="help">
          Permissões vinculadas:
          ${
            adminPermissions.length
              ? adminPermissions.map(escapeHtml).join(", ")
              : "Nenhuma permissão específica cadastrada."
          }
        </p>
      </div>
    `;
  }

 // Painel do administrador geral
  if (
  adminTab === "visao" &&
  !adminParticipantsLoaded &&
  !adminParticipantsLoading
) {
  queueMicrotask(() => loadAdminParticipants());
}

if (
  adminTab === "visao" &&
  !adminInstitutionsLoaded &&
  !adminInstitutionsLoading
) {
  queueMicrotask(() => loadAdminInstitutions());
}
if (
  adminTab === "equipe" &&
  !adminUsersLoaded &&
  !adminUsersLoading
) {
  queueMicrotask(() => loadAdminTeam());
}
if (
  adminTab === "escolas" &&
  !adminInstitutionsLoaded &&
  !adminInstitutionsLoading
) {
  queueMicrotask(() => loadAdminInstitutions());
}
  if (
  adminTab === "comunicados" &&
  !adminAnnouncementsLoaded &&
  !adminAnnouncementsLoading
) {
  queueMicrotask(() => {
    if (adminTab === "comunicados") {
      loadAdminAnnouncements();
    }

    if (adminTab === "materiais") {
      loadAdminStudyMaterials();
    }
  });
}
return `
    <div class="page-head">
      <div>
        <a href="#" class="back" data-view="inicio">← Início</a>

        <p class="eyebrow">
          ÁREA RESTRITA · ADMINISTRADOR GERAL
        </p>

        <h1>Painel administrativo</h1>

        <p class="muted">
          Bem-vindo,
          ${escapeHtml(
            adminProfile.display_name || adminSession.user.email
          )}.
        </p>
      </div>

      <button
        class="btn light"
        id="admin-logout"
        type="button"
      >
        Sair da conta
      </button>
    </div>

    <div class="notice">
      <b>Acesso autenticado.</b>
      Os dados e módulos de gestão ainda serão conectados
      gradualmente ao banco de dados.
    </div>

    <div class="stats">
      <div class="card stat">
       <span>Participantes</span>
<strong>${adminParticipantsLoaded ? adminParticipants.length : "—"}</strong>
      </div>

      <div class="card stat">
     <span>Instituições</span>
<strong>${adminInstitutionsLoaded ? adminInstitutions.length : "—"}</strong>
      </div>

      <div class="card stat">
<span>Inscrições individuais</span>
<strong>${adminParticipantsLoaded ? adminParticipants.filter(item => item.origin === "Individual").length : "—"}</strong>
      </div>

      <div class="card stat">
       <span>Inscrições institucionais</span>
<strong>${adminParticipantsLoaded ? adminParticipants.filter(item => item.origin === "Institucional").length : "—"}</strong>
      </div>
    </div>

    <nav class="menu">
      ${
        <nav class="menu">
  <button class="${adminTab === "visao" ? "active" : ""}" data-tab="visao">
    Visão geral
  </button>

  <button class="${adminTab === "escolas" ? "active" : ""}" data-tab="escolas">
    Instituições
  </button>

  <button class="${adminTab === "alunos" ? "active" : ""}" data-tab="alunos">
    Participantes
  </button>

  <button class="${adminTab === "equipe" ? "active" : ""}" data-tab="equipe">
    Administradores
  </button>

  <button class="${adminTab === "gestao" ? "active" : ""}" data-tab="gestao">
    Gestão acadêmica
  </button>

  <button class="${adminTab === "comunicados" ? "active" : ""}" data-tab="comunicados">
    Comunicados
  </button>

  <button class="${adminTab === "materiais" ? "active" : ""}" data-tab="materiais">
    Materiais de estudo
  </button>
</nav>
        .map(([key, title]) => `
          <button
            class="${adminTab === key ? "active" : ""}"
            data-tab="${key}"
          >
            ${title}
          </button>
        `)
        .join("")
      }
    </nav>

    ${adminContent()}
  `;
}

async function loadAdminTeam(force = false) {
  if (adminUsersLoading) return;
  if (adminUsersLoaded && !force) return;

  adminUsersLoading = true;
  adminTeamMessage = "";
  render();

  try {
    const { data, error } = await supabaseClient.rpc("admin_list_users");

    if (error) throw error;

    adminUsers = data || [];
    adminUsersLoaded = true;

    const { data: audit, error: auditError } = await supabaseClient
      .from("admin_audit_log")
      .select("id, action, target_type, target_id, details, created_at")
      .order("created_at", { ascending: false })
      .limit(15);

    if (auditError) {
      adminAuditRows = [];
    } else {
      adminAuditRows = audit || [];
    }

  } catch (error) {
    adminTeamMessage =
      error.message || "Não foi possível carregar a equipe administrativa.";
  } finally {
    adminUsersLoading = false;

    if (view === "administracao" && adminTab === "equipe") {
      render();
    }
  }
}


function adminTeamContent() {
  if (adminUsersLoading) {
    return `
      <div class="card">
        <p>Carregando usuários e administradores...</p>
      </div>`;
  }

  const auxiliaries = adminUsers.filter(
    user => user.account_type === "admin_auxiliar"
  );

  const candidates = adminUsers.filter(
    user => user.account_type === "individual" && user.is_active
  );

  const editingUser = adminUsers.find(
    user => user.user_id === adminEditingUserId
  );

  const userName = user =>
    escapeHtml(user.display_name || "Usuário sem nome cadastrado");

  const userId = user =>
    escapeHtml(String(user.user_id || "").slice(0, 8));

  const permissionsForm = editingUser ? `
    <div class="card" style="margin-top:18px">
      <h2 class="section-title">
        ${editingUser.account_type === "admin_auxiliar"
          ? "Editar permissões"
          : "Adicionar administrador auxiliar"}
      </h2>

      <p>
        <b>${userName(editingUser)}</b>
      </p>

      <p class="help">
        Selecione somente as atividades que esta pessoa poderá executar.
      </p>

      <form id="admin-aux-permissions-form">
        <div style="display:grid;gap:12px;margin:18px 0">
          ${ADMIN_PERMISSION_OPTIONS.map(([key, label]) => `
            <label style="display:flex;gap:10px;align-items:center">
              <input
                type="checkbox"
                name="permissions"
                value="${key}"
                ${adminEditingPermissions.includes(key) ? "checked" : ""}
              >
              <span>${label}</span>
            </label>
          `).join("")}
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn" type="submit">
            Salvar permissões
          </button>

          <button
            class="btn light"
            type="button"
            data-admin-action="cancel-edit"
          >
            Cancelar
          </button>
        </div>

        <p class="help" id="admin-team-form-message" aria-live="polite"></p>
      </form>
    </div>
  ` : "";

  return `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div>
          <h2 class="section-title">Administradores auxiliares</h2>
          <p class="help">
            Gerencie os acessos e as permissões da equipe.
          </p>
        </div>

        <button
          class="btn light"
          type="button"
          data-admin-action="refresh"
        >
          Atualizar lista
        </button>
      </div>

      ${adminTeamMessage
        ? `<div class="notice">${escapeHtml(adminTeamMessage)}</div>`
        : ""}

      <h3 style="margin-top:24px">Equipe com acesso administrativo</h3>

      ${auxiliaries.length ? `
        <div style="display:grid;gap:12px">
          ${auxiliaries.map(user => `
            <div class="card" style="padding:16px">
              <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
                <div style="min-width:0">
                  <strong>${userName(user)}</strong>
                  <p class="help">Identificação: ${userId(user)}</p>
                  <span class="pill ${user.is_active ? "" : "gold"}">
                    ${user.is_active ? "Acesso ativo" : "Acesso suspenso"}
                  </span>
                </div>

                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                  <button
                    class="btn small light"
                    type="button"
                    data-admin-action="edit"
                    data-user-id="${escapeHtml(user.user_id)}"
                    ${!user.is_active ? "disabled" : ""}
                  >
                    Permissões
                  </button>

                  <button
                    class="btn small light"
                    type="button"
                    data-admin-action="toggle"
                    data-user-id="${escapeHtml(user.user_id)}"
                    data-active="${user.is_active}"
                  >
                    ${user.is_active ? "Suspender" : "Reativar"}
                  </button>

                  <button
                    class="btn small light"
                    type="button"
                    data-admin-action="remove"
                    data-user-id="${escapeHtml(user.user_id)}"
                  >
                    Remover
                  </button>
                </div>
              </div>
            </div>
          `).join("")}
        </div>
      ` : `
        <div class="empty">
          Nenhum administrador auxiliar cadastrado.
        </div>
      `}

      <h3 style="margin-top:28px">Contas disponíveis para a equipe</h3>

      <p class="help">
        Somente contas individuais ativas podem ser promovidas
        pelas funções atualmente configuradas no banco de dados.
      </p>

      ${candidates.length ? `
        <div style="display:grid;gap:10px">
          ${candidates.map(user => `
            <div class="card" style="padding:14px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
                <div>
                  <strong>${userName(user)}</strong>
                  <p class="help">Identificação: ${userId(user)}</p>
                  <span class="pill">Conta individual</span>
                </div>

                <button
                  class="btn small"
                  type="button"
                  data-admin-action="edit"
                  data-user-id="${escapeHtml(user.user_id)}"
                >
                  Adicionar à equipe
                </button>
              </div>
            </div>
          `).join("")}
        </div>
      ` : `
        <p class="help">
          Não há outras contas individuais ativas disponíveis.
        </p>
      `}
    </div>

    ${permissionsForm}

    <div class="card" style="margin-top:18px">
      <h2 class="section-title">Histórico de atividades</h2>
      <p class="help">
        Últimas alterações administrativas registradas no sistema.
      </p>

      ${adminAuditRows.length ? `
        <div style="display:grid;gap:12px">
          ${adminAuditRows.map(item => `
            <div style="border-bottom:1px solid #e5eaf1;padding-bottom:10px">
              <strong>${escapeHtml(item.action)}</strong>
              <p class="help">
                Alvo: ${escapeHtml(item.target_type || "—")}
                · ${escapeHtml(String(item.target_id || "").slice(0, 8))}
              </p>
              <span class="help">
                ${item.created_at
                  ? new Date(item.created_at).toLocaleString("pt-BR")
                  : "Data não informada"}
              </span>
            </div>
          `).join("")}
        </div>
      ` : `
        <p class="help">
          Nenhuma atividade disponível para consulta.
        </p>
      `}
    </div>
  `;
}


let adminInstitutions = [];
let adminInstitutionsLoading = false;
let adminInstitutionsLoaded = false;
let adminInstitutionsMessage = "";
let adminEditingInstitutionId = null;
let adminInstitutionFormOpen = false;
// Gestão de participantes
let adminParticipants = [];
let adminParticipantsLoading = false;
let adminParticipantsLoaded = false;
let adminParticipantsMessage = "";
let adminParticipantsSearch = "";
let adminParticipantsLevel = "all";
let adminParticipantsOrigin = "all";
let adminParticipantsStatus = "all";
let adminSelectedParticipant = null;
// Gestão de produtos oficiais
let adminProducts = [];
let adminProductsLoading = false;
let adminProductsLoaded = false;
let adminProductsMessage = "";
let adminProductFormOpen = false;
let adminEditingProductId = null;
// Gestão acadêmica
let adminAcademicSection = "";
// Gestão de comunicados
let adminNoticeFormOpen = false;
let adminNoticeType = "text";
let adminNoticeEditingId = null;
let adminAnnouncements = [];
let adminAnnouncementsLoaded = false;
let adminAnnouncementsLoading = false;
let adminAnnouncementsMessage = "";
let adminEditingAnnouncementId = null;
// Gestão de materiais de estudo
let adminStudyMaterials = [];
let adminStudyMaterialsLoaded = false;
let adminStudyMaterialsLoading = false;
let adminStudyMaterialsMessage = "";
let adminStudyMaterialFormOpen = false;
let adminStudyMaterialEditingId = null;
// Gestão de simulados
let adminExams = [];
let adminExamsLoading = false;
let adminExamsLoaded = false;
let adminExamsMessage = "";
let adminExamFormOpen = false;
let adminEditingExamId = null;
let adminSimulationQuestions = [];
// Produtos oficiais disponíveis para participantes
let participantProducts = [];
let participantProductsLoading = false;
let participantProductsLoaded = false;
let participantProductsMessage = "";
// Simulados disponíveis para participantes
let participantSimulations = [];
let participantSimulationsLoading = false;
let participantSimulationsLoaded = false;
let participantSimulationsMessage = "";
let participantSelectedSimulation = null;
async function loadAdminInstitutions(force = false) {
  if (adminProfile?.account_type !== "admin_general") return;
  if (adminInstitutionsLoading) return;
  if (adminInstitutionsLoaded && !force) return;

  adminInstitutionsLoading = true;
  adminInstitutionsMessage = "";

  render();

  const { data, error } = await supabaseClient
    .from("institutions")
    .select(`
  id,
  legal_name,
  display_name,
  inep,
  contact_email,
  status,
  created_at
`)
    .order("created_at", { ascending: false });

  adminInstitutionsLoading = false;

  if (error) {
    adminInstitutionsMessage =
      error.message || "Não foi possível carregar as instituições.";

    adminInstitutionsLoaded = false;
    render();
    return;
  }

  adminInstitutions = data || [];
  adminInstitutionsLoaded = true;

  render();
}
async function loadAdminParticipants(force = false) {
  if (adminProfile?.account_type !== "admin_general") return;
  if (adminParticipantsLoading) return;
  if (adminParticipantsLoaded && !force) return;

  adminParticipantsLoading = true;
  adminParticipantsMessage = "";

  render();

  const [individualResult, institutionalResult] = await Promise.all([
    supabaseClient
      .from("individual_registrations")
      .select(`
        id,
        full_name,
        email,
        level,
        school_year,
        registration_status,
        registration_lot,
        created_at
      `),

    supabaseClient
      .from("institution_students")
      .select(`
        id,
        full_name,
        level,
        school_year,
        registration_status,
        registration_code,
        created_at,
        institution:institutions (
          legal_name,
          display_name
        )
      `)
  ]);

  adminParticipantsLoading = false;

  if (individualResult.error || institutionalResult.error) {
    adminParticipantsMessage =
      individualResult.error?.message ||
      institutionalResult.error?.message ||
      "Não foi possível carregar os participantes.";

    adminParticipantsLoaded = false;
    render();
    return;
  }

  const individualParticipants = (individualResult.data || []).map(item => ({
    ...item,
    origin: "Individual",
    institution_name: null
  }));

  const institutionalParticipants = (institutionalResult.data || []).map(item => ({
    ...item,
    email: null,
    registration_lot: null,
    origin: "Institucional",
    institution_name:
      item.institution?.display_name ||
      item.institution?.legal_name ||
      "Instituição não identificada"
  }));

  adminParticipants = [
    ...individualParticipants,
    ...institutionalParticipants
  ].sort((a, b) => {
    return new Date(b.created_at || 0) - new Date(a.created_at || 0);
  });

  adminParticipantsLoaded = true;

  render();
}

function adminInstitutionForm() {
  const institution = adminEditingInstitutionId
    ? adminInstitutions.find(
        item => item.id === adminEditingInstitutionId
      )
    : null;

  if (adminEditingInstitutionId && !institution) {
    return `<div class="card">Instituição não encontrada.</div>`;
  }

  return `
    <div class="card form">
      <div class="row" style="justify-content:space-between">
        <h2 class="section-title">
          ${institution ? "Editar instituição" : "Cadastrar escola"}
        </h2>

        <button
          type="button"
          class="btn light small"
          data-institution-action="cancel"
        >
          Voltar
        </button>
      </div>

      <form id="admin-institution-form">

        <label class="field">
          <span>Nome oficial da instituição *</span>
          <input
            name="legal_name"
            type="text"
            required
            maxlength="200"
            value="${escapeHtml(institution?.legal_name || "")}"
            placeholder="Nome oficial da escola"
          >
        </label>

        <label class="field">
          <span>Nome de exibição</span>
          <input
            name="display_name"
            type="text"
            maxlength="200"
            value="${escapeHtml(institution?.display_name || "")}"
            placeholder="Nome pelo qual a escola é conhecida"
          >
        </label>

<label class="field">
  <span>E-mail do professor responsável *</span>
  <input
    name="contact_email"
    type="email"
    required
    maxlength="254"
    value="${escapeHtml(institution?.contact_email || "")}"
    placeholder="professor@escola.com.br"
  >
</label>

<label class="field">
  <span>Código INEP</span>
  <input
    name="inep"
    type="text"
    maxlength="20"
    value="${escapeHtml(institution?.inep || "")}"
    placeholder="Informe o código INEP da instituição"
  >
</label>

<label class="field">
  <span>Situação</span>
  <select name="status">
    <option value="pending" ${!institution || institution.status === "pending" ? "selected" : ""}>Pendente</option>
    <option value="active" ${institution?.status === "active" ? "selected" : ""}>Ativa</option>
    <option value="suspended" ${institution?.status === "suspended" ? "selected" : ""}>Suspensa</option>
    <option value="closed" ${institution?.status === "closed" ? "selected" : ""}>Encerrada</option>
  </select>
</label>

<button class="btn" type="submit">
  ${institution ? "Salvar alterações" : "Cadastrar instituição"}
</button>

<p class="help" id="admin-institution-message" aria-live="polite"></p>
</form>
</div>
`;
}
async function loadAdminProducts(force = false) {
  if (adminProfile?.account_type !== "admin_general") return;
  if (adminProductsLoading) return;
  if (adminProductsLoaded && !force) return;

  adminProductsLoading = true;
  adminProductsMessage = "";

  render();

  const { data, error } = await supabaseClient
    .from("official_products")
    .select(`
      id,
      name,
      description,
      price,
      image_url,
      sizes,
      purchase_url,
      is_active,
      created_at,
      updated_at
    `)
    .order("created_at", { ascending: false });

  adminProductsLoading = false;

  if (error) {
    adminProductsMessage =
      error.message || "Não foi possível carregar os produtos.";

    adminProductsLoaded = false;
    render();
    return;
  }

  adminProducts = data || [];
  adminProductsLoaded = true;

  render();
}
async function loadAdminAnnouncements(force = false) {
  if (adminProfile?.account_type !== "admin_general") return;
  if (adminAnnouncementsLoading) return;
  if (adminAnnouncementsLoaded && !force) return;

  adminAnnouncementsLoading = true;
  adminAnnouncementsMessage = "";

  render();

  const { data, error } = await supabaseClient
    .from("announcements")
    .select(`
      id,
      type,
      title,
      message,
      image_url,
      caption,
      is_published,
      created_at,
      updated_at
    `)
    .order("created_at", { ascending: false });

  adminAnnouncementsLoading = false;

  if (error) {
    adminAnnouncementsMessage =
      error.message || "Não foi possível carregar os comunicados.";

    adminAnnouncementsLoaded = false;
    render();
    return;
  }

  adminAnnouncements = data || [];
  adminAnnouncementsLoaded = true;

  render();
}
async function loadAdminStudyMaterials(force = false) {
  if (adminProfile?.account_type !== "admin_general") return;
  if (adminStudyMaterialsLoading) return;
  if (adminStudyMaterialsLoaded && !force) return;

  adminStudyMaterialsLoading = true;
  adminStudyMaterialsMessage = "";

  render();

  const { data, error } = await supabaseClient
    .from("study_materials")
    .select(`
      id,
      title,
      description,
      material_type,
      content_url,
      content_text,
      is_published,
      created_at
    `)
    .order("created_at", { ascending: false });

  adminStudyMaterialsLoading = false;

  if (error) {
    adminStudyMaterialsMessage =
      error.message || "Não foi possível carregar os materiais.";

    adminStudyMaterialsLoaded = false;
    render();
    return;
  }

  adminStudyMaterials = data || [];
  adminStudyMaterialsLoaded = true;

  render();
}
async function loadAdminExams(force = false) {
  if (adminProfile?.account_type !== "admin_general") return;
  if (adminExamsLoading) return;
  if (adminExamsLoaded && !force) return;

  adminExamsLoading = true;
  adminExamsMessage = "";

  render();

  const { data, error } = await supabaseClient
    .from("official_exams")
    .select(`
      id,
      title,
      level,
      description,
      questions,
            is_active,
      created_at,
      updated_at
    `)
    .order("created_at", { ascending: false });

  adminExamsLoading = false;

  if (error) {
    adminExamsMessage =
      error.message || "Não foi possível carregar os simulados.";

    adminExamsLoaded = false;
    render();
    return;
  }

  adminExams = data || [];
  adminExamsLoaded = true;

  render();
}
async function loadParticipantProducts(force = false) {
  if (!participantSession) return;
  if (participantProductsLoading) return;
  if (participantProductsLoaded && !force) return;

  participantProductsLoading = true;
  participantProductsMessage = "";

  render();

  const { data, error } = await supabaseClient
    .from("official_products")
    .select(`
      id,
      name,
      description,
      price,
      image_url,
      sizes,
      purchase_url
    `)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  participantProductsLoading = false;

  if (error) {
    participantProductsMessage =
      error.message || "Não foi possível carregar os produtos.";

    participantProductsLoaded = false;
    render();
    return;
  }

  participantProducts = data || [];
  participantProductsLoaded = true;

  render();
}

async function loadParticipantSimulations(force = false) {
  console.log("FUNÇÃO DE SIMULADOS FOI CHAMADA");
  if (!participantSession || !participantRegistration) return;
  if (participantSimulationsLoading) return;
  if (participantSimulationsLoaded && !force) return;

  participantSimulationsLoading = true;
  participantSimulationsMessage = "";

  render();

  try {
    console.log("Nível do participante ao carregar simulados:", participantRegistration.level);
    const { data, error } = await supabaseClient.rpc(
      "get_active_simulations",
      {
        p_level: participantRegistration.level
      }
    );

    if (error) throw error;

    participantSimulations = data || [];
    participantSimulationsLoaded = true;

  } catch (error) {
    console.error("Erro ao carregar simulados:", error);

    participantSimulationsMessage =
      error.message || "Não foi possível carregar os simulados.";

    participantSimulationsLoaded = false;

  } finally {
    participantSimulationsLoading = false;
    render();
  }
}

function adminContent(){
if (adminTab === "escolas") {
    if (adminInstitutionFormOpen) {
    return adminInstitutionForm();
  }
  if (adminInstitutionsLoading) {
    return `
      <div class="card">
        <p>Carregando instituições...</p>
      </div>
    `;
  }

  return `
    <div class="card">
      <div class="row" style="justify-content:space-between;align-items:center">
        <div>
          <h2 class="section-title">Instituições cadastradas</h2>
          <p class="help">Gerencie as escolas registradas na ONMF.</p>
        </div>

        <button class="btn small" data-institution-action="new">
          + Cadastrar escola
        </button>
      </div>

      ${
        adminInstitutionsMessage
          ? `<p class="help">${escapeHtml(adminInstitutionsMessage)}</p>`
          : ""
      }

      ${
        adminInstitutions.length
          ? `
            <div class="table-wrap">
              <table class="table">
                <tr>
               <th>Instituição</th>
<th>Código INEP</th>
<th>E-mail do professor responsável</th>
<th>Status</th>
<th>Ação</th>
                </tr>

                ${adminInstitutions.map(institution => `
                  <tr>
                   <td>${escapeHtml(institution.display_name || institution.legal_name)}</td>
<td>${escapeHtml(institution.inep || "Não informado")}</td>
<td>${escapeHtml(institution.contact_email || "Não informado")}</td>
<td>${escapeHtml(institution.status)}</td>
                    <td>
  <div class="row" style="gap:6px;flex-wrap:wrap">
    <button
      class="btn light small"
      data-institution-action="edit"
      data-institution-id="${institution.id}"
    >
      Editar
    </button>

    <button
      class="btn light small"
      data-institution-action="delete"
      data-institution-id="${institution.id}"
    >
      Excluir
    </button>
  </div>
</td>
                  </tr>
                `).join("")}
              </table>
            </div>
          `
          : `
            <div class="empty">
              Nenhuma instituição cadastrada até o momento.
            </div>
          `
      }
    </div>
  `;
}
function adminStudyMaterialForm(material = null) {
  return `
    <div class="card">
      <h3 class="section-title">
        ${material ? "Editar material" : "Novo material"}
      </h3>

      <form id="admin-study-material-form">
        <label class="field">
          <span>Título do material *</span>
          <input
            name="title"
            type="text"
            required
            maxlength="200"
            value="${escapeHtml(material?.title || "")}"
            placeholder="Ex.: Introdução à Matemática"
          >
        </label>

        <label class="field">
          <span>Descrição</span>
          <textarea
            name="description"
            rows="3"
            placeholder="Descreva brevemente o conteúdo"
          >${escapeHtml(material?.description || "")}</textarea>
        </label>

        <label class="field">
  <span>Tipo de material *</span>
  <select name="material_type" id="studyMaterialType" required>
    <option value="pdf" ${material?.material_type === "pdf" ? "selected" : ""}>PDF</option>
    <option value="video" ${material?.material_type === "video" ? "selected" : ""}>Vídeo</option>
    <option value="link" ${material?.material_type === "link" ? "selected" : ""}>Link externo</option>
    <option value="text" ${material?.material_type === "text" ? "selected" : ""}>Texto escrito</option>
  </select>
</label>

<div id="study-material-content-field">
  ${adminStudyMaterialContentField(material)}
</div>
<label class="field">
  <span>Disponibilidade</span>
  <select name="is_published">
    <option value="true" ${material?.is_published !== false ? "selected" : ""}>
      Publicado para as instituições
    </option>
    <option value="false" ${material?.is_published === false ? "selected" : ""}>
      Salvar sem publicar
    </option>
  </select>
</label>
        <div class="form-actions">
          <button class="btn btn-primary" type="submit">
            Salvar material
          </button>
          <button
            class="btn btn-secondary"
            type="button"
            data-action="cancel-study-material"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  `;
}
if (adminTab === "gestao") {

if (adminAcademicSection === "simulados") {
  if (adminExamsLoading) {
    return `
      <div class="card">
        <h2 class="section-title">Gestão de simulados</h2>
        <p class="muted">Carregando simulados...</p>
      </div>
    `;
  }
if (adminExamFormOpen) {
  return adminExamForm();
}
  if (adminExamsMessage) {
    return `
      <div class="card">
        <button class="btn light" data-academic-action="back">
          Voltar à Gestão Acadêmica
        </button>
        <h2 class="section-title">Gestão de simulados</h2>
        <p class="help">${escapeHtml(adminExamsMessage)}</p>
        <button class="btn light" data-exam-action="refresh">
          Tentar novamente
        </button>
      </div>
    `;
  }

  return `
    <div class="card">
      <button class="btn light" data-academic-action="back">
        Voltar à Gestão Acadêmica
      </button>

      <div class="section-header">
        <div>
          <h2 class="section-title">Gestão de simulados</h2>
          <p class="muted">
            Cadastre e disponibilize simulados de estudo para os participantes da ONMF 2027.
          </p>
        </div>

        <button class="btn" data-exam-action="new">
          + Criar simulado
        </button>
      </div>

      ${
        adminExams.length
          ? `
            <div class="list">
              ${adminExams.map(exam => `
                <div class="list-item">
                  <div>
                    <strong>${escapeHtml(exam.title)}</strong>
                    <p class="muted">
                      ${escapeHtml(exam.level || "Nível não informado")}
                    </p>
                    <span class="status">
                      ${exam.is_active ? "Ativo" : "Inativo"}
                                           <button
  class="btn light small"
  data-exam-action="edit"
  data-exam-id="${exam.id}"
>
  Editar simulado
</button>

<button
  class="btn light small"
  data-exam-action="delete"
  data-exam-id="${exam.id}"
>
  Excluir simulado
</button>
                    </span>
                  </div>
                </div>
              `).join("")}
            </div>
          `
          : `
            <div class="empty">
              Nenhum simulado cadastrado. Utilize o botão acima para adicionar o primeiro.
            </div>
          `
      }
    </div>
  `;
}
  if (adminAcademicSection === "premiacoes") {
    return `
      <div class="card">
        <button class="btn light" data-academic-action="back">
          Voltar à Gestão Acadêmica
        </button>
        <h2 class="section-title">Gestão de premiações</h2>
        <p class="muted">
          Área de gerenciamento de resultados, medalhas e menções honrosas.
        </p>
      </div>
    `;
  }

  if (adminAcademicSection === "certificados") {
    return `
      <div class="card">
        <button class="btn light" data-academic-action="back">
          Voltar à Gestão Acadêmica
        </button>
        <h2 class="section-title">Gestão de certificados</h2>
        <p class="muted">
          Área de emissão e disponibilização dos certificados.
        </p>
      </div>
    `;
  }

  return `
    <div class="grid" style="grid-template-columns:repeat(2,1fr);gap:16px">

      <div class="card">
        <h2 class="section-title">Simulados</h2>
        <p class="muted">Cadastre e disponibilize simulados de estudo para os participantes da ONMF 2027.</p>
        <button class="btn light" data-academic-action="simulados">
          Gerenciar simulados
        </button>
      </div>

      <div class="card">
        <h2 class="section-title">Premiações</h2>
        <p class="muted">Gerencie resultados, medalhas e menções honrosas.</p>
        <button class="btn light" data-academic-action="premiacoes">
          Gerenciar premiações
        </button>
      </div>

      <div class="card">
        <h2 class="section-title">Certificados</h2>
        <p class="muted">Organize a emissão e a disponibilização.</p>
        <button class="btn light" data-academic-action="certificados">
          Gerenciar certificados
        </button>
      </div>

    </div>
  `;
}
  if (adminTab === "produtos") {
  if (adminProductsLoading) {
    return `
      <div class="card">
        <p>Carregando produtos oficiais...</p>
      </div>
    `;
  }

  if (adminProductsMessage) {
    return `
      <div class="card">
        <h2 class="section-title">Gestão de produtos oficiais</h2>
        <p class="help">${escapeHtml(adminProductsMessage)}</p>
        <button class="btn light" data-products-action="refresh">
          Tentar novamente
        </button>
      </div>
    `;
  }

  return adminProductFormOpen
  ? adminProductForm()
  : adminProductsContent();
}
if (adminTab === "alunos") {
  if (adminParticipantsLoading) {
    return `
      <div class="card">
        <p>Carregando participantes...</p>
      </div>
    `;
  }

  if (adminParticipantsMessage) {
    return `
      <div class="card">
        <h2 class="section-title">Gestão de participantes</h2>
        <p class="help">${escapeHtml(adminParticipantsMessage)}</p>
        <button class="btn light" data-participants-action="refresh">
          Tentar novamente
        </button>
      </div>
    `;
  }

  return adminParticipantsContent();
}  
if(adminTab==='equipe') return adminTeamContent(); `<div class="split"><div class="card"><h2 class="section-title">Equipe administrativa</h2><div class="empty">Nenhum administrador auxiliar cadastrado nesta demonstração.</div></div><div class="card"><h2 class="section-title">Níveis de permissão</h2><p><b>Administrador geral</b><br><span class="muted">Acesso total, inclusive gestão da equipe.</span></p><p><b>Administrador auxiliar</b><br><span class="muted">Permissões definidas pelo administrador geral.</span></p><button class="btn" disabled>+ Convidar administrador</button></div></div>`;
if (adminTab === "materiais") {
  return `
    <div class="card">
      <h2 class="section-title">Materiais de estudo</h2>

      <p class="muted">
        Publique PDFs, vídeos, links e conteúdos escritos
        para disponibilização às instituições.
      </p>
<button
  class="btn btn-primary"
  type="button"
  data-action="new-study-material"
>
  + Adicionar material
</button>
${
  adminStudyMaterialFormOpen
    ? adminStudyMaterialForm(
        adminStudyMaterials.find(
          item => item.id === adminStudyMaterialEditingId
        ) || null
      )
    : ""
}
      ${
        adminStudyMaterialsLoading
          ? `<div class="empty">Carregando materiais...</div>`
          : adminStudyMaterialsMessage
            ? `<div class="empty">${escapeHtml(adminStudyMaterialsMessage)}</div>`
            : adminStudyMaterials.length === 0
              ? `<div class="empty">Nenhum material cadastrado até o momento.</div>`
              : `
                <div class="list">
                  ${adminStudyMaterials.map(material => `
                    <div class="list-item">
                      <strong>${escapeHtml(material.title)}</strong>

                      <p class="muted">
                        ${escapeHtml(material.description || "Sem descrição.")}
                      </p>

                      <small>
  Tipo: ${
    ({
      pdf: "PDF",
      video: "Vídeo",
      link: "Link",
      text: "Texto"
    })[material.material_type] || material.material_type
  }
  |
  ${material.is_published ? "Publicado" : "Não publicado"}
</small>

<div class="form-actions">
  <button
    class="btn btn-secondary"
    type="button"
    data-action="edit-study-material"
    data-material-id="${material.id}"
  >
    Editar
  </button>

  <button
    class="btn btn-secondary"
    type="button"
    data-action="delete-study-material"
    data-material-id="${material.id}"
  >
    Excluir
  </button>
</div>
                    </div>
                  `).join("")}
                </div>
              `
      }
    </div>
  `;
}
  if (adminTab === "comunicados") {
  return `
    <div class="card">
      <div class="section-head">
        <div>
          <h2 class="section-title">Comunicados</h2>
          <p class="muted">
            Crie e publique avisos oficiais da ONMF para participantes
            e instituições de ensino.
          </p>
        </div>

        <button
          class="btn btn-primary"
          type="button"
          data-notice-action="new"
        >
          + Novo comunicado
        </button>
      </div>

      ${adminNoticeFormOpen ? `
<form id="admin-announcement-form" class="card" style="margin-top:20px">
  <h3>${adminNoticeEditingId ? "Editar comunicado" : "Novo comunicado"}</h3>

          <p class="muted">
            Escolha como deseja criar seu comunicado.
          </p>

          <div class="actions" style="margin:16px 0">
            <button
              type="button"
              class="btn ${adminNoticeType === "text" ? "btn-primary" : "btn-secondary"}"
              data-notice-type="text"
            >
              <span>✎</span> Por texto
            </button>

            <button
              type="button"
              class="btn ${adminNoticeType === "image" ? "btn-primary" : "btn-secondary"}"
              data-notice-type="image"
            >
              <span>▧</span> Por imagem
            </button>
          </div>

          <div class="field">
            <label>Título do comunicado</label>
            <input
  type="text"
  id="noticeTitle"
  name="title"
  placeholder="Digite o título do comunicado"
  required
>
          </div>

          ${adminNoticeType === "text" ? `
            <div class="field">
              <label>Mensagem</label>
              <textarea
  id="noticeMessage"
  name="message"
  rows="6"
  placeholder="Escreva o conteúdo do comunicado..."
  required
></textarea>
            </div>
          ` : `
            <div class="field">
              <label>Imagem do comunicado</label>
             <input
  type="file"
  id="noticeImage"
  name="image"
  accept="image/jpeg,image/png,image/webp"
  required
>
              <p class="muted">
                Selecione a imagem que deseja utilizar no comunicado.
              </p>
            </div>

            <div class="field">
              <label>Legenda (opcional)</label>
              <textarea
  id="noticeCaption"
  name="caption"
  rows="3"
  placeholder="Escreva uma legenda para a imagem..."
></textarea>
            </div>
          `}

          <div class="actions" style="margin-top:18px">
<button
  type="submit"
  class="btn btn-primary"
>
  ${adminNoticeEditingId ? "Salvar alterações" : "Salvar comunicado"}
</button>

            <button
              type="button"
              class="btn btn-secondary"
              data-notice-action="cancel"
            >
              Cancelar
            </button>
          </div>
                </form>
      ` : ""}

      <div style="margin-top:20px">
  ${adminAnnouncementsLoading ? `
    <div class="empty">Carregando comunicados...</div>
  ` : adminAnnouncementsMessage ? `
    <div class="empty">${adminAnnouncementsMessage}</div>
  ` : adminAnnouncements.length === 0 ? `
    <div class="empty">Nenhum comunicado cadastrado até o momento.</div>
  ` : `
    <div class="list">
      ${adminAnnouncements.map(notice => `
  <div class="list-item">
    <div>
      <strong>${notice.title}</strong>
      <p class="muted">
        ${notice.type === "text" ? "Comunicado por texto" : "Comunicado por imagem"}
        · ${notice.is_published ? "Publicado" : "Não publicado"}
      </p>

      <div class="actions" style="margin-top:10px">
        <button
          type="button"
          class="btn btn-secondary"
          data-notice-action="edit"
          data-notice-id="${notice.id}"
        >
          Editar
        </button>
        <button
          type="button"
          class="btn btn-secondary"
          data-notice-action="delete"
          data-notice-id="${notice.id}"
        >
          Excluir
        </button>
        ${!notice.is_published ? `
          <button
            type="button"
            class="btn btn-primary"
            data-notice-action="publish"
            data-notice-id="${notice.id}"
          >
            Publicar
          </button>
        ` : ""}
      </div>
    </div>
  </div>
`).join("")}
    </div>
  `}
</div>
    </div>
  `;
}
  if(adminTab==='inscricoes')return `<div class="grid" style="grid-template-columns:repeat(2,1fr)"><div class="card"><h2 class="section-title">Inscrições individuais</h2><span class="pill gold">Controle administrativo</span><p class="help">Abrir ou encerrar o recebimento, consultar registros sincronizados e acompanhar lotes.</p><button class="btn light" disabled>Configurar inscrições</button></div><div class="card"><h2 class="section-title">Inscrições institucionais</h2><span class="pill gold">Controle administrativo</span><p class="help">Gerenciar solicitações, aprovar escolas e controlar o prazo institucional.</p><button class="btn light" disabled>Configurar instituições</button></div></div>`;
if(adminTab==='integracoes')return `<div class="card"><h2 class="section-title">Integração com Google Forms e Sheets</h2><p>Fluxo planejado: Google Forms → Google Sheets → sincronização segura com o banco de dados do Portal ONMF.</p><ol class="help"><li>Identificar os formulários individuais e institucionais existentes.</li><li>Verificar as colunas e os campos das planilhas de respostas.</li><li>Configurar uma integração autenticada, sem expor credenciais no navegador.</li><li>Testar importação e prevenção de inscrições duplicadas.</li></ol><div class="notice">Não cole aqui chaves privadas, tokens ou senhas do Google. A integração ainda não está conectada.</div></div>`;
return `<div class="grid" style="grid-template-columns:repeat(2,1fr)"><div class="card"><h2 class="section-title">Gestão de instituições</h2><p class="muted">Cadastro manual, responsáveis, representantes e listas de estudantes.</p><button class="btn light" data-tab="escolas">Ver instituições</button></div><div class="card"><h2 class="section-title">Gestão de participantes</h2><p class="muted">Organização separada das inscrições individuais e institucionais.</p><button class="btn light" data-tab="alunos">Ver participantes</button></div><div class="card"><h2 class="section-title">Equipe e permissões</h2><p class="muted">Você será o administrador geral; os auxiliares terão permissões limitadas.</p><button class="btn light" data-tab="equipe">Gerenciar equipe</button></div><div class="card">
  <h2 class="section-title">Produtos oficiais</h2>
  <p class="muted">
    Cadastro e gerenciamento de camisas e outros produtos oficiais da ONMF.
  </p>
  <button class="btn light" data-tab="produtos">
    Gerenciar produtos
  </button>
</div></div>`}
function adminStudyMaterialContentField(material = null) {
  const type = material?.material_type || "pdf";

  if (type === "pdf") {
    return `
      <label class="field">
        <span>Arquivo PDF *</span>
        <input
          type="file"
          name="content_file"
          accept="application/pdf,.pdf"
          ${material?.content_url ? "" : "required"}
        >
        ${
          material?.content_url
            ? `<small>Já existe um PDF cadastrado. Selecione outro somente se quiser substituí-lo.</small>`
            : ""
        }
      </label>
    `;
  }

  if (type === "video" || type === "link") {
    return `
      <label class="field">
        <span>${type === "video" ? "Link do vídeo no YouTube *" : "Endereço do link *"}</span>
        <input
          type="url"
          name="content_url"
          required
          value="${escapeHtml(material?.content_url || "")}"
          placeholder="${type === "video" ? "https://www.youtube.com/watch?v=..." : "https://..."}"
        >
      </label>
    `;
  }

  return `
    <label class="field">
      <span>Conteúdo escrito *</span>
      <textarea
        name="content_text"
        rows="8"
        required
        placeholder="Digite o conteúdo do material..."
      >${escapeHtml(material?.content_text || "")}</textarea>
    </label>
  `;
}

function school() {
  queueMicrotask(() => {
    const form = document.getElementById("institution-login-form");
    const message = document.getElementById("institution-login-message");

    if (!form || form.dataset.bound === "true") return;

    form.dataset.bound = "true";

    form.addEventListener("submit", async event => {
      event.preventDefault();

      const email = form.querySelector('[name="email"]').value
        .trim()
        .toLowerCase();

      const password = form.querySelector('[name="password"]').value;
      const button = form.querySelector('button[type="submit"]');

      button.disabled = true;
      message.textContent = "Verificando acesso...";

      let authenticated = false;

      try {
        const { data, error } =
          await supabaseClient.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;

        authenticated = true;

        const identity = await loadInstitutionIdentity(data.session);

        institutionSession = identity.session;
        institutionProfile = identity.profile;
        institutionMembership = identity.membership;
        institutionData = identity.institution;
        institutionAuthMessage = "";

        message.textContent =
          "Acesso institucional validado com sucesso.";
render();
        
      } catch (error) {
        if (authenticated) {
          await supabaseClient.auth.signOut();
        }

        institutionSession = null;
        institutionProfile = null;
        institutionMembership = null;
        institutionData = null;

        message.textContent =
          error.message || "Não foi possível entrar.";

        button.disabled = false;
      }
    });
  });

  return `
    <div class="page-head">
      <div>
        <a href="#" class="back" data-view="inicio">← Início</a>
        <p class="eyebrow">ÁREA INSTITUCIONAL</p>
        <h1>Instituição de ensino</h1>
        <p class="muted">
          Acesso do professor responsável e dos representantes autorizados.
        </p>
      </div>
    </div>

    <div class="card form">
      <h2 class="section-title">Acesso da instituição</h2>

      <form id="institution-login-form">
        <label class="field">
          <span>E-mail cadastrado</span>
          <input name="email" type="email" required
            autocomplete="username"
            placeholder="professor@escola.edu.br">
        </label>

        <label class="field">
          <span>Senha</span>
          <input name="password" type="password" required
            autocomplete="current-password"
            placeholder="Sua senha">
        </label>

        <button class="btn" type="submit">Entrar</button>

        <p class="help" id="institution-login-message"
          aria-live="polite"></p>
      </form>

      <p class="help">
        O acesso é destinado ao professor responsável e aos representantes
        autorizados pela instituição.
      </p>
    </div>
  `;
}

function adminParticipantsContent() {
    if (adminSelectedParticipant) {
    const item = adminSelectedParticipant;

    const registrationDate = item.created_at
      ? new Date(item.created_at).toLocaleString("pt-BR")
      : "Não informada";

    return `
      <div class="card">
        <div class="row" style="justify-content:space-between;align-items:center">
          <div>
            <h2 class="section-title">Detalhes do participante</h2>
            <p class="help">Informações da inscrição na ONMF 2027.</p>
          </div>

          <button class="btn light small" data-participant-action="back">
            Voltar à lista
          </button>
        </div>

        <div class="card">
          <p class="muted">Nome completo</p>
          <h2>${escapeHtml(item.full_name || "Não informado")}</h2>
        </div>

        <div class="grid" style="grid-template-columns:repeat(2,1fr)">
          <div class="card">
            <p class="muted">E-mail</p>
            <p><b>${escapeHtml(item.email || "Não informado")}</b></p>
          </div>

          <div class="card">
            <p class="muted">Nível</p>
            <p><b>${escapeHtml(item.level || "Não informado")}</b></p>
          </div>

          <div class="card">
            <p class="muted">Ano escolar</p>
            <p><b>${escapeHtml(item.school_year || "Não informado")}</b></p>
          </div>

          <div class="card">
            <p class="muted">Origem</p>
            <p><b>${escapeHtml(item.origin || "Não informada")}</b></p>
          </div>

          <div class="card">
            <p class="muted">Instituição</p>
            <p><b>${escapeHtml(item.institution_name || "—")}</b></p>
          </div>

          <div class="card">
            <p class="muted">Situação da inscrição</p>
            <p><b>${escapeHtml(item.registration_status || "Não informada")}</b></p>
          </div>

          <div class="card">
            <p class="muted">Lote de inscrição</p>
            <p><b>${escapeHtml(item.registration_lot || "—")}</b></p>
          </div>

          <div class="card">
            <p class="muted">Data de inscrição</p>
            <p><b>${escapeHtml(registrationDate)}</b></p>
          </div>
        </div>
      </div>
    `;
  }
  const total = adminParticipants.length;

  const individuais = adminParticipants.filter(
    item => item.origin === "Individual"
  ).length;

  const institucionais = adminParticipants.filter(
    item => item.origin === "Institucional"
  ).length;

  const n1 = adminParticipants.filter(item => item.level === "N1").length;
  const n2 = adminParticipants.filter(item => item.level === "N2").length;
  const n3 = adminParticipants.filter(item => item.level === "N3").length;
const filteredParticipants = adminParticipants.filter(item => {
  const search = adminParticipantsSearch.trim().toLowerCase();

  const matchesSearch =
    !search ||
    (item.full_name || "").toLowerCase().includes(search) ||
    (item.email || "").toLowerCase().includes(search) ||
    (item.institution_name || "").toLowerCase().includes(search);

  const matchesLevel =
    adminParticipantsLevel === "all" ||
    item.level === adminParticipantsLevel;

  const matchesOrigin =
    adminParticipantsOrigin === "all" ||
    item.origin === adminParticipantsOrigin;

  const matchesStatus =
    adminParticipantsStatus === "all" ||
    item.registration_status === adminParticipantsStatus;

  return matchesSearch && matchesLevel && matchesOrigin && matchesStatus;
});

const availableStatuses = [
  ...new Set(adminParticipants.map(item => item.registration_status).filter(Boolean))
];
  
  return `
    <div class="card">
      <div class="row" style="justify-content:space-between;align-items:center">
        <div>
          <h2 class="section-title">Gestão de participantes</h2>
          <p class="help">Consulte e acompanhe os estudantes inscritos na ONMF 2027.</p>
        </div>

        <button class="btn light small" data-participants-action="refresh">
          Atualizar dados
        </button>
      </div>

      <div class="grid" style="grid-template-columns:repeat(2,1fr)">
        <div class="card">
          <p class="muted">Total de participantes</p>
          <h2>${total}</h2>
        </div>
        <div class="card">
          <p class="muted">Inscrições individuais</p>
          <h2>${individuais}</h2>
        </div>
        <div class="card">
          <p class="muted">Inscrições institucionais</p>
          <h2>${institucionais}</h2>
        </div>
        <div class="card">
          <p class="muted">Distribuição por nível</p>
          <p><b>N1:</b> ${n1} &nbsp; <b>N2:</b> ${n2} &nbsp; <b>N3:</b> ${n3}</p>
        </div>
      </div>
    </div>

    <div class="card">
      <h2 class="section-title">Lista de participantes</h2>
      <p class="help">Os registros individuais e institucionais serão apresentados juntos nesta tabela.</p>
<div class="grid" style="grid-template-columns:repeat(2,1fr);gap:12px;margin:18px 0">

  <label class="field">
    <span>Pesquisar participante</span>
    <input
      type="search"
      id="participants-search"
      placeholder="Nome, e-mail ou instituição"
      value="${escapeHtml(adminParticipantsSearch)}"
    >
  </label>

  <label class="field">
    <span>Nível</span>
    <select id="participants-level">
      <option value="all" ${adminParticipantsLevel === "all" ? "selected" : ""}>Todos os níveis</option>
      <option value="N1" ${adminParticipantsLevel === "N1" ? "selected" : ""}>N1</option>
      <option value="N2" ${adminParticipantsLevel === "N2" ? "selected" : ""}>N2</option>
      <option value="N3" ${adminParticipantsLevel === "N3" ? "selected" : ""}>N3</option>
    </select>
  </label>

  <label class="field">
    <span>Origem da inscrição</span>
    <select id="participants-origin">
      <option value="all" ${adminParticipantsOrigin === "all" ? "selected" : ""}>Todas as origens</option>
      <option value="Individual" ${adminParticipantsOrigin === "Individual" ? "selected" : ""}>Individual</option>
      <option value="Institucional" ${adminParticipantsOrigin === "Institucional" ? "selected" : ""}>Institucional</option>
    </select>
  </label>

  <label class="field">
    <span>Situação</span>
    <select id="participants-status">
      <option value="all" ${adminParticipantsStatus === "all" ? "selected" : ""}>Todas as situações</option>
      ${availableStatuses.map(status => `
        <option value="${escapeHtml(status)}" ${adminParticipantsStatus === status ? "selected" : ""}>
          ${escapeHtml(status)}
        </option>
      `).join("")}
    </select>
  </label>

</div>

<p class="help">
  Exibindo ${filteredParticipants.length} de ${total} participantes.
</p>

     ${
  filteredParticipants.length
    ? `
            <div class="table-wrap">
              <table class="table">
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Nível</th>
                  <th>Ano escolar</th>
                  <th>Origem</th>
                  <th>Situação</th>
                  <th>Ações</th>
                </tr>

                ${filteredParticipants.map(item => `
                  <tr>
                    <td>${escapeHtml(item.full_name || "Não informado")}</td>
                    <td>${escapeHtml(item.email || "—")}</td>
                    <td>${escapeHtml(item.level || "—")}</td>
                    <td>${escapeHtml(item.school_year || "—")}</td>
                    <td>${escapeHtml(item.origin)}</td>
                    <td>${escapeHtml(item.registration_status || "—")}</td>
                    <td>
  <button
    class="btn light small"
    data-participant-action="view"
    data-participant-id="${escapeHtml(item.id)}"
  >
    Visualizar
  </button>
</td>
                  </tr>
                `).join("")}
              </table>
            </div>
          `
          : `
            <div class="empty">
              Nenhum participante corresponde aos filtros selecionados.
            </div>
          `
      }
    </div>
  `;
}
function adminProductsContent() {
  return `
    <div class="card">
      <div class="row" style="justify-content:space-between;align-items:center">
        <div>
          <h2 class="section-title">Produtos oficiais</h2>
          <p class="help">
            Cadastre e gerencie os produtos oficiais da ONMF.
          </p>
        </div>

        <button class="btn small" data-products-action="new">
          + Novo produto
          <button
  class="btn light small"
  data-products-action="refresh"
>
  Atualizar dados
</button>
        </button>
      </div>

      ${
        adminProducts.length
          ? `
            <div class="grid" style="grid-template-columns:repeat(2,1fr);gap:16px">
              ${adminProducts.map(product => `
                <div class="card">
                  ${
                    product.image_url &&
                    product.image_url.startsWith("https://")
                      ? `
                        <img
                          src="${escapeHtml(product.image_url)}"
                          alt="${escapeHtml(product.name)}"
                          style="width:100%;height:190px;object-fit:cover;border-radius:12px"
                        >
                      `
                      : `
                        <div class="empty">
                          Imagem não cadastrada
                        </div>
                      `
                  }

                  <h3>${escapeHtml(product.name)}</h3>

                  <p class="muted">
                    ${escapeHtml(product.description || "Sem descrição.")}
                  </p>

                  <p>
                    <b>${Number(product.price).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL"
                    })}</b>
                  </p>

                  <p class="help">
                    ${product.is_active ? "Produto ativo" : "Produto inativo"}
                  </p>

                  <p class="help">
                    Tamanhos: ${escapeHtml(
                      product.sizes?.join(", ") || "Não informados"
                    )}
                  </p>
                  <div class="row" style="gap:8px;margin-top:12px">
  <button
    class="btn light small"
    data-products-action="edit"
    data-product-id="${escapeHtml(product.id)}"
  >
    Editar
  </button>
  <button
  class="btn light small"
  data-products-action="delete"
  data-product-id="${escapeHtml(product.id)}"
>
  Excluir
</button>
</div>
                </div>
              `).join("")}
            </div>
          `
          : `
            <div class="empty">
              Nenhum produto cadastrado. Utilize o botão acima para adicionar o primeiro produto.
            </div>
          `
      }
    </div>
  `;
}
function adminProductForm() {
  const product = adminProducts.find(
    item => item.id === adminEditingProductId
  );

  return `
    <div class="card">
      <div class="row" style="justify-content:space-between;align-items:center">
        <div>
          <h2 class="section-title">
            ${product ? "Editar produto" : "Novo produto"}
          </h2>
          <p class="help">
            Preencha as informações do produto oficial.
          </p>
        </div>

        <button class="btn light small" data-products-action="back">
          Voltar
        </button>
      </div>

      <form id="admin-product-form">
        <label class="field">
          <span>Nome do produto *</span>
          <input
            name="name"
            type="text"
            required
            maxlength="150"
            value="${escapeHtml(product?.name || "")}"
            placeholder="Ex.: Camisa oficial ONMF 2027"
          >
        </label>

        <label class="field">
          <span>Descrição</span>
          <textarea
            name="description"
            rows="3"
            placeholder="Descreva o produto..."
          >${escapeHtml(product?.description || "")}</textarea>
        </label>

        <label class="field">
          <span>Preço (R$) *</span>
          <input
            name="price"
            type="number"
            min="0"
            step="0.01"
            required
            value="${Number(product?.price || 0).toFixed(2)}"
          >
        </label>

        <label class="field">
          <span>Tamanhos disponíveis</span>
          <input
            name="sizes"
            type="text"
            value="${escapeHtml(product?.sizes?.join(", ") || "")}"
            placeholder="Ex.: P, M, G, GG"
          >
        </label>

        <label class="field">
          <span>Link para compra</span>
          <input
            name="purchase_url"
            type="url"
            value="${escapeHtml(product?.purchase_url || "")}"
            placeholder="https://..."
          >
        </label>

        <label class="field">
          <span>Imagem do produto</span>
          <input
            id="product-image"
            name="image"
            type="file"
            accept="image/*"
          >
        </label>

        ${
          product?.image_url
            ? `
              <div style="margin:12px 0">
                <p class="help">Imagem atual:</p>
                <img
                  src="${escapeHtml(product.image_url)}"
                  alt="Imagem atual do produto"
                  style="width:160px;height:130px;object-fit:cover;border-radius:10px"
                >
              </div>
            `
            : ""
        }

        <label class="field">
          <span>Situação do produto</span>
          <select name="is_active">
            <option value="true" ${product?.is_active !== false ? "selected" : ""}>
              Ativo
            </option>
            <option value="false" ${product?.is_active === false ? "selected" : ""}>
              Inativo
            </option>
          </select>
        </label>

        <button class="btn" type="submit">
          Salvar produto
        </button>
      </form>
    </div>
  `;
}
function adminExamForm() {
  const exam = adminExams.find(
    item => item.id === adminEditingExamId
  );

  return `
    <div class="card">
      <div class="row" style="justify-content:space-between;align-items:center">
        <div>
          <h2 class="section-title">
            ${exam ? "Editar simulado" : "Cadastrar simulado"}
          </h2>
          <p class="help">
            Preencha as informações do simulado de estudo.
          </p>
        </div>

        <button class="btn light small" data-exam-action="back">
          Voltar
        </button>
      </div>

      <form id="admin-exam-form">

        <label class="field">
          <span>Título do simulado *</span>
          <input
            name="title"
            type="text"
            required
            maxlength="150"
            value="${escapeHtml(exam?.title || "")}"
            placeholder="Ex.: Simulado ONMF 2027"
          >
        </label>

        <label class="field">
          <span>Nível *</span>
          <select name="level" required>
            <option value="">Selecione o nível</option>
            <option value="N1" ${exam?.level === "N1" ? "selected" : ""}>N1</option>
            <option value="N2" ${exam?.level === "N2" ? "selected" : ""}>N2</option>
            <option value="N3" ${exam?.level === "N3" ? "selected" : ""}>N3</option>
          </select>
        </label>

        <label class="field">
          <span>Descrição</span>
          <textarea
            name="description"
            rows="3"
            placeholder="Informações sobre o simulado..."
          >${escapeHtml(exam?.description || "")}</textarea>
        </label>

<div class="section-header">
  <h3>Questões do simulado</h3>
</div>

${adminSimulationQuestions.map((question, index) => `
  <div class="card" style="margin:16px 0">
    <h3>Questão ${index + 1}</h3>

    <label class="field">
      <span>Enunciado da questão *</span>
      <textarea
        data-question-index="${index}"
        data-question-field="statement"
        rows="3"
        required
        placeholder="Digite o enunciado da questão..."
      >${escapeHtml(question.statement)}</textarea>
    </label>

    <p class="help">Alternativas</p>

    ${question.options.map((option, optionIndex) => `
      <label class="field">
        <span>Alternativa ${String.fromCharCode(65 + optionIndex)} *</span>
        <input
          type="text"
          data-question-index="${index}"
          data-option-index="${optionIndex}"
          value="${escapeHtml(option)}"
          required
          placeholder="Digite a alternativa..."
        >
      </label>
    `).join("")}

    <label class="field">
      <span>Resposta correta *</span>
      <select
        data-question-index="${index}"
        data-question-field="correct"
      >
        ${question.options.map((option, optionIndex) => `
          <option
            value="${optionIndex}"
            ${String(question.correct) === String(optionIndex) ? "selected" : ""}
          >
            Alternativa ${String.fromCharCode(65 + optionIndex)}
          </option>
        `).join("")}
      </select>
    </label>

    <label class="field">
      <span>Pontuação da questão</span>
      <input
        type="number"
        min="1"
        step="1"
        data-question-index="${index}"
        data-question-field="points"
        value="${question.points}"
        required
      >
    </label>
  </div>
`).join("")}
<button
  type="button"
  class="btn light"
  data-exam-action="add-question"
>
  + Adicionar questão
</button>
                <label class="field">
          <span>Situação do simulado </span>
          <select name="is_active">
            <option value="true" ${exam?.is_active !== false ? "selected" : ""}>
              Ativa
            </option>
            <option value="false" ${exam?.is_active === false ? "selected" : ""}>
              Inativa
            </option>
          </select>
        </label>

        <button class="btn" type="submit">
          Salvar simulado
        </button>

      </form>
    </div>
  `;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

async function loadParticipantRegistration() {
  const { data, error } = await supabaseClient.rpc(
    "get_my_individual_registration"
  );

  if (error) {
    throw new Error(error.message || "Não foi possível consultar sua inscrição.");
  }

  participantRegistration = Array.isArray(data) ? data[0] : data;

  if (!participantRegistration) {
    throw new Error("Não encontramos uma inscrição individual vinculada a esta conta.");
  }
}
async function loadParticipantAnnouncements(force = false) {
  if (!participantSession) return;
  if (participantAnnouncementsLoading) return;
  if (participantAnnouncementsLoaded && !force) return;

  participantAnnouncementsLoading = true;
  participantAnnouncementsMessage = "";

  const { data, error } = await supabaseClient
    .from("announcements")
    .select(`
      id,
      type,
      title,
      message,
      image_url,
      caption,
      created_at
    `)
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  participantAnnouncementsLoading = false;

  if (error) {
    participantAnnouncementsMessage =
      error.message || "Não foi possível carregar os comunicados.";

    participantAnnouncementsLoaded = false;
    render();
    return;
  }

  participantAnnouncements = data || [];
  participantAnnouncementsLoaded = true;

  render();
}
async function initializeParticipantSession() {
  if (participantAuthLoading) return;

  participantAuthLoading = true;

  try {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) throw error;

    participantSession = data.session;

    if (participantSession) {
      await loadParticipantRegistration();
    }
  } catch (error) {
    participantSession = null;
    participantRegistration = null;
    participantAuthMessage =
      error.message || "Não foi possível carregar sua conta.";
  } finally {
    participantAuthChecked = true;
    participantAuthLoading = false;

    if (view === "participante") render();
  }
}
function participant() {
  queueMicrotask(() => {
    if (!participantAuthChecked && !participantAuthLoading) {
      initializeParticipantSession();
    }

    const loginForm = document.getElementById("participant-login-form");
    const loginMessage = document.getElementById("participant-login-message");

    if (loginForm && loginMessage) {
      loginForm.addEventListener("submit", async event => {
        event.preventDefault();

        const email = document
          .getElementById("participant-login-email")
          .value.trim()
          .toLowerCase();

        const password = document
          .getElementById("participant-login-password")
          .value;

        const button = loginForm.querySelector("button");
        button.disabled = true;
        loginMessage.textContent = "Verificando seus dados...";

        try {
          const { data, error } =
            await supabaseClient.auth.signInWithPassword({ email, password });

          if (error) throw error;

          participantSession = data.session;
          await loadParticipantRegistration();
          participantAuthChecked = true;
          participantAuthMessage = "";
          participantTab = "overview";
          render();
        } catch (error) {
          participantSession = null;
          participantRegistration = null;
          loginMessage.textContent =
            error.message === "Invalid login credentials"
              ? "E-mail ou senha incorretos."
              : error.message || "Não foi possível entrar.";
          button.disabled = false;
        }
      });
    }

    const logoutButton = document.getElementById("participant-logout");
    if (logoutButton) {
      logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        const { error } = await supabaseClient.auth.signOut();

        if (error) {
          logoutButton.disabled = false;
          alert("Não foi possível sair da conta. Tente novamente.");
          return;
        }

        participantSession = null;
        participantRegistration = null;
        participantAuthChecked = true;
        participantAuthMessage = "";
        participantTab = "overview";
        render();
      });
    }

    const form = document.getElementById("individual-access-form");
    const message = document.getElementById("individual-access-message");
    const button = document.getElementById("individual-access-button");

    if (!form || !message || !button) return;

    let turnstileToken = "";
    let widgetId = null;
    let attempts = 0;

    function loadTurnstile() {
      if (!window.turnstile) {
        attempts++;
        if (attempts < 50) {
          setTimeout(loadTurnstile, 200);
        } else {
          message.textContent =
            "Não foi possível carregar a verificação de segurança. Atualize a página e tente novamente.";
        }
        return;
      }

      widgetId = window.turnstile.render("#individual-turnstile", {
        sitekey: TURNSTILE_SITE_KEY,
        callback: token => { turnstileToken = token; },
        "expired-callback": () => { turnstileToken = ""; },
        "error-callback": () => {
          turnstileToken = "";
          message.textContent =
            "Falha na verificação de segurança. Tente novamente.";
        }
      });
    }
        loadTurnstile();

    form.addEventListener("submit", async event => {
      event.preventDefault();

      const fullName = document
        .getElementById("individual-full-name").value.trim();
      const email = document
        .getElementById("individual-email").value.trim().toLowerCase();

      if (!fullName || !email) {
        message.textContent = "Informe seu nome completo e e-mail.";
        return;
      }
      if (!turnstileToken) {
        message.textContent =
          "Conclua a verificação de segurança antes de continuar.";
        return;
      }

      button.disabled = true;
      message.textContent = "Processando sua solicitação...";

      try {
        const response = await fetch(
          SUPABASE_URL + "/functions/v1/request-individual-access",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "apikey": SUPABASE_PUBLISHABLE_KEY
            },
            body: JSON.stringify({
              full_name: fullName,
              email,
              turnstile_token: turnstileToken
            })
          }
        );

        const result = await response.json();
        if (!response.ok || result.success !== true) {
          throw new Error(
            result.error || "Não foi possível processar a solicitação."
          );
        }

        message.textContent = result.message;
        form.reset();
      } catch (error) {
        message.textContent =
          error.message || "Não foi possível enviar a solicitação.";
      } finally {
        turnstileToken = "";
        if (widgetId !== null && window.turnstile) {
          window.turnstile.reset(widgetId);
        }
        button.disabled = false;
      }
    });
  });

  if (!participantAuthChecked) {
    return `
      <div class="page-head">
        <div>
          <a href="#" class="back" data-view="inicio">← Início</a>
          <p class="eyebrow">ÁREA DO PARTICIPANTE</p>
          <h1>Participante individual</h1>
          <p class="muted">Carregando sua área...</p>
        </div>
      </div>
      <div class="card form">
        <p class="help">Verificando se você já possui uma sessão ativa.</p>
      </div>`;
  }

  if (participantSession && participantRegistration) {
    const r = participantRegistration;
    if (
  participantTab === "notices" &&
  !participantAnnouncementsLoaded &&
  !participantAnnouncementsLoading
) {
  queueMicrotask(() => loadParticipantAnnouncements());
}
    const statusLabels = {
      received: "Inscrição recebida",
      under_review: "Em análise",
      approved: "Aprovada",
      rejected: "Não aprovada"
    };
    const status = statusLabels[r.registration_status] ||
      r.registration_status || "Não informado";
    const registrationDate = r.created_at
      ? new Date(r.created_at).toLocaleDateString("pt-BR", {
          day: "2-digit", month: "long", year: "numeric"
        })
      : "Não informada";

    const tabs = [
  ["overview", "Visão geral", "⌂"],
  ["registration", "Minha inscrição", "▤"],
  ["simulations", "Simulados", "✎"],
  ["awards", "Premiação", "✦"],
  ["certificates", "Certificados", "◇"],
  ["notices", "Comunicados", "◉"],
  ["products", "Produtos oficiais", "🛍"],
  ["profile", "Meus dados", "○"]
];

    const nav = tabs.map(([key, label, symbol]) => `
      <button
        class="onmf-participant-navitem ${participantTab === key ? "is-active" : ""}"
        type="button"
        data-participant-tab="${key}"
        ${participantTab === key ? 'aria-current="page"' : ""}
      >
        <span class="onmf-participant-navicon" aria-hidden="true">${symbol}</span>
        <span>${label}</span>
        ${["exam", "awards", "certificates"].includes(key)
          ? '<span class="onmf-participant-soon">Em breve</span>' : ""}
      </button>
    `).join("");

    let section = "";

    if (participantTab === "overview") {
      section = `
        <div class="onmf-participant-welcome">
          <div>
            <span class="onmf-participant-kicker">PAINEL DO ESTUDANTE</span>
            <h2>Olá, ${escapeHtml(r.full_name)}!</h2>
            <p>Acompanhe por aqui sua participação na ONMF 2027.</p>
          </div>
          <span class="onmf-participant-status">${escapeHtml(status)}</span>
        </div>

        <div class="onmf-participant-summary">
          <article class="onmf-participant-info">
            <span class="onmf-participant-label">Nível</span>
            <strong>${escapeHtml(r.level || "Não informado")}</strong>
            <small>Categoria da olimpíada</small>
          </article>
          <article class="onmf-participant-info">
            <span class="onmf-participant-label">Ano escolar</span>
            <strong>${escapeHtml(r.school_year || "Não informado")}</strong>
            <small>Ano informado na inscrição</small>
          </article>
          <article class="onmf-participant-info">
            <span class="onmf-participant-label">Inscrição</span>
            <strong>${escapeHtml(status)}</strong>
            <small>Situação atual</small>
          </article>
        </div>

        <div class="onmf-participant-sectionhead">
          <div>
            <span class="onmf-participant-kicker">ACESSO RÁPIDO</span>
            <h3>Área da olimpíada</h3>
          </div>
        </div>
        <div class="onmf-participant-shortcuts">
          <button type="button" data-participant-tab="registration">
            <span class="shortcut-icon">▤</span>
            <strong>Minha inscrição</strong>
            <small>Consulte seus dados</small>
          </button>
          <button type="button" data-participant-tab="simulations">
            <span class="shortcut-icon">▣</span>
            <strong>Prova</strong>
            <small>Material será publicado aqui</small>
          </button>
          <button type="button" data-participant-tab="awards">
            <span class="shortcut-icon">✦</span>
            <strong>Premiação</strong>
            <small>Resultados e medalhas</small>
          </button>
          <button type="button" data-participant-tab="certificates">
            <span class="shortcut-icon">◇</span>
            <strong>Certificados</strong>
            <small>Consulte quando disponíveis</small>
          </button>
        </div>

        <div class="onmf-participant-notice">
          <strong>Fique atento aos comunicados</strong>
          <p>As informações oficiais e os materiais da ONMF serão disponibilizados nesta área conforme o cronograma da olimpíada.</p>
          <button type="button" data-participant-tab="notices">Ver comunicados →</button>
        </div>`;
    } else if (participantTab === "registration") {
      section = `
        <div class="onmf-participant-sectionhead">
          <div>
            <span class="onmf-participant-kicker">DADOS CADASTRAIS</span>
            <h2>Minha inscrição</h2>
            <p>Confira as informações vinculadas à sua inscrição individual.</p>
          </div>
        </div>
        <div class="onmf-participant-detailgrid">
          <div><span>Nome completo</span><strong>${escapeHtml(r.full_name)}</strong></div>
          <div><span>E-mail</span><strong>${escapeHtml(r.email)}</strong></div>
          <div><span>Nível</span><strong>${escapeHtml(r.level || "Não informado")}</strong></div>
          <div><span>Ano escolar</span><strong>${escapeHtml(r.school_year || "Não informado")}</strong></div>
          <div><span>Situação da inscrição</span><strong>${escapeHtml(status)}</strong></div>
          <div><span>Data de inscrição</span><strong>${escapeHtml(registrationDate)}</strong></div>
                </div>
        <p class="onmf-participant-footnote">Se identificar alguma divergência nos dados, entre em contato com a organização da ONMF.</p>`;
  } else if (participantTab === "simulations") {
  if (participantSelectedSimulation) {
    const simulation = participantSelectedSimulation;
    const questions = simulation.questions || [];

    section = `
      <div class="onmf-participant-sectionhead">
        <div>
          <span class="onmf-participant-kicker">PRÁTICA E APRENDIZADO</span>
          <h2>${escapeHtml(simulation.title)}</h2>
          <p>${escapeHtml(simulation.description || "Simulado de estudo da ONMF.")}</p>
        </div>
      </div>

      <div class="onmf-participant-detailgrid">
        ${questions.map((question, index) => `
        <div class="onmf-question-card">
          <strong>Questão ${index + 1}</strong>
            <p>${escapeHtml(question.statement || "")}</p>

            ${(question.options || []).map((option, optionIndex) => `
              <label>
                <input
                  type="radio"
                  name="simulation-question-${index}"
                  value="${optionIndex}"
                  data-simulation-question="${index}"
                >
                ${escapeHtml(option)}
              </label>
            `).join("")}
          </div>
             `).join("")}
    </div>

    <div style="display:flex;justify-content:flex-end;margin-top:18px">
      <button
        type="button"
        class="btn-primary"
        data-simulation-action="submit"
        data-simulation-id="${simulation.id}"
      >
        Enviar respostas
      </button>
    </div>
  `;
  } else if (participantSimulationsLoading) {
    section = `
      <div class="onmf-participant-empty">
        <p>Carregando simulados disponíveis...</p>
      </div>
    `;
  } else if (participantSimulationsMessage) {
    section = `
      <div class="onmf-participant-empty">
        <h2>Simulados</h2>
        <p>${escapeHtml(participantSimulationsMessage)}</p>
        <button
          class="onmf-participant-button"
          type="button"
          data-participant-tab="simulations"
        >
          Tentar novamente
        </button>
      </div>
    `;
  } else if (participantSimulations.length === 0) {
    section = `
      <div class="onmf-participant-empty">
        <span class="onmf-participant-emptyicon">✎</span>
        <h2>Nenhum simulado disponível</h2>
        <p>
          Ainda não há simulados publicados para o seu nível.
          Volte em breve para conferir as novidades.
        </p>
      </div>
    `;
  } else {
    section = `
      <div class="onmf-participant-sectionhead">
        <div>
          <span class="onmf-participant-kicker">PRÁTICA E APRENDIZADO</span>
          <h2>Simulados</h2>
          <p>
            Escolha um simulado e pratique seus conhecimentos
            de Matemática.
          </p>
        </div>
      </div>

      <div class="onmf-participant-detailgrid">
        ${participantSimulations.map(simulation => `
          <div class="onmf-simulation-card">
            <span>Simulado</span>
            <strong>${escapeHtml(simulation.title)}</strong>
            <p>${escapeHtml(simulation.description || "Simulado de estudo da ONMF.")}</p>
            <small>${escapeHtml(simulation.level || "")}</small>

<button
  type="button"
  class="btn-primary"
  data-simulation-action="start"
  data-simulation-id="${simulation.id}"
>
  Iniciar simulado
</button>
          </div>
        `).join("")}
      </div>
    `;
  }

    } else if (participantTab === "products") {
  if (participantProductsLoading) {
    section = `
      <div class="onmf-participant-card">
        <p>Carregando produtos oficiais...</p>
      </div>
    `;
  } else if (participantProductsMessage) {
    section = `
      <div class="onmf-participant-card">
        <h2>Produtos oficiais</h2>
        <p>${escapeHtml(participantProductsMessage)}</p>
        <button
          class="onmf-participant-button"
          type="button"
          data-participant-tab="products"
        >
          Tentar novamente
        </button>
      </div>
    `;
  } else if (participantProducts.length === 0) {
    section = `
      <div class="onmf-participant-card">
        <h2>Produtos oficiais</h2>
        <p>
          No momento, não há produtos oficiais disponíveis.
          Quando houver novidades, elas aparecerão nesta área.
        </p>
      </div>
    `;
  } else {
    section = `
      <div class="onmf-participant-sectionhead">
        <div>
          <h2>Produtos oficiais</h2>
          <p>Confira os produtos disponíveis da ONMF.</p>
        </div>
      </div>

      <div class="onmf-products-grid">
        ${participantProducts.map(product => `
          <article class="onmf-product-card">
            ${
              product.image_url
                ? `<img
                    src="${escapeHtml(product.image_url)}"
                    alt="${escapeHtml(product.name)}"
                    class="onmf-product-image"
                  >`
                : ""
            }

            <div class="onmf-product-info">
              <h3>${escapeHtml(product.name)}</h3>

              ${
                product.description
                  ? `<p>${escapeHtml(product.description)}</p>`
                  : ""
              }

              <strong>
                ${Number(product.price).toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL"
                })}
              </strong>

              ${
                product.sizes?.length
                  ? `<p><strong>Tamanhos:</strong> ${escapeHtml(product.sizes.join(", "))}</p>`
                  : ""
              }

              ${
                product.purchase_url
                  ? `<a
                      href="${escapeHtml(product.purchase_url)}"
                      target="_blank"
                      rel="noopener noreferrer"
                    >Ver opções de compra</a>`
                  : `<p>Informações de compra em breve.</p>`
              }
            </div>
          </article>
        `).join("")}
      </div>
    `;
  }
    } else if (participantTab === "profile") {
      section = `
        <div class="onmf-participant-sectionhead">
          <div>
            <span class="onmf-participant-kicker">CONTA DO PARTICIPANTE</span>
            <h2>Meus dados</h2>
            <p>Informações básicas da sua conta e inscrição.</p>
          </div>
        </div>
        <div class="onmf-participant-detailgrid">
          <div><span>Nome</span><strong>${escapeHtml(r.full_name)}</strong></div>
          <div><span>E-mail cadastrado</span><strong>${escapeHtml(r.email)}</strong></div>
        </div>
        <div class="onmf-participant-notice">
          <strong>Precisa corrigir seus dados?</strong>
          <p>Por enquanto, alterações cadastrais são solicitadas à organização para garantir a segurança da inscrição.</p>
        </div>`;
    } else {
      const futureContent = {
        exam: {
          kicker: "AVALIAÇÃO",
          title: "Prova da ONMF",
          description: "Quando a prova for disponibilizada pela organização, as orientações e o acesso aparecerão nesta seção.",
          icon: "▣"
        },
        awards: {
          kicker: "RESULTADOS",
          title: "Premiação",
          description: "A consulta de resultados, classificação e informações sobre medalhas ficará disponível aqui quando for publicada.",
          icon: "✦"
        },
        certificates: {
          kicker: "DOCUMENTOS",
          title: "Certificados",
          description: "Quando os certificados forem liberados, você poderá consultar as informações e orientações nesta seção.",
          icon: "◇"
        },
        notices: {
          kicker: "INFORMAÇÕES OFICIAIS",
          title: "Comunicados",
          description: "Os avisos e orientações enviados pela organização da ONMF serão apresentados aqui.",
          icon: "◉"
        }
      };
   const item = futureContent[participantTab] || futureContent.notices;

if (participantTab === "notices") {
  section = `
    <div class="onmf-participant-sectionhead">
      <div>
        <span class="onmf-participant-kicker">INFORMAÇÕES OFICIAIS</span>
        <h2>Comunicados</h2>
        <p>Avisos e orientações publicados pela organização da ONMF.</p>
      </div>
    </div>

    ${
      participantAnnouncementsLoading
        ? `<p>Carregando comunicados...</p>`
        : participantAnnouncementsMessage
          ? `<div class="onmf-participant-notice">
              <p>${escapeHtml(participantAnnouncementsMessage)}</p>
            </div>`
          : participantAnnouncements.length === 0
            ? `<div class="onmf-participant-empty">
                <span class="onmf-participant-emptyicon">◉</span>
                <h2>Nenhum comunicado publicado</h2>
                <p>Quando a organização publicar um aviso, ele aparecerá aqui.</p>
              </div>`
            : `
              <div style="display:grid;gap:16px">
                ${participantAnnouncements.map(notice => `
                  <article class="onmf-participant-notice">
                    <h3>${escapeHtml(notice.title)}</h3>
                    ${
                      notice.type === "image" && notice.image_url
                        ? `<img
                            src="${escapeHtml(notice.image_url)}"
                            alt="${escapeHtml(notice.caption || notice.title)}"
                            style="display:block;width:100%;max-height:420px;object-fit:contain;border-radius:12px;margin:12px 0"
                          >`
                        : ""
                    }
                    ${
                      notice.message
                        ? `<p>${escapeHtml(notice.message).replace(/\n/g, "<br>")}</p>`
                        : ""
                    }
                    ${
                      notice.caption
                        ? `<p>${escapeHtml(notice.caption)}</p>`
                        : ""
                    }
                  </article>
                `).join("")}
              </div>
            `
    }
  `;
} else {
  section = `
    <div class="onmf-participant-empty">
      <span class="onmf-participant-emptyicon">${item.icon}</span>
      <span class="onmf-participant-kicker">${item.kicker}</span>
      <h2>${item.title}</h2>
      <p>${item.description}</p>
      <span class="onmf-participant-coming">Conteúdo ainda não disponível</span>
    </div>`;
}
    }
    return `
      <style>
        .onmf-participant-shell,.onmf-participant-shell *{box-sizing:border-box}
        .onmf-participant-shell{width:100%;max-width:1180px;min-width:0;margin:0 auto;color:#172033}
        .onmf-participant-top{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 22px;min-width:0}
        .onmf-participant-brand{display:flex;align-items:center;gap:12px;min-width:0}
        .onmf-participant-brandmark{width:42px;height:42px;flex:0 0 42px;border-radius:13px;background:#173f7a;color:#fff;display:grid;place-items:center;font-weight:800;letter-spacing:-1px}
        .onmf-participant-brandtext{min-width:0}
        .onmf-participant-brandtext strong{display:block;font-size:15px;line-height:1.3}
        .onmf-participant-brandtext span{display:block;color:#718096;font-size:12px;margin-top:3px}
        .onmf-participant-logout{border:1px solid #d9e0e9;background:#fff;color:#344054;border-radius:10px;padding:10px 14px;font:inherit;font-size:13px;font-weight:650;cursor:pointer;white-space:nowrap}
        .onmf-participant-logout:hover{background:#f7f9fc}
        .onmf-participant-layout{display:grid;grid-template-columns:238px minmax(0,1fr);gap:22px;align-items:start;width:100%;min-width:0}
        .onmf-participant-sidebar{background:#fff;border:1px solid #e5eaf1;border-radius:16px;padding:14px;min-width:0}
        .onmf-participant-navtitle{font-size:10px;font-weight:800;letter-spacing:1.1px;color:#8491a5;padding:8px 10px 12px}
        .onmf-participant-nav{display:grid;gap:5px}
        .onmf-participant-navitem{display:flex;align-items:center;gap:10px;width:100%;min-width:0;border:0;background:transparent;border-radius:10px;padding:11px 10px;text-align:left;color:#526176;font:inherit;font-size:13px;cursor:pointer}
        .onmf-participant-navitem:hover{background:#f5f7fb}
        .onmf-participant-navitem.is-active{background:#edf3fc;color:#17477f;font-weight:750}
        .onmf-participant-navicon{width:22px;flex:0 0 22px;text-align:center;font-size:17px}
        .onmf-participant-soon{margin-left:auto;font-size:9px;color:#8b96a7;background:#f1f3f6;border-radius:20px;padding:3px 6px;white-space:nowrap}
        .onmf-participant-main{background:#fff;border:1px solid #e5eaf1;border-radius:16px;padding:clamp(16px,3vw,30px);min-width:0;overflow:hidden}
        .onmf-participant-welcome{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-bottom:24px;border-bottom:1px solid #edf0f4}
        .onmf-participant-kicker{display:block;color:#71839c;font-size:10px;font-weight:800;letter-spacing:1.15px;margin-bottom:9px}
        .onmf-participant-welcome h2,.onmf-participant-sectionhead h2,.onmf-participant-empty h2{font-size:clamp(22px,3vw,29px);line-height:1.2;letter-spacing:-.6px;margin:0;color:#18283f;overflow-wrap:anywhere}
        .onmf-participant-welcome p,.onmf-participant-sectionhead p{margin:8px 0 0;color:#748196;font-size:14px;line-height:1.6}
        .onmf-participant-status{display:inline-flex;align-items:center;background:#eef7f1;color:#287348;border-radius:30px;padding:7px 11px;font-size:11px;font-weight:750;max-width:100%;overflow-wrap:anywhere}
        .onmf-participant-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:22px 0 26px}
        .onmf-participant-info{border:1px solid #e8edf3;border-radius:12px;padding:16px;min-width:0;background:#fbfcfe}
        .onmf-participant-label{display:block;color:#78869a;font-size:11px;margin-bottom:11px}
        .onmf-participant-info strong{display:block;font-size:20px;line-height:1.35;color:#1c3556;overflow-wrap:anywhere}
        .onmf-participant-info small{display:block;color:#8a96a8;font-size:11px;margin-top:6px;line-height:1.4}
        .onmf-participant-sectionhead{margin:0 0 17px}
        .onmf-participant-sectionhead h3{font-size:18px;margin:0;color:#1c2d45}
        .onmf-participant-shortcuts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
        .onmf-participant-shortcuts button{display:grid;grid-template-columns:36px minmax(0,1fr);column-gap:11px;align-items:center;text-align:left;border:1px solid #e8edf3;border-radius:12px;background:#fff;padding:14px;cursor:pointer;min-width:0}
        .onmf-participant-shortcuts button:hover{border-color:#b9cbe2;background:#fbfdff}
        .onmf-participant-shortcuts .shortcut-icon{grid-row:span 2;width:36px;height:36px;display:grid;place-items:center;background:#edf3fc;border-radius:10px;color:#17477f;font-size:18px}
        .onmf-participant-shortcuts strong{font-size:13px;color:#263b57;overflow-wrap:anywhere}
        .onmf-participant-shortcuts small{font-size:11px;color:#8491a5;margin-top:3px;line-height:1.4}
        .onmf-participant-notice{margin-top:20px;background:#f5f8fc;border:1px solid #e6edf6;border-radius:12px;padding:17px}
        .onmf-participant-notice strong{font-size:13px;color:#24436b}
        .onmf-participant-notice p{font-size:12px;line-height:1.6;color:#718096;margin:6px 0 10px}
        .onmf-participant-notice button{border:0;background:none;color:#17477f;font:inherit;font-size:12px;font-weight:750;padding:0;cursor:pointer}
        .onmf-participant-detailgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
        .onmf-participant-detailgrid>div{border:1px solid #e8edf3;border-radius:11px;padding:15px;min-width:0}
        .onmf-participant-detailgrid span{display:block;font-size:11px;color:#7d899b;margin-bottom:8px}
        .onmf-participant-detailgrid strong{display:block;font-size:14px;line-height:1.5;color:#243751;overflow-wrap:anywhere;word-break:break-word}
        /* Cartões dos simulados */
.onmf-simulation-card{
  border:1px solid #dce5f0;
  border-radius:16px;
  padding:20px;
  background:#fff;
  box-shadow:0 3px 12px rgba(31,55,85,.06);
  display:flex;
  flex-direction:column;
  gap:10px;
  transition:transform .2s ease, box-shadow .2s ease;
}
/* Cartões das questões */
.onmf-question-card{
  border:1px solid #e2eaf3;
  border-radius:14px;
  padding:20px;
  background:#fff;
  box-shadow:0 2px 8px rgba(31,55,85,.04);
  margin-bottom:14px;
}

.onmf-question-card strong{
  display:block;
  color:#174b83;
  font-size:15px;
  margin-bottom:12px;
}

.onmf-question-card label{
  display:flex;
  align-items:center;
  gap:10px;
  padding:11px 13px;
  margin:8px 0;
  border:1px solid #e5ebf2;
  border-radius:9px;
  background:#f9fbfd;
  color:#34445b;
  font-size:14px;
  cursor:pointer;
  transition:background .2s ease,border-color .2s ease;
}

.onmf-question-card label:hover{
  background:#f0f5fb;
  border-color:#b9cde2;
}

.onmf-question-card input[type="radio"]{
  width:17px;
  height:17px;
  flex-shrink:0;
  accent-color:#174b83;
}
.onmf-simulation-card:hover{
  transform:translateY(-3px);
  box-shadow:0 7px 20px rgba(31,55,85,.10);
}

.onmf-simulation-card button{
  margin-top:8px;
  border:0;
  border-radius:10px;
  padding:12px 18px;
  background:#174b83;
  color:#fff;
  font-weight:600;
  font-size:14px;
  cursor:pointer;
  transition:background .2s ease;
}

.onmf-simulation-card button:hover{
  background:#10365f;
}

@media(max-width:600px){
  .onmf-participant-detailgrid{
    grid-template-columns:1fr;
  }
}
        .onmf-participant-footnote{font-size:12px;line-height:1.6;color:#8491a5;margin:18px 0 0}
        .onmf-participant-empty{min-height:340px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px 18px}
        .onmf-participant-emptyicon{width:62px;height:62px;border-radius:18px;background:#edf3fc;color:#17477f;display:grid;place-items:center;font-size:27px;margin-bottom:20px}
        .onmf-participant-empty h2{margin-bottom:10px}
        .onmf-participant-empty p{max-width:480px;color:#758398;font-size:14px;line-height:1.7;margin:0}
        .onmf-participant-coming{display:inline-block;margin-top:20px;padding:8px 12px;border-radius:30px;background:#f1f3f6;color:#758195;font-size:11px;font-weight:700}
        @media(max-width:850px){
          .onmf-participant-layout{grid-template-columns:1fr;gap:12px}
          .onmf-participant-sidebar{padding:10px}
          .onmf-participant-navtitle{padding:5px 7px 9px}
          .onmf-participant-nav{display:flex;gap:6px;overflow-x:auto;padding-bottom:3px;scrollbar-width:thin}
          .onmf-participant-navitem{width:auto;flex:0 0 auto;padding:9px 11px;white-space:nowrap}
          .onmf-participant-soon{display:none}
          .onmf-participant-main{padding:20px}
        }
        @media(max-width:560px){
          .onmf-participant-top{align-items:flex-start}
          .onmf-participant-brandmark{width:38px;height:38px;flex-basis:38px}
          .onmf-participant-brandtext strong{font-size:13px}
          .onmf-participant-brandtext span{font-size:10px}
          .onmf-participant-logout{padding:9px 10px;font-size:11px}
          .onmf-participant-main{padding:16px 13px;border-radius:13px}
          .onmf-participant-summary{grid-template-columns:1fr;gap:9px;padding:17px 0 22px}
          .onmf-participant-info{padding:13px}
          .onmf-participant-info strong{font-size:18px}
          .onmf-participant-shortcuts{grid-template-columns:1fr}
          .onmf-participant-detailgrid{grid-template-columns:1fr}
          .onmf-participant-welcome{padding-bottom:18px}
        }
        /* Catálogo de produtos oficiais */
.onmf-products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 18px;
  margin-top: 20px;
}

.onmf-product-card {
  overflow: hidden;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  background: #fff;
}

.onmf-product-image {
  width: 100%;
  height: 220px;
  object-fit: cover;
}

.onmf-product-info {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px;
}

.onmf-product-info h3 {
  margin: 0;
}

.onmf-product-info p {
  margin: 0;
  color: #64748b;
}

.onmf-product-info a {
  display: inline-block;
  margin-top: 8px;
  color: #2563eb;
  font-weight: 600;
  text-decoration: none;
}

@media (max-width: 600px) {
  .onmf-products-grid {
    grid-template-columns: 1fr;
  }

  .onmf-product-image {
    height: 200px;
  }
}
      </style>

      <section class="onmf-participant-shell">
        <header class="onmf-participant-top">
          <div class="onmf-participant-brand">
            <div class="onmf-participant-brandmark">ON</div>
            <div class="onmf-participant-brandtext">
              <strong>Portal ONMF 2027</strong>
              <span>Área do participante</span>
            </div>
          </div>
          <button class="onmf-participant-logout" id="participant-logout" type="button">Sair da conta</button>
        </header>

        <div class="onmf-participant-layout">
          <aside class="onmf-participant-sidebar">
            <div class="onmf-participant-navtitle">MENU DO PARTICIPANTE</div>
            <nav class="onmf-participant-nav" aria-label="Menu do participante">
              ${nav}
            </nav>
          </aside>
          <main class="onmf-participant-main">
            ${section}
          </main>
        </div>
      </section>`;
  }

  if (participantSession && !participantRegistration) {
    return `
      <div class="page-head">
        <div>
          <a href="#" class="back" data-view="inicio">← Início</a>
          <p class="eyebrow">ÁREA DO PARTICIPANTE</p>
          <h1>Não foi possível carregar sua inscrição</h1>
        </div>
      </div>
      <div class="card form">
        <p class="help">${escapeHtml(participantAuthMessage || "Sua conta não possui uma inscrição individual vinculada.")}</p>
        <button class="btn" id="participant-logout" type="button">Sair da conta</button>
      </div>`;
  }

  return `
    <div class="page-head">
      <div>
        <a href="#" class="back" data-view="inicio">← Início</a>
        <p class="eyebrow">ÁREA DO PARTICIPANTE</p>
        <h1>Participante individual</h1>
        <p class="muted">Entre para consultar sua inscrição na ONMF 2027.</p>
      </div>
    </div>

    <div class="card form">
      <h2 class="section-title">Já tenho uma conta</h2>
      <form id="participant-login-form">
        <label class="field">
          <span>E-mail</span>
          <input id="participant-login-email" type="email" autocomplete="email"
            placeholder="seuemail@exemplo.com" required>
        </label>
        <label class="field">
          <span>Senha</span>
          <input id="participant-login-password" type="password"
            autocomplete="current-password" placeholder="Sua senha" required>
        </label>
        <button class="btn" type="submit">Entrar</button>
        <p class="help" id="participant-login-message" aria-live="polite">${escapeHtml(participantAuthMessage)}</p>
              </form>
    </div>

    <div class="card form" style="margin-top:16px">
      <h2 class="section-title">Primeiro acesso</h2>
      <p class="help">
        Ainda não criou sua senha? Informe os mesmos dados utilizados
        na inscrição para receber um link de confirmação por e-mail.
      </p>
      <form id="individual-access-form">
        <label class="field">
          <span>Nome completo</span>
          <input id="individual-full-name" type="text" maxlength="150"
            autocomplete="name" placeholder="Seu nome completo" required>
        </label>
        <label class="field">
          <span>E-mail utilizado na inscrição</span>
          <input id="individual-email" type="email" maxlength="254"
            autocomplete="email" placeholder="seuemail@exemplo.com" required>
        </label>
        <div id="individual-turnstile"></div>
        <button class="btn" id="individual-access-button" type="submit">
          Solicitar link de acesso
        </button>
        <p class="help" id="individual-access-message" aria-live="polite"></p>
      </form>
      <p class="help">
        Participantes inscritos por instituições de ensino terão seu acesso
        organizado pelo painel institucional.
      </p>
    </div>`;
}

function confirmAccess(){
  const token = new URLSearchParams(
    window.location.hash.substring(1)
  ).get("token");

  queueMicrotask(() => {
    const form = document.getElementById("confirmation-form");
    const message = document.getElementById("confirmation-message");

    if (!form || !message) return;

    if (!token || !/^[a-f0-9]{64}$/.test(token)) {
      message.textContent =
        "Link inválido ou expirado. Solicite um novo link de acesso.";
      form.hidden = true;
      return;
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const password = document.getElementById("new-password").value;
      const confirmation =
        document.getElementById("confirm-password").value;

      if (password !== confirmation) {
        message.textContent = "As senhas não são iguais.";
        return;
      }

      if (
        password.length < 12 ||
        new TextEncoder().encode(password).length > 72
      ) {
        message.textContent =
          "A senha deve ter pelo menos 12 caracteres e no máximo 72 bytes.";
        return;
      }

      const button = form.querySelector("button");
      button.disabled = true;
      message.textContent = "Criando sua conta e vinculando sua inscrição...";

      try {
        const response = await fetch(
          SUPABASE_URL + "/functions/v1/confirm-individual-access",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "apikey": SUPABASE_PUBLISHABLE_KEY
            },
            body: JSON.stringify({
              token: token,
              password: password
            })
          }
        );

        let result;

        try {
          result = await response.json();
        } catch {
          throw new Error("Resposta inválida do servidor.");
        }

        if (!response.ok || result.success !== true) {
          throw new Error(
            result.error || "Não foi possível criar sua conta."
          );
        }

        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search
        );

        form.hidden = true;

        message.textContent =
          "Conta criada e inscrição vinculada com sucesso! Agora você poderá acessar a área do participante utilizando seu e-mail e a senha criada.";

      } catch (error) {
        console.error("Erro na criação da conta:", error);

        message.textContent =
          error.message ||
          "Não foi possível concluir seu acesso. Tente novamente.";

        button.disabled = false;
      }
    });
  });

  return `<div class="page-head"><div>
    <p class="eyebrow">PORTAL ONMF 2027</p>
    <h1>Concluir meu acesso</h1>
    <p class="muted">Crie uma senha para acessar sua inscrição individual.</p>
  </div></div>

  <div class="card form">
    <p id="confirmation-message">
      Defina sua senha para concluir a criação da conta.
    </p>

    <form id="confirmation-form">
      <label class="field">
        <span>Nova senha</span>
        <input
          id="new-password"
          type="password"
          minlength="12"
          autocomplete="new-password"
          placeholder="Crie uma senha segura"
          required
        >
      </label>

      <label class="field">
        <span>Confirme sua senha</span>
        <input
          id="confirm-password"
          type="password"
          minlength="12"
          autocomplete="new-password"
          placeholder="Digite a senha novamente"
          required
        >
      </label>

      <p class="help">
        Utilize pelo menos 12 caracteres. Guarde sua senha
        para acessar o portal posteriormente.
      </p>

      <button class="btn" type="submit">
        Criar minha conta
      </button>
    </form>
  </div>`;
}

function passwordRecoveryScreen() {
  queueMicrotask(() => {
    const form = document.getElementById("password-recovery-form");
    const message = document.getElementById("password-recovery-message");

    if (!form || form.dataset.bound === "true") return;
    form.dataset.bound = "true";

    form.addEventListener("submit", async event => {
      event.preventDefault();

      const password = document.getElementById("recovery-new-password").value;
      const confirmation = document.getElementById("recovery-confirm-password").value;
      const button = form.querySelector("button[type='submit']");

      if (password !== confirmation) {
        message.textContent = "As senhas não são iguais.";
        return;
      }

      if (password.length < 12) {
        message.textContent = "A senha deve ter pelo menos 12 caracteres.";
        return;
      }

      button.disabled = true;
      message.textContent = "Atualizando sua senha...";

      try {
        const { error } = await supabaseClient.auth.updateUser({
          password: password
        });

        if (error) throw error;

        await supabaseClient.auth.signOut();

        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search
        );

        adminSession = null;
        adminProfile = null;
        adminPermissions = [];
        adminAuthChecked = true;
        adminAuthMessage = "Senha redefinida com sucesso. Entre com sua nova senha.";

        passwordRecoveryMode = false;
        view = "administracao";
        render();

      } catch (error) {
        message.textContent =
          error.message || "Não foi possível redefinir sua senha.";
        button.disabled = false;
      }
    });
  });

  return `
    <div class="page-head">
      <div>
        <p class="eyebrow">PORTAL ONMF 2027</p>
        <h1>Redefinir senha</h1>
        <p class="muted">Crie uma nova senha para sua conta administrativa.</p>
      </div>
    </div>

    <div class="card form">
      <form id="password-recovery-form">
        <label class="field">
          <span>Nova senha</span>
          <input id="recovery-new-password" type="password"
            minlength="12" autocomplete="new-password" required>
        </label>

        <label class="field">
          <span>Confirme a nova senha</span>
          <input id="recovery-confirm-password" type="password"
            minlength="12" autocomplete="new-password" required>
        </label>

        <button class="btn" type="submit">Salvar nova senha</button>
        <p class="help" id="password-recovery-message" aria-live="polite"></p>
      </form>
    </div>
  `;
}
async function loadInstitutionStudents(force = false) {
  if (!institutionSession || !institutionData?.id) return;

  if (institutionStudentsLoading) return;
  if (institutionStudentsLoaded && !force) return;

  institutionStudentsLoading = true;
  institutionStudentsMessage = "";

  const { data, error } = await supabaseClient
    .from("institution_students")
    .select("*")
    .eq("institution_id", institutionData.id)
    .order("created_at", { ascending: false });

  institutionStudentsLoading = false;

  if (error) {
    institutionStudentsMessage =
      error.message || "Não foi possível carregar os estudantes.";

    institutionStudentsLoaded = false;
    render();
    return;
  }

  institutionStudents = data || [];
  institutionStudentsLoaded = true;

  render();
}
document.addEventListener("submit", async event => {
  if (event.target.id !== "institution-student-form") return;

  event.preventDefault();
  event.stopPropagation();

  const form = event.target;
  const submitButton = form.querySelector('button[type="submit"]');

  if (!institutionSession || !institutionData?.id) {
    institutionStudentsMessage = "Sessão institucional inválida. Entre novamente.";
    render();
    return;
  }

  const formData = new FormData(form);

  const fullName = String(formData.get("full_name") || "").trim();
  const schoolYear = String(formData.get("school_year") || "");
  const level = String(formData.get("level") || "");

  const validLevels = {
    "6º ano do Ensino Fundamental": "N1",
    "7º ano do Ensino Fundamental": "N1",
    "8º ano do Ensino Fundamental": "N2",
    "9º ano do Ensino Fundamental": "N2",
    "1ª série do Ensino Médio": "N3",
    "2ª série do Ensino Médio": "N3",
    "3ª série do Ensino Médio": "N3"
  };

  if (!fullName || !schoolYear || !level) {
    institutionStudentsMessage = "Preencha todos os campos obrigatórios.";
    render();
    return;
  }

  if (validLevels[schoolYear] !== level) {
    institutionStudentsMessage =
      "O nível ONMF selecionado não corresponde ao ano escolar informado.";
    render();
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Salvando...";

  try {
    let query;

if (institutionEditingStudentId) {
  query = supabaseClient
    .from("institution_students")
    .update({
      full_name: fullName,
      school_year: schoolYear,
      level: level,
      registration_status: "submitted"
    })
    .eq("id", institutionEditingStudentId)
    .eq("institution_id", institutionData.id);

} else {
  query = supabaseClient
    .from("institution_students")
    .insert({
      institution_id: institutionData.id,
      full_name: fullName,
      school_year: schoolYear,
      level: level,
      registration_status: "submitted"
    });
}

const { error } = await query;

if (error) throw error;

    const wasEditing = Boolean(institutionEditingStudentId);

institutionStudentFormOpen = false;
institutionEditingStudentId = null;

institutionStudentsMessage = wasEditing
  ? "Estudante atualizado com sucesso!"
  : "Estudante cadastrado com sucesso!";

    await loadInstitutionStudents(true);
  } catch (error) {
    institutionStudentsMessage =
      error.message || "Não foi possível cadastrar o estudante.";
  }

  render();
});
async function loadInstitutionStudyMaterials(force = false) {
  if (!institutionSession) return;

  if (institutionStudyMaterialsLoading) return;

  if (institutionStudyMaterialsLoaded && !force) return;

  institutionStudyMaterialsLoading = true;
  institutionStudyMaterialsMessage = "";

  render();

  const { data, error } = await supabaseClient
    .from("study_materials")
    .select(`
      id,
      title,
      description,
      material_type,
      content_url,
      content_text,
      created_at
    `)
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  institutionStudyMaterialsLoading = false;

  if (error) {
    institutionStudyMaterialsMessage =
      error.message || "Não foi possível carregar os materiais.";

    institutionStudyMaterialsLoaded = false;
    render();
    return;
  }

  institutionStudyMaterials = data || [];
  institutionStudyMaterialsLoaded = true;

  render();
}
function institutionDashboard() {
  const institutionName =
    institutionData?.display_name ||
    institutionData?.legal_name ||
    "Instituição de ensino";

  const role = {
    professor_responsavel: "Professor responsável",
    diretor: "Diretor",
    representante: "Representante"
  }[institutionMembership?.member_role] || "Representante";
  const editingStudent = institutionStudents.find(
    student => student.id === institutionEditingStudentId
  );
  const tabs = [
    { id: "inicio", icon: "⌂", label: "Início" },
    { id: "estudantes", icon: "♙", label: "Estudantes" },
    { id: "inscricoes", icon: "▤", label: "Inscrições" },
    { id: "resultados", icon: "🏆", label: "Resultados" },
    { id: "instituicao", icon: "▣", label: "Minha instituição" },
    { id: "prova", icon: "▤", label: "Materiais de estudo" }
  ];

  return `
    <style>
      #institution-student-form {
  display: block;
  width: 100%;
  margin-top: 22px;
  padding: 24px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  box-sizing: border-box;
}

#institution-student-form .institution-student-form__heading {
  margin-bottom: 22px;
}

#institution-student-form h3 {
  margin: 0 0 7px;
  color: #1e293b;
  font-size: 19px;
}

#institution-student-form p {
  margin: 0;
  color: #64748b;
  font-size: 14px;
  line-height: 1.5;
}

#institution-student-form .institution-student-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}

#institution-student-form .institution-student-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

#institution-student-form .institution-student-field--full {
  grid-column: 1 / -1;
}

#institution-student-form label {
  font-size: 14px;
  font-weight: 600;
  color: #334155;
}

#institution-student-form input,
#institution-student-form select {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 13px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 9px;
  background: #fff;
  color: #1e293b;
  font-size: 15px;
  outline: none;
}

#institution-student-form input:focus,
#institution-student-form select:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

#institution-student-form .institution-student-actions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  margin-top: 6px;
}

#institution-student-form .institution-student-actions button {
  min-width: 180px;
}

@media (max-width: 600px) {
  #institution-student-form {
    padding: 17px;
  }

  #institution-student-form .institution-student-fields {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  #institution-student-form .institution-student-field--full {
    grid-column: auto;
  }

  #institution-student-form .institution-student-actions button {
    width: 100%;
  }
}
    </style>

    <div class="page-head">
      <div>
        <p class="eyebrow">PORTAL ONMF 2027</p>
        <h1>Área institucional</h1>
        <p class="muted">${institutionName}</p>
      </div>
    </div>

    <div class="card">
      <p class="eyebrow">ACESSO INSTITUCIONAL</p>
      <h2 class="section-title">${institutionName}</h2>
      <p class="muted">${role}</p>
    </div>

    <div class="institution-navigation">
      ${tabs.map(tab => `
        <button
          type="button"
          class="btn ${institutionActiveTab === tab.id ? "" : "btn-secondary"}"
          data-institution-tab="${tab.id}">
          ${tab.icon} ${tab.label}
        </button>
      `).join("")}
    </div>

    <div class="card" style="margin-top:20px">
      ${
        institutionActiveTab === "inicio" ? `
          <h2 class="section-title">Bem-vindo ao Portal ONMF 2027!</h2>
          <p class="muted">
            Acompanhe e gerencie a participação da sua instituição na olimpíada.
          </p>
        ` : institutionActiveTab === "estudantes" ? `
          <h2 class="section-title">Estudantes</h2>
          <button
  type="button"
  class="btn"
  data-institution-student-action="add">
  + Adicionar estudante
</button>
${
  institutionStudentFormOpen ? `
<form id="institution-student-form" class="institution-student-form">
  <div class="institution-student-form__heading">
    <h3>${editingStudent ? "Editar estudante" : "Cadastrar estudante"}</h3>
    <p>Preencha os dados abaixo para adicionar o estudante à sua instituição.</p>
  </div>

  <div class="institution-student-fields">
    <div class="institution-student-field institution-student-field--full">
      <label for="institution-student-full-name">
        Nome completo do estudante *
      </label>
      <input
  id="institution-student-full-name"
  type="text"
  name="full_name"
  placeholder="Digite o nome completo"
  value="${editingStudent?.full_name || ""}"
  required
>
    
    </div>

    <div class="institution-student-field">
      <label for="institution-student-school-year">
        Ano escolar em 2027 *
      </label>
      <select id="institution-student-school-year" name="school_year" required>
  <option value="">Selecione o ano escolar</option>
  <option value="6º ano do Ensino Fundamental" ${editingStudent?.school_year === "6º ano do Ensino Fundamental" ? "selected" : ""}>6º ano do Ensino Fundamental</option>
  <option value="7º ano do Ensino Fundamental" ${editingStudent?.school_year === "7º ano do Ensino Fundamental" ? "selected" : ""}>7º ano do Ensino Fundamental</option>
  <option value="8º ano do Ensino Fundamental" ${editingStudent?.school_year === "8º ano do Ensino Fundamental" ? "selected" : ""}>8º ano do Ensino Fundamental</option>
  <option value="9º ano do Ensino Fundamental" ${editingStudent?.school_year === "9º ano do Ensino Fundamental" ? "selected" : ""}>9º ano do Ensino Fundamental</option>
  <option value="1ª série do Ensino Médio" ${editingStudent?.school_year === "1ª série do Ensino Médio" ? "selected" : ""}>1ª série do Ensino Médio</option>
  <option value="2ª série do Ensino Médio" ${editingStudent?.school_year === "2ª série do Ensino Médio" ? "selected" : ""}>2ª série do Ensino Médio</option>
  <option value="3ª série do Ensino Médio" ${editingStudent?.school_year === "3ª série do Ensino Médio" ? "selected" : ""}>3ª série do Ensino Médio</option>
</select>
    </div>

    <div class="institution-student-field">
      <label for="institution-student-level">
        Nível ONMF em 2027 *
      </label>
      <select id="institution-student-level" name="level" required>
  <option value="">Selecione o nível</option>
  <option value="N1" ${editingStudent?.level === "N1" ? "selected" : ""}>N1</option>
  <option value="N2" ${editingStudent?.level === "N2" ? "selected" : ""}>N2</option>
  <option value="N3" ${editingStudent?.level === "N3" ? "selected" : ""}>N3</option>
</select>
    </div>
    <div class="institution-student-actions">
          <button type="submit" class="btn">
        Salvar estudante
      </button>
    </div>
  </div>
</form>

  ` : ""
}

          <p class="muted">
            Cadastre, consulte e gerencie os estudantes da sua instituição.
          </p>

          ${
            institutionStudentsLoading ? `
              <p class="muted">Carregando estudantes...</p>
            ` : institutionStudentsMessage ? `
              <p class="muted">${institutionStudentsMessage}</p>
            ` : institutionStudents.length === 0 ? `
              <p class="muted">
                Ainda não há estudantes cadastrados nesta instituição.
              </p>
            ` : `
              <p class="muted">
                Total de estudantes: ${institutionStudents.length}
              </p>
              <div class="list">
                ${institutionStudents.map(student => `
                 <div class="card">
  <strong>${student.full_name}</strong>
  <p class="muted">
    ${student.school_year || "Ano escolar não informado"} ·
    ${student.level || "Nível não informado"}
  </p>

  <button
    type="button"
    class="btn btn-secondary"
    data-institution-student-action="edit"
    data-student-id="${student.id}"
    style="margin-top: 10px;"
  >
    Editar
  </button>
</div>
<button
  type="button"
  class="btn btn-secondary"
  data-institution-student-action="delete"
  data-student-id="${student.id}"
  style="margin-top: 10px;"
>
  Excluir
</button>
                `).join("")}
              </div>
            `
          }
        ` : institutionActiveTab === "inscricoes" ? `
  <h2 class="section-title">Inscrições</h2>
  <p class="muted">
    Acompanhe a situação das inscrições dos estudantes da sua instituição.
  </p>

  <div class="students-list">
    ${
      institutionStudents.filter(student =>
  ["submitted", "validated"].includes(student.registration_status)
).length
  ? institutionStudents
      .filter(student =>
        ["submitted", "validated"].includes(student.registration_status)
      )
      .map(student => `
            <div class="card" style="margin-top: 12px;">
              <strong>${student.full_name}</strong>
              <p class="muted">
                ${student.level || "Nível não informado"} ·
                ${student.school_year || "Ano escolar não informado"}
              </p>
              <span class="status">
                ${
                  student.registration_status === "submitted"
                    ? "Inscrição enviada"
                    : student.registration_status === "validated"
                    ? "Inscrição validada"
                    : student.registration_status === "cancelled"
                    ? "Inscrição cancelada"
                    : "Rascunho"
                }
              </span>
            </div>
          `).join("")
        : `<p class="muted">Nenhuma inscrição encontrada.</p>`
    }
  </div>
        ` : institutionActiveTab === "resultados" ? `
          <h2 class="section-title">Resultados</h2>
          <p class="muted">
            Consulte pontuações, classificações e informações sobre premiações.
          </p>
       ` : institutionActiveTab === "instituicao" ? `
  <h2 class="section-title">Minha instituição</h2>
  <p class="muted">
    Consulte os dados cadastrais da sua instituição.
  </p>

  <div class="card" style="margin-top:16px;">
    <p class="eyebrow">DADOS CADASTRAIS</p>

    <div style="margin-top:16px;">
      <strong>Nome oficial</strong>
      <p class="muted">${institutionData?.legal_name || "Não informado"}</p>
    </div>

    <div style="margin-top:16px;">
      <strong>Nome de exibição</strong>
      <p class="muted">${institutionData?.display_name || "Não informado"}</p>
    </div>

    <div style="margin-top:16px;">
   <strong>Código INEP</strong>
<p class="muted">${institutionData?.inep || "Não informado"}</p>
    </div>

    <div style="margin-top:16px;">
      <strong>E-mail de contato</strong>
      <p class="muted">${institutionData?.contact_email || "Não informado"}</p>
    </div>

    <div style="margin-top:16px;">
      <strong>Situação cadastral</strong>
      <p class="muted">
        ${institutionData?.status === "active" ? "Ativa" : institutionData?.status || "Não informada"}
      </p>
    </div>
  </div>
     ` : institutionActiveTab === "prova" ? `
  <h2 class="section-title">Materiais de estudo</h2>
  <p class="muted">
    Acesse materiais educacionais disponibilizados pelo Instituto de Olimpíadas EmFoco, incluindo PDFs, vídeos, links e conteúdos de apoio.
  </p>

  ${
    institutionStudyMaterialsLoading
      ? `<div class="empty">Carregando materiais...</div>`
      : institutionStudyMaterialsMessage
        ? `<div class="empty">${escapeHtml(institutionStudyMaterialsMessage)}</div>`
        : institutionStudyMaterials.length === 0
          ? `<div class="empty">Nenhum material foi publicado até o momento.</div>`
          : `
            <div class="list">
              ${institutionStudyMaterials.map(material => `
                <div class="list-item">
                  <strong>${escapeHtml(material.title)}</strong>

                  ${
                    material.description
                      ? `<p class="muted">${escapeHtml(material.description)}</p>`
                      : ""
                  }

                  ${
                    material.material_type === "text"
                      ? `
                        <div class="study-material-text">
                          ${escapeHtml(material.content_text || "").replace(/\n/g, "<br>")}
                        </div>
                      `
                      : `
                        <a
                          class="btn btn-primary"
                          href="${escapeHtml(material.content_url || "")}"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          ${
                            material.material_type === "pdf"
                              ? "Abrir PDF"
                              : material.material_type === "video"
                                ? "Assistir vídeo"
                                : "Acessar material"
                          }
                        </a>
                      `
                  }
                </div>
              `).join("")}
            </div>
          `
  }
        ` : `
          <h2 class="section-title">Bem-vindo ao Portal ONMF 2027!</h2>
          <p class="muted">Selecione uma área do painel.</p>
        `
      }
    </div>
  `;
}

function render(){
  const isConfirmation =
    window.location.pathname === "/confirmar-acesso";

  const isInstitutionConfirmation =
    window.location.pathname === "/confirmar-acesso-institucional";

  app.innerHTML = passwordRecoveryMode
    ? passwordRecoveryScreen()
    : isConfirmation
    ? confirmAccess()
    : isInstitutionConfirmation
    ? confirmInstitutionAccess()
    : view === "inicio" ? home()
    : view === "administracao" ? admin()
    : view === "instituicao"
    ? institutionSession
      ? institutionDashboard()
      : school()
    : view === "participante" ? participant()
    : login("");
}
function confirmInstitutionAccess() {
  queueMicrotask(() => {
    const form = document.getElementById("institution-confirmation-form");
    if (!form || form.dataset.bound === "true") return;

    form.dataset.bound = "true";

    const message = document.getElementById("institution-confirmation-message");
    const button = form.querySelector('button[type="submit"]');

    form.addEventListener("submit", async event => {
      event.preventDefault();

      const password = document.getElementById("institution-new-password").value;
      const confirmation = document.getElementById("institution-confirm-password").value;

      if (password !== confirmation) {
        message.textContent = "As senhas não coincidem.";
        return;
      }

      if (password.length < 12) {
        message.textContent = "A senha precisa ter pelo menos 12 caracteres.";
        return;
      }

      const token = new URLSearchParams(
        window.location.hash.substring(1)
      ).get("token");

      if (!token) {
        message.textContent = "Link de ativação inválido ou incompleto.";
        return;
      }

      button.disabled = true;
      message.textContent = "Ativando seu acesso institucional...";

      try {
        const response = await fetch(
          SUPABASE_URL + "/functions/v1/confirm-institution-access",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "apikey": SUPABASE_PUBLISHABLE_KEY
            },
            body: JSON.stringify({
              token: token,
              password: password
            })
          }
        );

        const result = await response.json();

        if (!response.ok || result.success !== true) {
          throw new Error(
            result.error || "Não foi possível ativar seu acesso."
          );
        }

        window.history.replaceState(
          null,
          "",
          window.location.pathname
        );

        form.hidden = true;
        message.textContent =
          "Acesso institucional ativado com sucesso! Agora você pode entrar na área da instituição usando seu e-mail e a senha criada.";

      } catch (error) {
        message.textContent =
          error.message || "Não foi possível concluir a ativação.";
        button.disabled = false;
      }
    });
  });

  return `
    <div class="page-head">
      <div>
        <p class="eyebrow">PORTAL ONMF 2027</p>
        <h1>Ativar acesso institucional</h1>
        <p class="muted">Crie uma senha para acessar a área da sua instituição.</p>
      </div>
    </div>

    <div class="card form">
      <p id="institution-confirmation-message">
        Defina sua senha para concluir a ativação.
      </p>

      <form id="institution-confirmation-form">
        <label class="field">
          <span>Nova senha</span>
          <input
            id="institution-new-password"
            type="password"
            minlength="12"
            autocomplete="new-password"
            required
          >
        </label>

        <label class="field">
          <span>Confirme sua senha</span>
          <input
            id="institution-confirm-password"
            type="password"
            minlength="12"
            autocomplete="new-password"
            required
          >
        </label>

        <p class="help">
          Utilize pelo menos 12 caracteres.
        </p>

        <button class="btn" type="submit">
          Ativar meu acesso
        </button>
      </form>
    </div>
  `;
}

// Pesquisa de participantes
document.addEventListener("input", event => {
  if (event.target.id !== "participants-search") return;

  adminParticipantsSearch = event.target.value;

  const cursorPosition = event.target.selectionStart;

  render();

  const searchInput = document.getElementById("participants-search");

  if (searchInput) {
    searchInput.focus();
    searchInput.setSelectionRange(cursorPosition, cursorPosition);
  }
});

// Filtros de participantes
document.addEventListener("change", event => {
  const id = event.target.id;

  if (id === "participants-level") {
    adminParticipantsLevel = event.target.value;
  } else if (id === "participants-origin") {
    adminParticipantsOrigin = event.target.value;
  } else if (id === "participants-status") {
    adminParticipantsStatus = event.target.value;
  } else {
    return;
  }

  render();
});
  // Salvar comunicados no Supabase
document.addEventListener("submit", async event => {
  const form = event.target;

  if (!form.matches("#admin-announcement-form")) return;

  event.preventDefault();

  if (
    view !== "administracao" ||
    adminProfile?.account_type !== "admin_general"
  ) return;

  const formData = new FormData(form);
  const title = String(formData.get("title") || "").trim();

  if (!title) {
    alert("Informe o título do comunicado.");
    return;
  }

  let imageUrl = null;
  let message = null;
  let caption = null;

  if (adminNoticeType === "text") {
    message = String(formData.get("message") || "").trim();

    if (!message) {
      alert("Escreva a mensagem do comunicado.");
      return;
    }
  } else {
    const imageFile = formData.get("image");

    if (!imageFile || !imageFile.size) {
      alert("Selecione uma imagem para o comunicado.");
      return;
    }

    if (imageFile.size > 5 * 1024 * 1024) {
      alert("A imagem deve ter no máximo 5 MB.");
      return;
    }

    const filePath =
      `${Date.now()}-${imageFile.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;

    const { error: uploadError } = await supabaseClient
      .storage
      .from("announcements")
      .upload(filePath, imageFile);

    if (uploadError) {
      alert("Erro ao enviar a imagem: " + uploadError.message);
      return;
    }

    const { data: publicData } = supabaseClient
      .storage
      .from("announcements")
      .getPublicUrl(filePath);

    imageUrl = publicData.publicUrl;
    caption = String(formData.get("caption") || "").trim() || null;
  }

  const announcementData = {
    type: adminNoticeType,
    title,
    message,
    image_url: imageUrl,
    caption,
    is_published: false
  };

  let result;

  if (adminNoticeEditingId) {
    result = await supabaseClient
      .from("announcements")
      .update(announcementData)
      .eq("id", adminNoticeEditingId);
  } else {
    const { data: userData } = await supabaseClient.auth.getUser();

    result = await supabaseClient
      .from("announcements")
      .insert({
        ...announcementData,
        created_by: userData.user?.id || null
      });
  }

  if (result.error) {
    alert("Erro ao salvar comunicado: " + result.error.message);
    return;
  }

  adminNoticeFormOpen = false;
  adminNoticeEditingId = null;
  adminAnnouncementsLoaded = false;

  alert("Comunicado salvo com sucesso!");

  await loadAdminAnnouncements(true);
});
document.addEventListener("click", async event => {

    // Ações da área de comunicados
  const noticeAction = event.target.closest("[data-notice-action]");
  const noticeType = event.target.closest("[data-notice-type]");

  if (
    view === "administracao" &&
    adminProfile?.account_type === "admin_general"
  ) {
    if (noticeAction) {
      const action = noticeAction.dataset.noticeAction;

      if (action === "new") {
  adminNoticeFormOpen = true;
  adminNoticeEditingId = null;
  adminNoticeType = "text";
  render();
  return;
}
      if (action === "delete") {
  const confirmed = confirm(
    "Tem certeza de que deseja excluir este comunicado? Esta ação não poderá ser desfeita."
  );

  if (!confirmed) return;

  const { error } = await supabaseClient
    .from("announcements")
    .delete()
    .eq("id", noticeAction.dataset.noticeId);

  if (error) {
    alert("Erro ao excluir comunicado: " + error.message);
    return;
  }

  adminAnnouncementsLoaded = false;

  alert("Comunicado excluído com sucesso!");

  await loadAdminAnnouncements(true);
  return;
}
if (action === "edit") {
  const notice = adminAnnouncements.find(
    item => item.id === noticeAction.dataset.noticeId
  );

  if (!notice) return;

  adminNoticeEditingId = notice.id;
  adminNoticeType = notice.type;
  adminNoticeFormOpen = true;

  render();

  setTimeout(() => {
    const titleInput = document.getElementById("noticeTitle");
    const messageInput = document.getElementById("noticeMessage");
    const captionInput = document.getElementById("noticeCaption");

    if (titleInput) titleInput.value = notice.title || "";
    if (messageInput) messageInput.value = notice.message || "";
    if (captionInput) captionInput.value = notice.caption || "";
  }, 0);

  return;
}
      if (action === "cancel") {
  adminNoticeFormOpen = false;
  adminNoticeEditingId = null;
  adminNoticeType = "text";
  render();
  return;
}

      if (action === "publish") {
  const confirmed = confirm(
    "Deseja publicar este comunicado? Ele ficará visível para participantes e instituições."
  );

  if (!confirmed) return;

  const { error } = await supabaseClient
    .from("announcements")
    .update({ is_published: true })
    .eq("id", noticeAction.dataset.noticeId);

  if (error) {
    alert("Erro ao publicar comunicado: " + error.message);
    return;
  }

  adminAnnouncementsLoaded = false;
  await loadAdminAnnouncements(true);

  alert("Comunicado publicado com sucesso!");
  return;
}
    }

    if (noticeType) {
      adminNoticeType = noticeType.dataset.noticeType;
      render();
      return;
    }
  }
  // Ações da gestão de administradores auxiliares
  const teamAction = event.target.closest("[data-admin-action]");

  if (
    teamAction &&
    view === "administracao" &&
    adminProfile?.account_type === "admin_general"
  ) {
    const action = teamAction.dataset.adminAction;
    const userId = teamAction.dataset.userId;

    if (action === "refresh") {
      await loadAdminTeam(true);
      return;
    }

    if (action === "cancel-edit") {
      adminEditingUserId = null;
      adminEditingPermissions = [];
      render();
      return;
    }

    const targetUser = adminUsers.find(
      user => user.user_id === userId
    );

    if (!targetUser) return;

    if (action === "edit") {
      teamAction.disabled = true;

      const { data, error } = await supabaseClient
        .from("admin_permissions")
        .select("permission_key")
        .eq("user_id", userId);

      if (error) {
        alert("Não foi possível consultar as permissões.");
        teamAction.disabled = false;
        return;
      }

      adminEditingUserId = userId;
      adminEditingPermissions = (data || []).map(
        item => item.permission_key
      );

      render();
      return;
    }

    if (action === "toggle") {
      const activate = teamAction.dataset.active !== "true";

      const confirmation = activate
        ? "Deseja reativar o acesso deste administrador?"
        : "Deseja suspender o acesso deste administrador?";

      if (!confirm(confirmation)) return;

      teamAction.disabled = true;

      const { error } = await supabaseClient.rpc(
        "set_auxiliary_admin_active",
        {
          p_user_id: userId,
          p_is_active: activate
        }
      );

      if (error) {
        alert(error.message || "Não foi possível alterar o acesso.");
        teamAction.disabled = false;
        return;
      }

      await loadAdminTeam(true);
      return;
    }

    if (action === "remove") {
      if (!confirm(
        "Deseja remover este administrador auxiliar? A conta voltará ao tipo de acesso original."
      )) return;

      teamAction.disabled = true;

      const { error } = await supabaseClient.rpc(
        "remove_auxiliary_admin",
        { p_user_id: userId }
      );

      if (error) {
        alert(error.message || "Não foi possível remover o auxiliar.");
        teamAction.disabled = false;
        return;
      }

      adminEditingUserId = null;
      adminEditingPermissions = [];

      await loadAdminTeam(true);
      return;
    }
  }


// Ações do cadastro de instituições
const institutionAction = event.target.closest(
  "[data-institution-action]"
);

if (
  institutionAction &&
  view === "administracao" &&
  adminTab === "escolas" &&
  adminProfile?.account_type === "admin_general"
) {
  const action = institutionAction.dataset.institutionAction;

  // Abrir formulário de cadastro
  if (action === "new") {
    adminEditingInstitutionId = null;
    adminInstitutionFormOpen = true;
    render();
    return;
  }

  // Abrir formulário de edição
  if (action === "edit") {
    const institutionId =
      institutionAction.dataset.institutionId;

    const institution = adminInstitutions.find(
      item => item.id === institutionId
    );

    if (!institution) {
      alert("Instituição não encontrada.");
      return;
    }

    adminEditingInstitutionId = institutionId;
    adminInstitutionFormOpen = true;
    render();
    return;
  }

  // Excluir instituição
  if (action === "delete") {
    const institutionId =
      institutionAction.dataset.institutionId;

    const institution = adminInstitutions.find(
      item => item.id === institutionId
    );

    if (!institution) {
      alert("Instituição não encontrada.");
      return;
    }

    const confirmed = confirm(
      `Tem certeza de que deseja excluir a instituição "${institution.display_name || institution.legal_name}"? Esta ação não poderá ser desfeita.`
    );

    if (!confirmed) return;

    const { error } = await supabaseClient
      .from("institutions")
      .delete()
      .eq("id", institutionId);

    if (error) {
      alert("Erro ao excluir instituição: " + error.message);
      return;
    }

    adminInstitutionsLoaded = false;
    await loadAdminInstitutions(true);

    alert("Instituição excluída com sucesso!");
    render();
    return;
  }

  // Voltar para a listagem
  if (action === "cancel") {
    adminEditingInstitutionId = null;
    adminInstitutionFormOpen = false;
    render();
    return;
  }
}
// Ações dos materiais de estudo
const studyMaterialAction = event.target.closest("[data-action]");

if (
  studyMaterialAction &&
  view === "administracao" &&
  adminTab === "materiais" &&
  adminProfile?.account_type === "admin_general"
) {
  const action = studyMaterialAction.dataset.action;

  if (action === "new-study-material") {
    adminStudyMaterialEditingId = null;
    adminStudyMaterialFormOpen = true;
    render();
    return;
  }

  if (action === "cancel-study-material") {
    adminStudyMaterialFormOpen = false;
    adminStudyMaterialEditingId = null;
    render();
    return;
  }
  if (action === "edit-study-material") {
  const materialId = studyMaterialAction.dataset.materialId;

  const material = adminStudyMaterials.find(
    item => item.id === materialId
  );

  if (!material) {
    alert("Material não encontrado.");
    return;
  }

  adminStudyMaterialEditingId = materialId;
  adminStudyMaterialFormOpen = true;

  render();
  return;
}if (action === "delete-study-material") {
  const materialId = studyMaterialAction.dataset.materialId;

  const material = adminStudyMaterials.find(
    item => item.id === materialId
  );

  if (!material) {
    alert("Material não encontrado.");
    return;
  }

  const confirmed = confirm(
    `Tem certeza de que deseja excluir "${material.title}"? Esta ação não poderá ser desfeita.`
  );

  if (!confirmed) return;

  studyMaterialAction.disabled = true;

  const { error } = await supabaseClient
    .from("study_materials")
    .delete()
    .eq("id", materialId);

  if (error) {
    alert("Não foi possível excluir o material: " + error.message);
    studyMaterialAction.disabled = false;
    return;
  }

  adminStudyMaterialsMessage = "";
  adminStudyMaterialFormOpen = false;
  adminStudyMaterialEditingId = null;

  await loadAdminStudyMaterials(true);

  alert("Material excluído com sucesso!");
  return;
}
}
  // Encerrar sessão administrativa
  const adminLogout = event.target.closest("#admin-logout");

  if (adminLogout) {
    adminLogout.disabled = true;

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
      adminLogout.disabled = false;

      alert(
        "Não foi possível encerrar a sessão. Tente novamente."
      );

      return;
    }

    adminSession = null;
    adminProfile = null;
    adminPermissions = [];
    adminAuthChecked = true;
    adminAuthMessage = "";
    adminTab = "visao";

    render();
    return;
  }

  // Navegação da área do participante
  const participantButton =
  event.target.closest("[data-participant-tab]");

if (
  participantButton &&
  view === "participante" &&
  participantSession
) {
  participantTab = participantButton.dataset.participantTab;

  if (participantTab === "products") {
    await loadParticipantProducts();
    return;
  }

  if (participantTab === "simulations") {
    await loadParticipantSimulations();
    return;
  }

  render();
  return;
}
const simulationButton =
  event.target.closest("[data-simulation-action]");

if (
  simulationButton &&
  view === "participante" &&
  participantSession
) {
  const action = simulationButton.dataset.simulationAction;
  const simulationId = simulationButton.dataset.simulationId;

  if (action === "start") {
    participantSelectedSimulation =
      participantSimulations.find(
        simulation => simulation.id === simulationId
      );

    if (participantSelectedSimulation) {
      render();
    }

    return;
  }

  if (action === "submit") {
    const questions =
      participantSelectedSimulation?.questions || [];

    const selectedAnswers = document.querySelectorAll(
      "input[data-simulation-question]:checked"
    );

    if (selectedAnswers.length !== questions.length) {
      alert("Responda a todas as questões antes de enviar.");
      return;
    }

    const answers = Array.from(
      selectedAnswers,
      input => Number(input.value)
    );

    simulationButton.disabled = true;
    simulationButton.textContent = "Corrigindo...";

    const { data, error } = await supabaseClient.rpc(
      "submit_simulation_attempt",
      {
        p_simulation_id: simulationId,
        p_answers: answers
      }
    );

    if (error) {
      console.error("Erro ao enviar simulado:", error);
      alert(error.message || "Não foi possível enviar suas respostas.");
      simulationButton.disabled = false;
      simulationButton.textContent = "Enviar respostas";
      return;
    }

    alert(
      `Simulado concluído!\n\n` +
      `Pontuação: ${data.score} de ${data.max_score}\n` +
      `Acertos: ${data.correct_count} de ${data.total_questions}`
    );

    participantSelectedSimulation = null;
    render();
    return;
  }
}

  // Ações de gestão de produtos oficiais
const productAction = event.target.closest("[data-products-action]");

if (
  productAction &&
  view === "administracao" &&
  adminProfile?.account_type === "admin_general"
) {
  const action = productAction.dataset.productsAction;

  if (action === "new") {
    adminEditingProductId = null;
    adminProductFormOpen = true;
    render();
    return;
  }

  if (action === "edit") {
    adminEditingProductId = productAction.dataset.productId;
    adminProductFormOpen = true;
    render();
    return;
  }

  if (action === "back") {
    adminProductFormOpen = false;
    adminEditingProductId = null;
    render();
    return;
  }
if (action === "delete") {
  const productId = productAction.dataset.productId;

  const product = adminProducts.find(
    item => item.id === productId
  );

  if (!product) return;

  const confirmed = confirm(
    `Tem certeza de que deseja excluir o produto "${product.name}"? Essa ação não poderá ser desfeita.`
  );

  if (!confirmed) return;

  const { error } = await supabaseClient
    .from("official_products")
    .delete()
    .eq("id", productId);

  if (error) {
    alert("Não foi possível excluir o produto: " + error.message);
    return;
  }

  adminProductsMessage = "";
  await loadAdminProducts(true);

  alert("Produto excluído com sucesso!");
  return;
}
  if (action === "refresh") {
    await loadAdminProducts(true);
    return;
  }
}
  // Ações da gestão acadêmica
  // Ações de gestão de simulados
const examAction = event.target.closest("[data-exam-action]");

if (
  examAction &&
  view === "administracao" &&
  adminProfile?.account_type === "admin_general"
) {
  const action = examAction.dataset.examAction;
if (action === "add-question") {
  const fields = document.querySelectorAll(
    "#admin-exam-form [data-question-index]"
  );

  fields.forEach(field => {
    const index = Number(field.dataset.questionIndex);
    const question = adminSimulationQuestions[index];

    if (!question) return;

    if (field.dataset.optionIndex !== undefined) {
      question.options[Number(field.dataset.optionIndex)] = field.value;
    } else if (field.dataset.questionField === "statement") {
      question.statement = field.value;
    } else if (field.dataset.questionField === "correct") {
      question.correct = field.value;
    } else if (field.dataset.questionField === "points") {
      question.points = Number(field.value);
    }
  });

  adminSimulationQuestions.push({
    statement: "",
    options: ["", "", "", ""],
    correct: "0",
    points: 1
  });

  render();
  return;
}
  if (action === "new") {
    adminEditingExamId = null;
    adminExamFormOpen = true;
    render();
    return;
  }
    if (action === "edit") {
    const examId = examAction.dataset.examId;

    const exam = adminExams.find(
      item => item.id === examId
    );

    if (!exam) {
      alert("Não foi possível localizar este simulado.");
      return;
    }

    adminEditingExamId = examId;

    adminSimulationQuestions = Array.isArray(exam.questions)
      ? exam.questions.map(question => ({
          statement: question.statement || "",
          options: Array.isArray(question.options)
            ? [...question.options]
            : ["", "", "", ""],
          correct: String(question.correct ?? "0"),
          points: Number(question.points) || 1
        }))
      : [];

    if (!adminSimulationQuestions.length) {
      adminSimulationQuestions = [{
        statement: "",
        options: ["", "", "", ""],
        correct: "0",
        points: 1
      }];
    }

    adminExamFormOpen = true;
    render();
    return;
  }
if (action === "delete") {
  const examId = examAction.dataset.examId;

  const confirmed = confirm(
    "Tem certeza de que deseja excluir este simulado? Essa ação não poderá ser desfeita."
  );

  if (!confirmed) return;

  try {
    const { error } = await supabaseClient
      .from("official_exams")
      .delete()
      .eq("id", examId);

    if (error) throw error;

    adminExamsMessage = "";
    await loadAdminExams(true);

    alert("Simulado excluído com sucesso!");

  } catch (error) {
    console.error("Erro ao excluir simulado:", error);
    alert(error.message || "Não foi possível excluir o simulado.");
  }

  return;
}
  if (action === "refresh") {
    await loadAdminExams(true);
    return;
  }
  if (action === "back") {
  adminExamFormOpen = false;
  adminEditingExamId = null;
  adminSimulationQuestions = [];
  render();
  return;
}
}
const academicAction = event.target.closest("[data-academic-action]");

if (
  academicAction &&
  view === "administracao" &&
  adminProfile?.account_type === "admin_general"
) {
 adminAcademicSection =
  academicAction.dataset.academicAction === "back"
    ? ""
    : academicAction.dataset.academicAction;
  if (adminAcademicSection === "simulados") {
  loadAdminExams();
  return;
}
  render();
  return;
}
// Ações de visualização de participantes
const participantAction = event.target.closest("[data-participant-action]");

if (
  participantAction &&
  view === "administracao" &&
  adminProfile?.account_type === "admin_general"
) {
  const action = participantAction.dataset.participantAction;

  if (action === "view") {
    const participantId = participantAction.dataset.participantId;

    adminSelectedParticipant = adminParticipants.find(
      item => item.id === participantId
    ) || null;
  }

  if (action === "back") {
    adminSelectedParticipant = null;
  }

  render();
  return;
}
  // Atualizar lista de participantes
const participantsAction = event.target.closest("[data-participants-action]");

if (participantsAction) {
  const action = participantsAction.dataset.participantsAction;

  if (
    action === "refresh" &&
    view === "administracao" &&
    adminProfile?.account_type === "admin_general"
  ) {
    await loadAdminParticipants(true);
    return;
  }
}
// Navegação da área institucional
const institutionTabButton =
  event.target.closest("[data-institution-tab]");

if (
  institutionTabButton &&
  view === "instituicao" &&
  institutionSession
) {
  institutionActiveTab =
    institutionTabButton.dataset.institutionTab;

if (
  institutionActiveTab === "estudantes" ||
  institutionActiveTab === "inscricoes"
) {
  await loadInstitutionStudents();
  return;
}

if (institutionActiveTab === "prova") {
  await loadInstitutionStudyMaterials();
  return;
}

  render();
  return;
}
  // Abrir formulário de cadastro de estudante
const addInstitutionStudentButton =
  event.target.closest('[data-institution-student-action="add"]');

if (
  addInstitutionStudentButton &&
  view === "instituicao" &&
  institutionSession
) {
  institutionStudentFormOpen = true;
  render();
  return;
}
  const editInstitutionStudentButton =
  event.target.closest('[data-institution-student-action="edit"]');

if (
  editInstitutionStudentButton &&
  view === "instituicao" &&
  institutionSession
) {
  const studentId = editInstitutionStudentButton.dataset.studentId;

  const student = institutionStudents.find(
    item => item.id === studentId
  );

  if (!student) return;

  institutionEditingStudentId = student.id;
  institutionStudentFormOpen = true;
  institutionActiveTab = "estudantes";

  render();
  return;
}
  // Excluir estudante da instituição
const deleteInstitutionStudentButton =
  event.target.closest('[data-institution-student-action="delete"]');

if (
  deleteInstitutionStudentButton &&
  view === "instituicao" &&
  institutionSession &&
  institutionData?.id
) {
  const studentId = deleteInstitutionStudentButton.dataset.studentId;

  const student = institutionStudents.find(
    item => item.id === studentId
  );

  if (!student) {
    alert("Estudante não encontrado.");
    return;
  }

  const confirmed = confirm(
    `Tem certeza de que deseja excluir o estudante "${student.full_name}"? Esta ação não poderá ser desfeita.`
  );

  if (!confirmed) return;

  deleteInstitutionStudentButton.disabled = true;
  deleteInstitutionStudentButton.textContent = "Excluindo...";

  const { error } = await supabaseClient
    .from("institution_students")
    .delete()
    .eq("id", studentId)
    .eq("institution_id", institutionData.id);

  if (error) {
    alert("Não foi possível excluir o estudante: " + error.message);
    deleteInstitutionStudentButton.disabled = false;
    deleteInstitutionStudentButton.textContent = "Excluir";
    return;
  }

  institutionEditingStudentId = null;
  institutionStudentFormOpen = false;
  institutionStudentsMessage = "Estudante excluído com sucesso!";

  await loadInstitutionStudents(true);
  return;
}
  // Navegação geral
  const viewButton = event.target.closest("[data-view]");

  if (viewButton) {
    event.preventDefault();
    go(viewButton.dataset.view);
    return;
  }

  // Abas administrativas: somente administrador geral
  const adminTabButton = event.target.closest("[data-tab]");

  if (
  adminTabButton &&
  adminProfile?.account_type === "admin_general"
) {
  adminTab = adminTabButton.dataset.tab;

  if (adminTab === "alunos") {
  await loadAdminParticipants();
  render();
  return;
}

  if (adminTab === "produtos") {
    await loadAdminProducts();
    return;
  }

  render();
}
});
// Atualizar campo conforme o tipo de material
document.addEventListener("change", event => {
  if (event.target.id !== "studyMaterialType") return;

  const contentField = document.getElementById(
    "study-material-content-field"
  );

  if (!contentField) return;

  contentField.innerHTML = adminStudyMaterialContentField({
    material_type: event.target.value
  });
});
document.addEventListener("submit", async event => {
// Salvar materiais de estudo
if (event.target.id === "admin-study-material-form") {
  event.preventDefault();

  if (adminProfile?.account_type !== "admin_general") return;

  const form = event.target;
  const formData = new FormData(form);
  const saveButton = form.querySelector('button[type="submit"]');

  saveButton.disabled = true;
  saveButton.textContent = "Salvando...";

  try {
    const materialType = formData.get("material_type");
    const existingMaterial = adminStudyMaterials.find(
      item => item.id === adminStudyMaterialEditingId
    );

    let contentUrl = existingMaterial?.content_url || null;
    let contentText = null;

    if (materialType === "pdf") {
      const file = formData.get("content_file");

      if (file && file.size > 0) {
        if (file.type !== "application/pdf") {
          throw new Error("Selecione um arquivo PDF válido.");
        }

        if (file.size > 20 * 1024 * 1024) {
          throw new Error("O arquivo PDF deve ter no máximo 20 MB.");
        }

        const safeName = file.name.replace(
          /[^a-zA-Z0-9._-]/g,
          "_"
        );

        const filePath = `${Date.now()}-${safeName}`;

        const { error: uploadError } = await supabaseClient
          .storage
          .from("study-materials")
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: publicData } = supabaseClient
          .storage
          .from("study-materials")
          .getPublicUrl(filePath);

        contentUrl = publicData.publicUrl;
      }

      if (!contentUrl) {
        throw new Error("Selecione um arquivo PDF.");
      }
    }

    if (materialType === "video" || materialType === "link") {
      contentUrl = formData.get("content_url").trim();

      if (!contentUrl) {
        throw new Error("Informe o endereço do material.");
      }

      const parsedUrl = new URL(contentUrl);

      if (!["https:", "http:"].includes(parsedUrl.protocol)) {
        throw new Error("Informe um endereço válido.");
      }
    }

    if (materialType === "text") {
      contentText = formData.get("content_text").trim();

      if (!contentText) {
        throw new Error("Digite o conteúdo do material.");
      }
    }

    const materialData = {
      title: formData.get("title").trim(),
      description: formData.get("description").trim() || null,
      material_type: materialType,
      content_url: contentUrl,
      content_text: contentText,
      is_published: formData.get("is_published") === "true"
    };

    let result;

    if (adminStudyMaterialEditingId) {
      result = await supabaseClient
        .from("study_materials")
        .update(materialData)
        .eq("id", adminStudyMaterialEditingId);
    } else {
      result = await supabaseClient
        .from("study_materials")
        .insert(materialData);
    }

    if (result.error) throw result.error;

    adminStudyMaterialFormOpen = false;
    adminStudyMaterialEditingId = null;
    adminStudyMaterialsMessage = "";

    await loadAdminStudyMaterials(true);

    alert("Material salvo com sucesso!");
    return;

  } catch (error) {
    console.error("Erro ao salvar material:", error);

    alert(error.message || "Não foi possível salvar o material.");

    saveButton.disabled = false;
    saveButton.textContent = "Salvar material";
  }
}
  // Cadastro e edição de instituições
  
if (event.target.id === "admin-institution-form") {
  event.preventDefault();

  if (adminProfile?.account_type !== "admin_general") {
    return;
  }

  const form = event.target;
  const button = form.querySelector("button[type='submit']");
  const message = document.getElementById(
    "admin-institution-message"
  );

  const formData = new FormData(form);

  const institutionData = {
  legal_name: formData.get("legal_name").trim(),
  display_name: formData.get("display_name").trim() || null,
  inep: formData.get("inep").trim() || null,
  contact_email: formData.get("contact_email").trim(),
  status: formData.get("status")
};

  button.disabled = true;
  message.textContent = "Salvando instituição...";

  const isNewInstitution = !adminEditingInstitutionId;

  let result;

  if (isNewInstitution) {
    result = await supabaseClient
      .from("institutions")
      .insert(institutionData)
      .select("id")
      .single();
  } else {
    result = await supabaseClient
      .from("institutions")
      .update(institutionData)
      .eq("id", adminEditingInstitutionId);
  }

  if (result.error) {
    message.textContent =
      result.error.message ||
      "Não foi possível salvar a instituição.";

    button.disabled = false;
    return;
  }

  let inviteSent = false;

  if (isNewInstitution) {
    message.textContent = "Enviando convite ao professor...";
const { data: authData } =
  await supabaseClient.auth.getSession();

console.log(
  "Sessão antes do convite:",
  authData.session?.user?.id,
  authData.session?.user?.email
);
    const { error: inviteError } =
      await supabaseClient.functions.invoke(
        "request-institution-access",
        {
          body: {
            institution_id: result.data.id
          }
        }
      );

    if (inviteError) {
      console.error("Erro ao enviar convite:", inviteError);

      alert(
        "Instituição cadastrada, mas o convite não foi enviado. Será necessário reenviar."
      );
    } else {
      inviteSent = true;
    }
  }

  adminEditingInstitutionId = null;
  adminInstitutionFormOpen = false;

  if (isNewInstitution) {
    adminInstitutionsMessage = inviteSent
      ? "Instituição cadastrada e convite enviado ao professor."
      : "Instituição cadastrada. O envio do convite precisa ser verificado.";
  } else {
    adminInstitutionsMessage = "Instituição atualizada com sucesso.";
  }

  await loadAdminInstitutions(true);
  return;
}

// Salvar produtos oficiais
if (event.target.id === "admin-product-form") {
  event.preventDefault();

  const form = event.target;
  const formData = new FormData(form);
  const saveButton = form.querySelector('button[type="submit"]');

  saveButton.disabled = true;
  saveButton.textContent = "Salvando...";

  try {
    const productName = formData.get("name").trim();
    const imageFile = formData.get("image");

    let imageUrl = adminProducts.find(
      item => item.id === adminEditingProductId
    )?.image_url || null;

    // Enviar imagem para o Supabase Storage
    if (imageFile && imageFile.size > 0) {
      if (!imageFile.type.startsWith("image/")) {
        throw new Error("Selecione um arquivo de imagem válido.");
      }

      const safeFileName = imageFile.name.replace(
        /[^a-zA-Z0-9._-]/g,
        "_"
      );

      const filePath = `${Date.now()}-${safeFileName}`;

      const { error: uploadError } = await supabaseClient
        .storage
        .from("official-products")
        .upload(filePath, imageFile);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabaseClient
        .storage
        .from("official-products")
        .getPublicUrl(filePath);

      imageUrl = publicUrlData.publicUrl;
    }

    const sizesText = formData.get("sizes").trim();

    const productData = {
      name: productName,
      description: formData.get("description").trim(),
      price: Number(formData.get("price")),
      image_url: imageUrl,
      sizes: sizesText
        ? sizesText.split(",").map(size => size.trim()).filter(Boolean)
        : [],
      purchase_url: formData.get("purchase_url").trim() || null,
      is_active: formData.get("is_active") === "true",
      updated_at: new Date().toISOString()
    };

    let result;

    if (adminEditingProductId) {
      result = await supabaseClient
        .from("official_products")
        .update(productData)
        .eq("id", adminEditingProductId);
    } else {
      result = await supabaseClient
        .from("official_products")
        .insert(productData);
    }

    if (result.error) throw result.error;

    adminProductFormOpen = false;
    adminEditingProductId = null;
    adminProductsMessage = "";

    await loadAdminProducts(true);

    return;

  } catch (error) {
    console.error("Erro ao salvar produto:", error);

    adminProductsMessage =
      error.message || "Não foi possível salvar o produto.";

    alert(adminProductsMessage);

    saveButton.disabled = false;
    saveButton.textContent = "Salvar produto";
  }
}
  // Salvar simulados
if (event.target.id === "admin-exam-form") {
  event.preventDefault();

  const form = event.target;
  const formData = new FormData(form);
  const saveButton = form.querySelector('button[type="submit"]');

  saveButton.disabled = true;
  saveButton.textContent = "Salvando...";

  try {
    // Atualizar os dados das questões antes de salvar
    const fields = form.querySelectorAll("[data-question-index]");

    fields.forEach(field => {
      const index = Number(field.dataset.questionIndex);
      const question = adminSimulationQuestions[index];

      if (!question) return;

      if (field.dataset.optionIndex !== undefined) {
        question.options[Number(field.dataset.optionIndex)] = field.value.trim();
      } else if (field.dataset.questionField === "statement") {
        question.statement = field.value.trim();
      } else if (field.dataset.questionField === "correct") {
        question.correct = field.value;
      } else if (field.dataset.questionField === "points") {
        question.points = Number(field.value);
      }
    });

    // Validar as questões
    if (!adminSimulationQuestions.length) {
      throw new Error("Adicione pelo menos uma questão.");
    }

    for (let i = 0; i < adminSimulationQuestions.length; i++) {
      const question = adminSimulationQuestions[i];

      if (
        !question.statement ||
        question.options.some(option => !option.trim()) ||
        !Number.isInteger(question.points) ||
        question.points < 1
      ) {
        throw new Error(`Verifique o preenchimento da questão ${i + 1}.`);
      }
    }

    const simulationData = {
      title: formData.get("title").trim(),
      level: formData.get("level"),
      description: formData.get("description").trim(),
      questions: adminSimulationQuestions,
      is_active: formData.get("is_active") === "true",
      updated_at: new Date().toISOString()
    };

    let result;

    if (adminEditingExamId) {
      result = await supabaseClient
        .from("official_exams")
        .update(simulationData)
        .eq("id", adminEditingExamId);
    } else {
      result = await supabaseClient
        .from("official_exams")
        .insert(simulationData);
    }

    if (result.error) throw result.error;

    adminExamFormOpen = false;
    adminEditingExamId = null;
    adminSimulationQuestions = [];
    adminExamsMessage = "";

    await loadAdminExams(true);

    return;

  } catch (error) {
    console.error("Erro ao salvar simulado:", error);

    alert(error.message || "Não foi possível salvar o simulado.");

    saveButton.disabled = false;
    saveButton.textContent = "Salvar simulado";
  }
}
  if (event.target.id !== "admin-aux-permissions-form") return;

  event.preventDefault();

  if (
    adminProfile?.account_type !== "admin_general" ||
    !adminEditingUserId
  ) {
    return;
  }

  const form = event.target;
  const button = form.querySelector("button[type='submit']");
  const message = document.getElementById("admin-team-form-message");

  const permissions = Array.from(
    form.querySelectorAll(
      'input[name="permissions"]:checked'
    )
  ).map(input => input.value);

  button.disabled = true;
  message.textContent = "Salvando permissões...";

  const { error } = await supabaseClient.rpc(
    "configure_auxiliary_admin",
    {
      p_user_id: adminEditingUserId,
      p_permissions: permissions
    }
  );

  if (error) {
    message.textContent =
      error.message || "Não foi possível salvar as permissões.";

    button.disabled = false;
    return;
  }

  adminEditingUserId = null;
  adminEditingPermissions = [];

  adminTeamMessage = "Administrador auxiliar configurado com sucesso.";

  await loadAdminTeam(true);
});

render();
