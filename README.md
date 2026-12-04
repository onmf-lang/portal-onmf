# Portal ONMF 2027 — versão 2 (protótipo de áreas)

Esta versão organiza a interface em três áreas:
- Administração geral e auxiliares;
- Instituições, com professor responsável e representantes;
- Participantes individuais.

## Estado desta versão
É uma **demonstração de interface**. Os dados apresentados são fictícios. Login, banco de dados, criação de contas, importação de estudantes e integração com Google Forms/Sheets ainda não estão ativos. Não inserir dados pessoais reais.

## Publicar no Cloudflare Workers
O projeto usa arquivos estáticos na raiz do repositório. Mantenha o `wrangler.jsonc` já existente no repositório e substitua os arquivos `index.html`, `styles.css` e `app.js` pelos desta pasta. Faça commit no GitHub e, no Cloudflare, solicite uma nova implantação se ela não começar automaticamente.

## Próxima etapa: backend seguro
A arquitetura recomendada é Supabase para autenticação e PostgreSQL, com Row Level Security (RLS), mantendo o front-end no Cloudflare Workers. Antes de cadastrar usuários reais:
1. Criar o projeto Supabase.
2. Configurar tabelas e políticas RLS para perfis, instituições, representantes e inscrições.
3. Criar o primeiro administrador geral por procedimento de bootstrap seguro.
4. Criar convites para administradores auxiliares e responsáveis institucionais.
5. Configurar integração segura com Google Sheets/Forms.
6. Testar isolamento de dados entre escolas e contas.

**Nunca colocar senha de administrador, chave `service_role`, token privado ou credenciais Google no JavaScript público ou no GitHub.** O primeiro administrador não deve ser criado por um formulário público de cadastro.
