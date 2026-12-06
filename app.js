const app=document.getElementById('app');
const demoSchools=[{name:'Escola Exemplo',city:'Juazeiro–BA',cnpj:'00.000.000/0001-00',students:32,status:'Ativa'},{name:'Colégio Modelo',city:'Petrolina–PE',cnpj:'11.111.111/0001-11',students:18,status:'Pendente'}];
const demoStudents=[{name:'Ana Exemplo',level:'N1',school:'Escola Exemplo',type:'Institucional'},{name:'Bruno Modelo',level:'N2',school:'—',type:'Individual'},{name:'Carla Exemplo',level:'N3',school:'Colégio Modelo',type:'Institucional'}];
let view='inicio',adminTab='visao',schoolTab='visao';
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
function participant(){return `<div class="page-head"><div><a href="#" class="back" data-view="inicio">← Início</a><p class="eyebrow">ÁREA DO PARTICIPANTE</p><h1>Participante individual</h1><p class="muted">Área destinada a quem realizou inscrição individual.</p></div></div><div class="card form"><h2 class="section-title">Acessar minha inscrição</h2><label class="field"><span>E-mail utilizado na inscrição</span><input disabled type="email" placeholder="seuemail@exemplo.com"></label><label class="field"><span>Senha</span><input disabled type="password" placeholder="Sua senha"></label><button class="btn" disabled>Entrar</button><p class="help">Após a integração com o formulário, a conta será vinculada à inscrição existente por um processo de validação. Participantes inscritos por escolas serão gerenciados no painel institucional, sem precisar de conta individual nesta primeira estrutura.</p></div>`}
function confirmAccess(){
  return `<div class="page-head"><div>
    <p class="eyebrow">PORTAL ONMF 2027</p>
    <h1>Confirmação de e-mail</h1>
    <p class="muted">Estamos verificando seu link de confirmação.</p>
  </div></div>
  <div class="card form">
    <p id="confirmation-message">Aguarde enquanto validamos seu acesso.</p>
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
document.addEventListener('click',e=>{const v=e.target.closest('[data-view]');if(v){e.preventDefault();go(v.dataset.view);return}const t=e.target.closest('[data-tab]');if(t){adminTab=t.dataset.tab;render();}});
render();
