const app=document.getElementById('app');
const demoSchools=[{name:'Escola Exemplo',city:'Juazeiro–BA',cnpj:'00.000.000/0001-00',students:32,status:'Ativa'},{name:'Colégio Modelo',city:'Petrolina–PE',cnpj:'11.111.111/0001-11',students:18,status:'Pendente'}];
const demoStudents=[{name:'Ana Exemplo',level:'N1',school:'Escola Exemplo',type:'Institucional'},{name:'Bruno Modelo',level:'N2',school:'—',type:'Individual'},{name:'Carla Exemplo',level:'N3',school:'Colégio Modelo',type:'Institucional'}];
let view='inicio',adminTab='visao',schoolTab='visao';
let participantSession = null;
let participantRegistration = null;
let participantAuthChecked = false;
let participantAuthLoading = false;
let participantAuthMessage = "";
let participantTab = "overview";
const TURNSTILE_SITE_KEY = '0x4AAAAAAGi6a4F4QB9KdHch';
const SUPABASE_URL = 'https://ddrxxuwgnzdlkivicazd.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_2dbDGTclnqKDFSEp_Bomng_Zcbiia0O';

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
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
function admin(){return `<div class="page-head"><div><a href="#" class="back" data-view="inicio">← Início</a><p class="eyebrow">ÁREA RESTRITA · DEMONSTRAÇÃO</p><h1>Painel administrativo</h1><p class="muted">Estrutura prevista para o administrador geral e administradores auxiliares.</p></div><span class="pill gold">Prévia sem login</span></div>
<div class="notice"><b>Importante:</b> os dados abaixo são fictícios. O painel ainda não está conectado a banco de dados nem permite alterações reais.</div>
<div class="stats"><div class="card stat"><span>Participantes (exemplo)</span><strong>600+</strong></div><div class="card stat"><span>Instituições (exemplo)</span><strong>—</strong></div><div class="card stat"><span>Inscrições individuais</span><strong>—</strong></div><div class="card stat"><span>Inscrições institucionais</span><strong>—</strong></div></div>
<nav class="menu">${[['visao','Visão geral'],['escolas','Instituições'],['alunos','Participantes'],['equipe','Administradores'],['inscricoes','Controle de inscrições'],['integracoes','Integrações']].map(([k,t])=>`<button class="${adminTab===k?'active':''}" data-tab="${k}">${t}</button>`).join('')}</nav>${adminContent()}`}
function adminContent(){if(adminTab==='escolas')return `<div class="card"><div class="row" style="justify-content:space-between"><h2 class="section-title">Instituições cadastradas</h2><button class="btn small" disabled>+ Cadastrar escola</button></div><div class="table-wrap"><table class="table"><tr><th>Instituição</th><th>Localidade</th><th>CNPJ (fictício)</th><th>Estudantes</th><th>Status</th></tr>${demoSchools.map(s=>`<tr><td>${s.name}</td><td>${s.city}</td><td>${s.cnpj}</td><td>${s.students}</td><td><span class="pill ${s.status==='Ativa'?'':'gold'}">${s.status}</span></td></tr>`).join('')}</table></div><p class="help">No sistema conectado, você poderá cadastrar escolas manualmente e criar o primeiro usuário responsável por cada instituição.</p></div>`;
if(adminTab==='alunos')return `<div class="card"><h2 class="section-title">Participantes de demonstração</h2><div class="table-wrap"><table class="table"><tr><th>Nome fictício</th><th>Nível</th><th>Vínculo</th><th>Modalidade</th></tr>${demoStudents.map(s=>`<tr><td>${s.name}</td><td>${s.level}</td><td>${s.school}</td><td>${s.type}</td></tr>`).join('')}</table></div><p class="help">Os participantes institucionais serão gerenciados pela própria escola. Os individuais serão recebidos por integração com o formulário.</p></div>`;
if(adminTab==='equipe')return `<div class="split"><div class="card"><h2 class="section-title">Equipe administrativa</h2><div class="empty">Nenhum administrador auxiliar cadastrado nesta demonstração.</div></div><div class="card"><h2 class="section-title">Níveis de permissão</h2><p><b>Administrador geral</b><br><span class="muted">Acesso total, inclusive gestão da equipe.</span></p><p><b>Administrador auxiliar</b><br><span class="muted">Permissões definidas pelo administrador geral.</span></p><button class="btn" disabled>+ Convidar administrador</button></div></div>`;
if(adminTab==='inscricoes')return `<div class="grid" style="grid-template-columns:repeat(2,1fr)"><div class="card"><h2 class="section-title">Inscrições individuais</h2><span class="pill gold">Controle administrativo</span><p class="help">Abrir ou encerrar o recebimento, consultar registros sincronizados e acompanhar lotes.</p><button class="btn light" disabled>Configurar inscrições</button></div><div class="card"><h2 class="section-title">Inscrições institucionais</h2><span class="pill gold">Controle administrativo</span><p class="help">Gerenciar solicitações, aprovar escolas e controlar o prazo institucional.</p><button class="btn light" disabled>Configurar instituições</button></div></div>`;
if(adminTab==='integracoes')return `<div class="card"><h2 class="section-title">Integração com Google Forms e Sheets</h2><p>Fluxo planejado: Google Forms → Google Sheets → sincronização segura com o banco de dados do Portal ONMF.</p><ol class="help"><li>Identificar os formulários individuais e institucionais existentes.</li><li>Verificar as colunas e os campos das planilhas de respostas.</li><li>Configurar uma integração autenticada, sem expor credenciais no navegador.</li><li>Testar importação e prevenção de inscrições duplicadas.</li></ol><div class="notice">Não cole aqui chaves privadas, tokens ou senhas do Google. A integração ainda não está conectada.</div></div>`;
return `<div class="grid" style="grid-template-columns:repeat(2,1fr)"><div class="card"><h2 class="section-title">Gestão de instituições</h2><p class="muted">Cadastro manual, responsáveis, representantes e listas de estudantes.</p><button class="btn light" data-tab="escolas">Ver instituições</button></div><div class="card"><h2 class="section-title">Gestão de participantes</h2><p class="muted">Organização separada das inscrições individuais e institucionais.</p><button class="btn light" data-tab="alunos">Ver participantes</button></div><div class="card"><h2 class="section-title">Equipe e permissões</h2><p class="muted">Você será o administrador geral; os auxiliares terão permissões limitadas.</p><button class="btn light" data-tab="equipe">Gerenciar equipe</button></div><div class="card"><h2 class="section-title">Configurações</h2><p class="muted">Controle de inscrições, comunicados e integrações.</p><button class="btn light" data-tab="inscricoes">Ver controles</button></div></div>`}
function school(){return `<div class="page-head"><div><a href="#" class="back" data-view="inicio">← Início</a><p class="eyebrow">ÁREA INSTITUCIONAL</p><h1>Instituição de ensino</h1><p class="muted">Acesso do professor responsável e dos representantes autorizados.</p></div></div><div class="card form"><h2 class="section-title">Acesso da instituição</h2><label class="field"><span>E-mail cadastrado</span><input disabled type="email" placeholder="professor@escola.edu.br"></label><label class="field"><span>Senha</span><input disabled type="password" placeholder="Senha da instituição"></label><button class="btn" disabled>Entrar</button><p class="help">A conta da escola será criada pela administração geral. O professor responsável poderá solicitar ou autorizar acesso ao diretor e a outros representantes.</p></div><div class="card" style="margin-top:16px"><h2 class="section-title">O que haverá no painel institucional</h2><ul class="help"><li>Dados e informações da instituição.</li><li>Cadastro e importação de estudantes em lote.</li><li>Consulta da lista de inscritos e situação das inscrições.</li><li>Gestão dos representantes autorizados.</li><li>Comunicados enviados pela organização.</li></ul></div>`}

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
      ["exam", "Prova", "▣"],
      ["awards", "Premiação", "✦"],
      ["certificates", "Certificados", "◇"],
      ["notices", "Comunicados", "◉"],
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
        ${["exam", "awards", "certificates", "notices"].includes(key)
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
          <button type="button" data-participant-tab="exam">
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
      section = `
        <div class="onmf-participant-empty">
          <span class="onmf-participant-emptyicon">${item.icon}</span>
          <span class="onmf-participant-kicker">${item.kicker}</span>
          <h2>${item.title}</h2>
          <p>${item.description}</p>
          <span class="onmf-participant-coming">Conteúdo ainda não disponível</span>
        </div>`;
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


function render(){
  const params = new URLSearchParams(window.location.search);
  const isConfirmation = window.location.pathname === "/confirmar-acesso";
  app.innerHTML = isConfirmation
    ? confirmAccess()
    : view==='inicio'?home()
    : view==='administracao'?admin()
    : view==='instituicao'?school()
    : view==='participante'?participant()
    : login('');
}
document.addEventListener('click',e=>{const p=e.target.closest('[data-participant-tab]');if(p && view==='participante' && participantSession){participantTab=p.dataset.participantTab;render();return}const v=e.target.closest('[data-view]');if(v){e.preventDefault();go(v.dataset.view);return}const t=e.target.closest('[data-tab]');if(t){adminTab=t.dataset.tab;render();}});
render();
