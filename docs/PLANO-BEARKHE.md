# Bearkhe — plano de transição
Revisão de 18 de novembro de 2026 · [Estrutura de pastas e migração técnica](ESTRUTURA-BEARKHE.md)

## O primeiro lançamento

O Bearkhe reunirá grego koiné e hebraico bíblico em uma plataforma de estudo em português. O primeiro aluno de hebraico já consegue reconhecer letras e ler uma palavra vocalizada com algum apoio. Sua primeira tarefa será **adquirir vocabulário**. Ele deverá conseguir localizar um lema, consultar seu significado básico em português, praticá-lo e reencontrar as palavras que marcou para revisão.

O lançamento pode começar com um lote revisado de lemas. A cobertura completa do corpus e a primeira passagem de leitura terão marcos próprios. Laylson Albuquerque desenvolverá a progressão de morfologia e sintaxe à medida que consolidar seu estudo. A escolha da gramática principal pertence a essa expansão.

## Entrada, retorno e troca de língua

- **Primeira visita.** A entrada geral terá uma tela dividida entre Grego e Hebraico. Arrastar em direção a um dos lados abre a página inicial daquela formação. Cada lado também funciona como um link acionável por clique, toque ou teclado. No celular, testar o gesto junto à rolagem vertical e respeitar a preferência por movimento reduzido.
- **Páginas iniciais.** A home atual do Koiné, incluindo a animação grega, passa a ser a home de grego. A de hebraico seguirá a mesma organização e destacará o repertório e as atividades disponíveis. A marca Bearkhe estará presente no cabeçalho, favicon, títulos, créditos e apresentação do projeto.
- **Retorno.** A entrada geral lembra a última formação. “Continuar estudando” identifica a língua e o destino, que no piloto hebraico pode ser o repertório ou os flashcards. Um link direto abre a língua indicada na URL.
- **Troca.** O seletor junto à marca funciona também no celular. Ao passar dos flashcards gregos para os hebraicos, carregar as preferências hebraicas. Se a atividade ainda estiver em preparação naquela língua, abrir a home da formação. Em uma sessão em andamento, oferecer a escolha entre continuar e encerrar para trocar.
- **Organização didática.** Percurso reúne aulas básicas e Artigos reúne aprofundamentos. Em Vocabulário, os níveis se aplicam a essas duas abas. O repertório, os flashcards e a prática oferecem seus próprios filtros conforme os dados disponíveis. A interface apresenta cada atividade quando houver material utilizável.

## Vocabulário hebraico e convenções editoriais

Cada entrada do piloto terá ID estável, lema vocalizado, significado lexical básico em português e referências às fontes. A seleção, as alternativas e as glosas precisam de revisão, em especial quando dois lemas admitem traduções semelhantes. Manter a forma original para exibição e aceitar buscas com e sem sinais. Diferenciar lemas homógrafos nos dados e permitir que uma entrada tenha mais de uma referência externa.

O padrão inicial de pronúncia será de **base israelense moderna, denominada sefardita em Kelley (§1.1)**. A **transliteração acadêmica SBL** será a convenção para representar por escrito as formas hebraicas. Registrar exemplos de ambas no guia editorial. Para a distinção entre transliteração, aproximação sonora e vocalização, consultar também a gramática de Van der Merwe, Naudé e Kroeze. Áudio poderá ser incorporado depois.

### Fontes e decisões sobre o corpus

| Material | Papel previsto | Trabalho antes da publicação |
| --- | --- | --- |
| [Open Scriptures HebrewLexicon](https://github.com/openscriptures/HebrewLexicon) | Base lexicográfica, com referências de Strong, para construir o repertório. | Identificar as entradas e correspondências usadas, preservar os identificadores externos e revisar as glosas em português. |
| [MACULA Hebrew, Clear Bible](https://github.com/Clear-Bible/macula-hebrew) | Organizar ocorrências, lemas e informações linguísticas. Servirá também ao estudo das formas e à leitura futura. | Fixar a versão, documentar a segmentação e conferir as correspondências com o léxico. Registrar ambiguidades para revisão. |
| [Open Scriptures Hebrew Bible, morphhb](https://github.com/openscriptures/morphhb) e [ETCBC, BHSA](https://github.com/ETCBC/bhsa) | Duas possibilidades a avaliar para o trabalho textual e morfológico. | Comparar a mesma amostra quanto a edição de base, versificação, segmentação, alinhamento ao MACULA e condições de uso de cada arquivo. Documentar a escolha e suas razões. |
| Biblia Hebraica Stuttgartensia (BHS) | Edição pretendida para o trabalho de leitura. | Identificar a edição digital e o que pode ser consultado, transformado e distribuído. Registrar a fonte exata do texto efetivamente exibido, distinguindo texto, anotações e aparato. |

Manter os insumos brutos em fontes locais. Para cada arquivo distribuído, registrar versão, origem, licença, atribuição e transformações. A disponibilidade para download, por si só, deixa em aberto a autorização para republicar uma edição ou suas traduções. Nos artigos, manter o aviso de IA quando aplicável e atribuir a Laylson os textos que ele escrever.

## Compatibilidade do projeto Angular

Manter uma aplicação standalone no GitHub Pages. Introduzir a língua antes das rotas de área, com links como `#/grego/vocabulary/words` e `#/hebraico/vocabulary/flashcards`. Encaminhar as rotas antigas para os destinos gregos correspondentes, inclusive aulas, artigos e leitura do NT. O catálogo atual carrega nove arquivos gregos. Passar a declarar os arquivos e atividades por língua e impedir que uma requisição antiga sobrescreva a formação recém-aberta.

Reutilizar cartões, pares, ordenação e marcações. Identificar a língua em exemplos e questões, adaptando o campo grego legado durante a migração. Usar fonte apropriada, direção RTL e marcação de idioma nos trechos hebraicos. Testar exemplos mistos, pontuação, cópia, botões e teclado com a interface em português.

Preservar o endereço inicial de publicação, os IDs gregos e o histórico vinculado ao caminho atual. Isolar por língua as aulas concluídas, revisões, níveis, sessões, preferências e último livro. O tema visual é compartilhado. A exportação passa a identificar versão e língua. A importação reconhece backups antigos como gregos, valida o conjunto antes da gravação e informa o que será substituído. Uma mudança posterior de domínio terá sua própria transferência por exportação e importação.

## Ordem de entrega

| Etapa | Entrega e critério de aceite |
| --- | --- |
| 1. Preservar o Koiné | Iniciar a implementação em uma branch dedicada, por exemplo `codex/bearkhe`. A `main` continua servindo o Koiné no Pages. Registrar links antigos e um backup de teste. Incorporar à branch as correções feitas no site publicado durante a transição. |
| 2. Preparar os dados | Organizar MACULA e HebrewLexicon e produzir uma amostra rastreável de lemas. Conferir glosas, IDs, homógrafos e referências de Strong. Comparar morphhb e BHSA em uma amostra para orientar a leitura futura. |
| 3. Entregar o piloto na branch | Integrar a entrada dividida, as duas homes e o catálogo por língua. Um aluno consegue buscar palavras, marcá-las, praticar, sair e retomar uma revisão em hebraico. Abrir um favorito grego recupera seu conteúdo e progresso. |
| 4. Consolidar e mesclar | Conferir busca e escrita hebraicas, celular, teclado, temas, troca de formação durante uma sessão, restauração de backup e licenças dos arquivos públicos. Executar `npm run check` e conferir a build com o caminho do Pages. Após revisão do piloto, mesclar na `main` e verificar as rotas na publicação. |
| 5. Expandir a leitura | Escolher a primeira passagem e a fonte textual distribuível. Alinhar texto, ocorrências e lemas por referência. Definir o tratamento de prefixos, conjunções, artigos, sufixos, nomes próprios, variantes de leitura e trechos aramaicos. Validar uma passagem, depois um livro. Liberar filtros por livro e métricas de frequência ou cobertura conforme o corpus medido. |
| 6. Desenvolver a trilha gramatical | Laylson definirá a sequência e a bibliografia. Entre as possibilidades estão direção da escrita, consoantes, formas finais, sinais vocálicos e leitura de palavras. Uma aula pode relacionar מ e ם e praticá-las com lemas do repertório. Gênero, número, estado construto, padrões verbais, sintaxe e semântica entram conforme a produção editorial. |

As etapas de leitura e gramática podem avançar em paralelo após o piloto. Permanecem abertas a seleção do primeiro lote de lemas, a passagem de validação, a decisão entre as fontes textuais candidatas e a bibliografia gramatical. O piloto lexical já tem público, objetivo e convenções linguísticas definidos.

