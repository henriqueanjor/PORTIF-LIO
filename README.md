# Portfólio — Luiz Henrique

Projeto React + Vite pronto para deploy no Netlify.
O build já foi testado e passa limpo (`vite build` → 310 kB / 99 kB gzip).

## Rodar localmente

```bash
npm install
npm run dev      # http://localhost:5173
```

## Build de produção

```bash
npm run build    # gera a pasta dist/
npm run preview  # testa o build localmente
```

---

## Deploy no Netlify

### Caminho recomendado — GitHub + deploy automático

1. Suba o projeto para o GitHub:

```bash
git init
git add .
git commit -m "portfolio"
git branch -M main
git remote add origin https://github.com/henriqueanjor/portfolio.git
git push -u origin main
```

2. Em https://app.netlify.com → **Add new site → Import an existing project → GitHub**
3. Selecione o repositório. **O Netlify vai ler o `netlify.toml` sozinho** e já preencher:
   - Build command: `npm run build`
   - Publish directory: `dist`
4. **Deploy site**.

A partir daí, todo `git push` na `main` republica o site automaticamente.

### Caminho rápido — sem GitHub

```bash
npm run build
npx netlify-cli deploy --prod --dir dist
```

Ou rode `npm run build` e arraste **a pasta `dist`** (não a raiz do projeto) para
https://app.netlify.com/drop.

> ⚠️ Não adianta arrastar a pasta do projeto inteiro. O Netlify não roda build em
> drag-and-drop — ele só serve arquivos estáticos. Sempre arraste `dist/`.

---

## O que já está configurado

- `netlify.toml` com build command, publish dir, Node 20, redirect SPA e headers de segurança
- Cache eterno para `/assets/*` (arquivos com hash no nome)
- Fonte Playfair Display carregada via `<link>` no `index.html` (mais rápido que `@import`)
- Meta tags de SEO e Open Graph (preview no WhatsApp/LinkedIn)
- Favicon "L" inline em SVG, sem arquivo extra

## Estrutura

```
├── index.html          ← head, meta tags, fontes
├── netlify.toml        ← configuração de deploy
├── vite.config.js
├── package.json
└── src/
    ├── main.jsx        ← ponto de entrada
    ├── index.css       ← reset, layout responsivo dos cards
    └── Portfolio.jsx   ← todo o site
```

## Trocar as imagens dos projetos

Hoje elas vêm do Unsplash (`src/Portfolio.jsx`, função `Projects`). Para usar
screenshots reais dos seus projetos:

1. Crie a pasta `public/` na raiz.
2. Jogue as imagens lá: `public/pet-adopt.jpg`, etc.
3. No array `projects`, troque a URL por `img: "/pet-adopt.jpg"`.

Screenshot real do projeto vende muito mais que foto de banco de imagem.
