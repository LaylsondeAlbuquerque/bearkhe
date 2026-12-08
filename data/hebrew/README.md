# Preparação dos dados hebraicos

Os arquivos desta pasta são insumos de trabalho para o Bearkhe. A classificação e as glosas aguardam revisão.

## Texto

reading/source contém os 39 livros da Open Scriptures Hebrew Bible (OSHB), extraídos dos arquivos OSIS de morphhb, organizados por livro e versículo. O conteúdo OSIS de cada versículo preserva marcações, anotações e referências da fonte. O índice registra o SHA-256 dos XML originais. A edição é o Westminster Leningrad Codex, não uma transcrição identificada da BHS.

Texto e marcações são provenientes da OSHB. A fonte declara o texto WLC em domínio público e os dados de lema e morfologia sob CC BY 4.0. Crédito: Open Scriptures Hebrew Bible Project, https://github.com/openscriptures/morphhb. Transformação: extração de versículos OSIS e organização em JSON.

## Vocabulário

vocabulary/strong-source.json contém as 8.674 entradas do HebrewStrong.xml, o texto em inglês de meaning, referências candidatas do LexicalIndex e grupos de ocorrências do MACULA. Dez glosas portuguesas são rascunhos e precisam de revisão. O campo sourceId identifica uma entrada Strong e não identifica necessariamente um lexema único. Homônimos podem compartilhar o mesmo número Strong; a tradução ainda precisa ser separada e verificada. Não usar o arquivo como repertório final.

maculaGroups preserva lema, código, classe, idioma e frequência de cada grupo. candidates são possibilidades geradas por comparação do lema vocalizado com as entradas que compartilham a base numérica; candidate indica somente uma coincidência, não uma identificação validada. Prefixos usam convenções específicas e podem ser associados a números não relacionados. Os campos precisam de análise individual antes de servirem para frequência ou progresso. Não foi feita a validação de alinhamento entre o texto OSHB e o TSV MACULA.

As glosas em inglês são transcritas de HebrewStrong.xml, distribuído pelo Open Scriptures Hebrew Bible Project sob CC BY 4.0. As glosas portuguesas iniciais foram redigidas para o Bearkhe. Dados MACULA Hebrew Linguistic Datasets © 2022–2024 Biblica, Inc., https://github.com/Clear-Bible/macula-hebrew, CC BY 4.0. Transformações: agrupamento por código, lema, idioma e classe e geração de candidatos. Campos semânticos SDBH não foram incluídos.

Pendências: traduzir e revisar as demais entradas, distinguir homônimos de sentidos do mesmo lexema, investigar prefixos e códigos múltiplos, conferir candidatos por ocorrência, definir IDs estáveis, documentar evidências para os usos contextuais e alinhar as ocorrências do texto com os lexemas. Os SHA-256 registrados identificam os insumos usados.

## Primeira versão para consulta

O arquivo vocabulary/strong-pt.json contém a versão portuguesa preliminar dos significados de todas as entradas do HebrewStrong.xml. Conserva o texto inglês utilizado e o identificador da entrada. O gerador scripts/hebrew/translate-strong.py aplica o modelo Argos inglês–português 1.9 e as correções editoriais de strong-pt-revisions.json. O campo sourceField distingue definição, equivalentes de uso e remissão. A tradução automática exige revisão lexicográfica. As entradas seguem a divisão do Strong, inclusive quando um número reúne homônimos.

## Segmentação e leitura por vocabulário

O script `build-reader.py` usa as fronteiras de segmento e os códigos morfológicos do OSIS da OSHB. A grafia do versículo conserva as formas escritas e as leituras qerê publicadas pela fonte. Cada segmento identificado recebe um papel e um ID para consulta e prática. Prefixos e sufixos gramaticais têm IDs `M-` estáveis. A preposição מִן, inclusive quando reduzida a um prefixo, usa o verbete Strong já existente na língua da ocorrência.

O artigo combinado com uma preposição (`Rd` na OSHB) conta como segundo elemento, ainda que não tenha letras separadas. As variantes de grafia compartilham o mesmo verbete gramatical. Sufixos pronominais são agrupados por pessoa, gênero e número. A morfologia flexional dentro da base, como pessoa verbal ou número do substantivo, aparece na análise da base. O índice usa os elementos segmentados como dependências. O filtro exige também os verbetes dos nomes próprios e seus elementos gramaticais. Os códigos originais permanecem nos dados para conferência e as correções pontuais estão em `morphemes.py`.

Referência didática para a descrição gramatical em português: Antônio Renato Gusso, *Gramática instrumental do hebraico*, Vida Nova, 2005, capítulos 4–6 e 11–12. As descrições em português foram redigidas para o Bearkhe. As anotações de aramaico e a identificação das formas individuais seguem a OSHB.

## Comparação lexical

O script `compare-lexicons.py` cruza `HebrewStrong.xml` e `BrownDriverBriggs.xml` por meio de `LexicalIndex.xml` e `AugIndex.xml`. O arquivo gerado conserva as alternativas e subdivisões da fonte. A marcação de coincidência compara cada glosa em inglês com a definição ou os equivalentes de Strong por texto normalizado. Correspondências semânticas entre paráfrases e a seleção de um sentido dentro de uma passagem exigem revisão humana. As glosas de referência do BDB e do índice lexical são exibidas no idioma da fonte. As glosas principais em português partem do Strong, com revisões pontuais em `scripts/hebrew/strong-pt-revisions.json`.

Crédito: [Open Scriptures Hebrew Bible Project](https://github.com/openscriptures/HebrewLexicon). Os arquivos do projeto são distribuídos sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). O texto histórico do BDB e do Strong está em domínio público segundo a documentação do projeto. As referências TWOT no pacote são identificadores bibliográficos.

Para regenerar os dados a partir do checkout, execute na raiz:

```console
python scripts/hebrew/build-reader.py
python scripts/hebrew/index-vocabulary.py
python scripts/hebrew/compare-lexicons.py
```

A comparação lexical requer o pacote HebrewLexicon em `fontes-locais/hebrew/HebrewLexicon-master`. Os arquivos intermediários de `reading/source` e `vocabulary/strong-source.json` ficam fora do Git e da compilação. O arquivo `vocabulary/frequencies.json`, gerado por `index-vocabulary.py`, contém as frequências globais e os nomes dos livros usados pela home e pelos seletores.
