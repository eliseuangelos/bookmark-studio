# Bookmark Studio

Editor gratuito de marca-páginas (SVG em mm reais), 100% local: sem backend, login ou envio de imagens.
Stack: Vite + React + TypeScript. Créditos: https://eliseuangelos.github.io

## Comandos
```bash
npm install
npm run dev        # desenvolvimento
npm run fonts      # baixa as fontes abertas para public/fonts (offline)
npm run build      # gera dist/
npm test           # testes (Vitest)
npm run typecheck  # verificação de tipos
```

## Estrutura
```
src/
  main.tsx, App.tsx        entrada e composição da interface
  components/              Header, Workspace (Canvas, Rulers), Sidebar (AddPanel, DocumentPanel,
                           PropertiesPanel, LayersPanel, ColorField),
                           Dialogs (ProjectsDialog, ImposeDialog) — TSX
  store/                   editorStore (motor ↔ React) e uiStore (diálogos)
  styles/                  tokens, base, layout, components, motion, print
  engine/                  editor (orquestra), render (SVG), actions (edição), history, geometry (alinhar/snap), selection, persistence (IndexedDB)
  engine/editor.ts         motor do editor (estado, canvas, camadas, réguas, guias, projetos)
  lib/                     dom, fonts, model (clean/sanitização), templates, impose (A4), ruler, units, theme, download, glyphs (texto em curvas), pathdata, fontcache, zip, ttf, image
  export/                  docx, pdf (jsPDF + svg2pdf.js)
  types/project.ts         modelo de dados tipado
public/                    manifest, sw.js (offline), icon.svg
scripts/fetch-fonts.mjs    download das fontes
.github/workflows/         deploy no GitHub Pages
```

## Publicação
Em **Settings → Pages**, escolha **Source: GitHub Actions** e faça push na `main`. O workflow instala, baixa as fontes, compila e publica `dist/`.
`jspdf` e `svg2pdf.js` agora são empacotados pelo Vite (sem CDN).

## Estado da migração
Toda a interface é React/TypeScript: barra superior, canvas, réguas, painéis (adicionar, documento, propriedades, camadas) e diálogos.
O `engine/editor.ts` é só o controlador: estado do projeto, histórico, seleção, gestos de ponteiro, atalhos e ligação com o store; desenho, regras de edição, histórico e IndexedDB estão em módulos próprios.
Todo o código passa em modo estrito, sem `@ts-nocheck` e sem `any` explícito.
Texto em curvas: o botão "Converter texto em curvas" (painel de propriedades) lê os glifos TrueType da fonte, aplica kerning (GPOS e kern), alinhamento, espaçamento entre letras, itálico sintético, sublinhado e rotação, e troca o texto por um caminho vetorial que não depende mais da fonte (SVG, PDF e impressão ficam idênticos em qualquer máquina). Limites: não aplica ligaduras nem negrito sintético, e fontes com contornos CFF não são suportadas. O leitor foi conferido com o fontTools em 11 fontes reais.
Margens internas independentes (esquerda, direita, superior e inferior): aparecem como guias, orientam o encaixe (snap), geram o aviso ⚠ nas camadas quando um item passa da área segura e têm o botão "Ajustar itens às margens" (ignora itens ocultos e bloqueados). Projetos antigos, com margem única, são migrados automaticamente. Elas são independentes das margens de impressão da A4.
Quebra automática de linhas: textos novos quebram nos espaços pela largura da caixa (arrastar a alça muda a largura e o texto se reajusta). A medida usa as métricas e o kerning da própria fonte, as mesmas da conversão em curvas; enquanto a fonte não carrega, usa uma estimativa. Uma palavra maior que a caixa fica numa linha só. Projetos antigos mantêm o comportamento anterior (sem quebra).
Sombra de texto: sombra projetada com cor, deslocamento X/Y e opacidade próprios (sem desfoque, para sair igual em SVG, PDF e impressão). Ao converter em curvas, a sombra vira um caminho agrupado com o texto.
Guias inteligentes: ao arrastar, linhas rosa mostram o alinhamento (encaixe) com bordas e centros da página, margens, guias e dos outros itens.
Imposição A4: além das marcas de corte e da sangria, há o "Contorno de corte" opcional (linha fina magenta ao redor de cada marca-páginas, na prévia, na impressão e no PDF).
Celular: o painel lateral tem seções recolhíveis (no celular só Propriedades e Camadas começam abertas) e o botão "Painéis" mostra ou esconde tudo para dar a tela inteira ao canvas. A janela "Ajuda" reúne atalhos e dicas.
Zoom: além de "Ajustar" (tela toda) e 100%, há "Largura" (ajustar à largura).
Paleta de cores: ao lado de todo seletor de cor, amostras com as cores institucionais e as cores já usadas no projeto (da mais usada para a menos usada).
Recorte de imagem: campos de recorte (%) em cada lado, com o foco do recorte e o botão "Redefinir recorte"; a imagem inteira é posicionada e recortada por clipPath, então SVG, PDF e impressão saem iguais. Imagens antigas têm o tamanho original descoberto automaticamente (imagens SVG sem tamanho próprio não podem ser recortadas).
Possível refinamento: recorte de imagem com alças direto no canvas.
