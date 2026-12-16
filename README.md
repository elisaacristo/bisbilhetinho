# 👀 Bisbilhetinho

Cartinhas digitais pra mandar pra quem você ama: senha, link personalizado, temas de cores, música, contador do tempo juntos, árvore de memórias 3D (Natal, cerejeira, ipê ou árvore da vida), envelopes "Abra quando..." com raspadinha, reações e recadinhos.

HTML, CSS e JavaScript puros + [Supabase](https://supabase.com). Não precisa de build.

## Testar no seu computador (modo demo)

Na pasta do projeto:

```bash
python -m http.server 8000      # ou: npx serve
```

Abra http://localhost:8000. (Abrir o `index.html` com dois cliques não funciona, precisa do servidor.)

No modo demo as cartas ficam salvas só no seu navegador.

## 1. Subir pro GitHub

1. Crie um repositório público chamado `bisbilhetinho` em https://github.com/new
2. Clique em **uploading an existing file** e arraste **o conteúdo** desta pasta (o `index.html` tem que ficar na raiz). Commit.
3. **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**
4. Em um ou dois minutos o site está em `https://SEU-USUARIO.github.io/bisbilhetinho/`

## 2. Ligar o Supabase (pra mandar cartas de verdade)

1. Crie uma conta e um projeto grátis em https://supabase.com
2. **SQL Editor → New query**: cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**
3. **Authentication → URL Configuration**: em *Site URL* e em *Redirect URLs*, coloque o endereço do seu site (`https://SEU-USUARIO.github.io/bisbilhetinho/`)
4. Copie a **Project URL** e a chave **anon** (ou **publishable**) nas configurações de API do projeto
5. Cole as duas em `js/config.js` e faça o commit

A chave anon/publishable é feita pra ficar pública. **Nunca** coloque a `service_role` / `secret` no código.

## Onde mexer

| Quero mudar | Arquivo |
|---|---|
| Cores e fontes | `css/style.css` (variáveis no topo) |
| Página inicial, dashboard, editor | `js/app.js` |
| A carta que a pessoa recebe | `js/carta.js` |
| A árvore 3D | `js/arvore.js` |
| A carta de exemplo | `js/exemplo.js` |
| Banco e regras de acesso | `supabase/schema.sql` |

## Sobre privacidade

- A senha é guardada com bcrypt e conferida no servidor.
- As fotos de quem cria ficam num bucket público com nomes aleatórios: quem tiver o link direto de uma foto consegue vê-la, mesmo sem a senha da carta.
- Não há limite de tentativas de senha. Antes de divulgar pra muita gente, vale colocar um rate limit e um captcha no cadastro.
