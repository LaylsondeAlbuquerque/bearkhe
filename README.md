# Bearkhe

[**Abrir o Bearkhe**](https://laylsondealbuquerque.github.io/bearkhe/) · [Publicação no GitHub Pages](.github/workflows/pages.yml)

O Bearkhe reúne duas formações gratuitas para estudar as línguas bíblicas em português. O projeto é de **Laylson de Albuquerque**, com assistência de IA na implementação e na redação didática. [Perfil no GitHub](https://github.com/LaylsondeAlbuquerque).

## Formações

| Formação | O que você encontra |
| --- | --- |
| [Enarkhe · Grego koiné](https://laylsondealbuquerque.github.io/bearkhe/#/grego/home) | 132 aulas, 132 artigos, 837 questões e 5.474 vocábulos. Organiza o estudo em Morfologia, Sintaxe, Vocabulário e Semântica. Inclui repertório, flashcards, prática por livro ou capítulo e leitura dos 27 livros do Novo Testamento em grego. Escolha o texto completo por capítulo ou os versículos com vocabulário aprendido. |
| [Bereshit · Hebraico bíblico](https://laylsondealbuquerque.github.io/bearkhe/#/hebraico/home) | Repertório de 8.702 verbetes com lemas, prefixos e sufixos, flashcards, prática por livro ou capítulo e leitura dos 39 livros da Bíblia Hebraica. O texto completo e a leitura pelo vocabulário aprendido usam o Westminster Leningrad Codex via Open Scriptures Hebrew Bible. |

O Percurso introduz os conceitos e os Artigos aprofundam referências e análises. Em Enarkhe, Porter orienta a sintaxe e Wallace participa das comparações. A trilha de Semântica inclui 48 aulas em 12 módulos. Os artigos produzidos com IA trazem essa indicação no próprio texto. O acervo de Bereshit parte do vocabulário e da leitura. As glosas portuguesas de Strong são preliminares e passam por revisão editorial. [Dados e fontes hebraicas](data/hebrew/README.md).

Nos dois cursos, o repertório permite buscar em português ou na língua bíblica, filtrar por livro ou capítulo e marcar vocábulos para revisão ou como aprendidos. Ao escolher um livro, o filtro começa em **Todos os capítulos**. O navegador guarda a última seleção de cada livro e a compartilha entre repertório, flashcards e prática. As contagens, a frequência e a primeira aparição acompanham o capítulo selecionado. Os flashcards trabalham recordação com alternativas. A prática também inclui associação, ordenação e análise conforme a formação e o material disponível.

## Progresso e links

O progresso é salvo no navegador, com histórico independente para cada formação. Em **Meu progresso**, é possível exportar e restaurar um backup da formação. O Bearkhe usa as chaves já existentes do Koiné para recuperar o histórico de quem abrir o novo endereço na mesma origem e no mesmo perfil do navegador.

Os links internos antigos, como `#/syntax/path`, são encaminhados ao curso grego quando usados no endereço novo. Para atualizar um favorito do Koiné, use `https://laylsondealbuquerque.github.io/bearkhe/` e conserve o trecho a partir de `#`.

## Desenvolver

Use Node.js 20.19+, 22.12+ ou 24.x, dentro da série indicada no [package.json](package.json). Os testes de processamento usam Python 3.9 ou mais recente. O pipeline do GitHub Pages usa Node 24.

~~~sh
npm ci
npm start
~~~

A prévia de desenvolvimento abre em [http://127.0.0.1:4200](http://127.0.0.1:4200). Para validar conteúdo, executar testes Python, Node e Angular e gerar a build publicada:

~~~sh
npm run check
~~~

Para servir o artefato de produção localmente:

~~~sh
npm run build:pages
npm run preview
~~~

Abra [http://127.0.0.1:4181/bearkhe/](http://127.0.0.1:4181/bearkhe/).

## Código, dados e publicação

- [src/app/features/](src/app/features/) organiza portal, formações, aulas, repertório, sessões e leitores. Enarkhe e Bereshit compartilham componentes standalone. Os adaptadores de cada língua ficam em [src/app/languages/](src/app/languages/).
- [core.js](core.js) e [catalog.js](catalog.js) concentram as regras de estudo, a seleção de desafios e a indexação para busca.
- [data/greek/](data/greek/) e [data/hebrew/](data/hebrew/) contêm os dados distribuíveis. No Bereshit, a home usa um índice leve. O léxico, as formas e o corpus são carregados quando os fluxos precisam deles.
- [src/styles/](src/styles/) e [docs/ESTILOS.md](docs/ESTILOS.md) descrevem tokens, temas e estilos usados pelo Angular e pelo Tailwind CSS.
- O [workflow de Pages](.github/workflows/pages.yml) executa `npm run check` a cada push para `main` e publica `dist/bearkhe/browser` com base em `/bearkhe/`. A origem configurada em **Settings → Pages** é **GitHub Actions**.
- Os insumos originais de consulta ficam em `fontes-locais/`. Fontes brutas, relatórios intermediários e arquivos compilados permanecem fora do Git e do site.

## Editar material didático

Aulas, artigos e questões gregas estão em `data/greek/lessons/` e `data/greek/articles/`. Consulte o [formato de contribuição](CONTRIBUTING-CONTENT.md) antes de editar. Preserve os IDs para manter o vínculo com o progresso salvo.

Os geradores e as etapas de revisão dos derivados hebraicos estão descritos no [guia dos dados de Bereshit](data/hebrew/README.md). O repositório inclui os derivados necessários para que a build funcione sem baixar as fontes brutas.

## Licenças e créditos

- O código original segue os termos de uso e reserva de direitos de [LICENSE](LICENSE). Esses termos preservam as permissões já concedidas às versões anteriores. [Última versão anterior aos termos atuais](https://github.com/LaylsondeAlbuquerque/bearkhe/tree/e8fd84392a5ae7182336a48f6d66b8997612e4b5).
- Os materiais didáticos originais seguem [CONTENT-LICENSE.md](CONTENT-LICENSE.md).
- Atribuições, licenças próprias e transformações de SBLGNT, MACULA, Open Scriptures Hebrew Bible, léxicos e fontes tipográficas constam em [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) e na [documentação hebraica](data/hebrew/README.md).
