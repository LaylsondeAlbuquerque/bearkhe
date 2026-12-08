# Bearkhe — estrutura de pastas e migração técnica

Revisão de 18 de novembro de 2026 · Documento técnico do [plano de transição](PLANO-BEARKHE.md).

A primeira entrega hebraica é o repertório com prática e revisão. A árvore mostra o destino do projeto ao longo da migração. Criar cada pasta quando existir um arquivo que a justifique. A implementação ocorrerá na branch de transição, enquanto a `main` segue publicando o Koiné.

## Árvore de destino

```text
koine/
├── src/
│   ├── main.ts, index.html, styles.css
│   ├── styles/                         # tokens, fontes, temas, layout e estilos globais
│   └── app/
│       ├── app.component.*              # cabeçalho, seletor persistente e navegação
│       ├── app.routes.ts                 # entrada geral, rotas por língua, URLs legadas
│       ├── languages/
│       │   ├── languages.ts             # registro das formações disponíveis
│       │   ├── greek/                   # catálogo grego e regras linguísticas existentes
│       │   └── hebrew/                  # catálogo lexical, escrita RTL e busca hebraica
│       ├── content/                     # modelos públicos e carregamento por língua
│       ├── features/
│       │   ├── home/
│       │   │   ├── language-choice/    # entrada dividida com gesto, links e teclado
│       │   │   └── formation-home/     # página inicial conforme a formação
│       │   ├── formation/               # área, abas, níveis e barra de estudo
│       │   ├── vocabulary/              # repertório, filtros e consulta por lema
│       │   ├── study/                   # sessões, flashcards, prática e resultados
│       │   ├── progress/                # histórico, revisão e backups
│       │   ├── lessons/                 # aulas e artigos já existentes em grego
│       │   ├── bible-reading/           # leitor grego e futura integração hebraica
│       │   └── about/                   # metodologia e créditos
│       └── shared/                      # ícones e componentes comuns
├── data/
│   ├── greek/
│   │   ├── lessons/, articles/
│   │   ├── vocabulary/                  # entries.json e blocos forms/
│   │   └── reading/                     # índices e livros gregos
│   └── hebrew/
│       └── vocabulary/
│           └── entries.json             # primeiro lote público revisado
├── scripts/
│   ├── greek/                           # geradores atuais e seus testes
│   ├── hebrew/                          # importação, correspondências e validação
│   └── ...                              # validação geral, prévia e finalização da build
├── fontes-locais/hebrew/                 # ignorada pelo Git, fora da build
│   ├── macula/, hebrew-lexicon/          # insumos do piloto
│   └── ...                              # amostras de morphhb, BHSA e edição textual
├── assets/                              # fontes, imagens, favicon e licenças distribuíveis
├── docs/                                # planos, convenções e decisões sobre fontes
├── .github/workflows/                    # verificações e publicação
└── angular.json, package.json, ...
```

Usar `greek` e `hebrew` internamente e `grego` e `hebraico` nas URLs. O registro da formação informa slug, idioma, direção, arquivos e atividades disponíveis. A página de escolha abre a home indicada por gesto ou link. A home grega reaproveita o conteúdo e a animação atuais. A hebraica usa a mesma organização e aponta inicialmente para o vocabulário. O roteador dá prioridade a links diretos sobre a última formação salva.

## Caminho dos dados hebraicos

1. **Insumos.** Registrar versões dos arquivos MACULA e HebrewLexicon em documentação de fontes. Manter originais e relatórios volumosos em `fontes-locais/hebrew/`. Registrar ali, em subpastas distintas, as amostras para comparar morphhb e BHSA e qualquer edição digital de Stuttgartensia a avaliar.
2. **Preparação.** Em `scripts/hebrew/`, resolver referências externas, associar as ocorrências aos lemas e apontar correspondências ausentes ou ambíguas. Versionar as decisões editoriais necessárias para reproduzir o lote, incluindo correções de identificação e glosas revisadas. Registrar os casos pendentes antes de ampliar o repertório.
3. **Saída do piloto.** Gerar `data/hebrew/vocabulary/entries.json` com ID local estável, lema vocalizado, glosa em português e referências externas. Tratar Strong como referência lexical. Uma mudança no mapeamento externo deve conservar o ID usado pelo progresso. Publicar apenas campos com procedência e condições de uso documentadas. A geração de cartões e da prática consome esse mesmo arquivo.
4. **Convenções.** Em `docs/`, registrar pronúncia sefardita de base israelense moderna e transliteração acadêmica SBL, com exemplos distintos. Em `languages/hebrew/`, concentrar as regras de exibição e de busca. Manter o lema vocalizado como texto canônico de apresentação e derivar a chave de busca separadamente.
5. **Entregas posteriores.** Criar `data/hebrew/vocabulary/forms/` para blocos validados de formas. Criar `data/hebrew/reading/` quando houver passagem alinhada, edição identificada e condições de redistribuição conferidas. Frequência, posição no livro e cobertura terão origem nos índices desse corpus. Criar `data/hebrew/lessons/` e `articles/` conforme Laylson concluir os primeiros textos. O catálogo aceita uma formação que oferece apenas vocabulário.

## Mapa do código existente

| Origem | Destino e cuidado na migração |
| --- | --- |
| `pages/home.component.*` | Aproveitar como home grega em `features/home/formation-home/`. A entrada geral ganha sua própria tela em `language-choice/`. Manter a escolha disponível junto à marca. |
| `pages/area.component.*`, `pages/reading.component.*`, `shared/reading-body.component.*` | A área e sua toolbar vão para `formation/`. O leitor de aulas e artigos e seu corpo vão para `lessons/`. Mostrar somente abas disponíveis naquela formação. |
| `words/`, `book-vocabulary.service.ts`, `study/` | Agrupar repertório, consulta de formas e filtros por livro em `features/vocabulary/`. Levar sessões e preferências para `features/study/`. Permitir ausência de livro, frequência ou grupo de 300 no piloto hebraico. |
| `pages/nt-reading.component.*` e `nt-reading.service.ts` | Levar para `features/bible-reading/`. Manter o leitor do NT operacional enquanto o leitor hebraico aguarda validação textual. |
| `progress.service.ts` e `pages/progress.component.*` | Reunir em `features/progress/`. Preservar chave histórica e IDs gregos. Incluir língua nas novas chaves de estudo, repertório e backups. |
| `models.ts`, `content.service.ts`, `catalog.js` | Colocar modelos editoriais e carregador em `content/`. Retirar do carregador os nove nomes fixos dos arquivos gregos. Guardar o catálogo por língua e ignorar respostas atrasadas após troca de formação. Adaptar o campo legado `example.greek` à representação de texto original por língua. |
| `core.js`, `catalog.js`, `appearance.js` e declarações de tipos | Manter módulos e declarações juntos enquanto Angular e scripts Node compartilharem esses imports. Mover por responsabilidade quando os consumidores estiverem adaptados. |
| `data/*.json`, `data/word-forms/`, `data/reading/` | Levar as aulas e artigos para suas subpastas gregas. O atual `data/vocabulary.json` torna-se `data/greek/vocabulary/entries.json`. As aulas de vocabulário vão para `lessons/vocabulary.json`. Mover formas e leitura com seus respectivos carregadores. |

Mover HTML, CSS e testes junto com o componente. Revisar imports, caminhos Tailwind de `@reference`, URLs dos recursos e configuração de cópia em `angular.json`. O seletor de língua e as sessões precisam usar a mesma identificação de formação, inclusive ao encerrar, refazer e restaurar preferências.

## Execução na branch de transição

1. Partir da versão publicada e registrar testes de compatibilidade para links, IDs e backup grego. Fazer a configuração grega apontar inicialmente para os caminhos atuais e permitir carregar um catálogo por vez.
2. Organizar os insumos hebraicos e validar um primeiro lote lexical. Os serviços que leem dados devem reconhecer quais atividades foram habilitadas e distinguir um recurso futuro de uma falha de carregamento.
3. Integrar entrada dividida, homes e sessões de vocabulário. Mover as famílias de arquivos em commits pequenos. Ao mover os JSON, adaptar os geradores, os testes Node/Python e `scripts/finalize-build.mjs` junto com o build Angular. Verificar abas antigas que ainda solicitem os caminhos anteriores.
4. Validar `npm run check`, o artefato de `dist/bearkhe/browser/` e os links sob `/bearkhe/`. Testar gesto, toque, teclado, dois temas e telas pequenas. Marcar uma palavra em hebraico, voltar ao grego e restaurar um backup antigo. Conferir o conteúdo público e as atribuições.
5. Rever o piloto consolidado e só então integrar na `main`, que aciona o Pages. A leitura da Bíblia Hebraica e os materiais gramaticais seguem o calendário editorial do [plano de transição](PLANO-BEARKHE.md).

