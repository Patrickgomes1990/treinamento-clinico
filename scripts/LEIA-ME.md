# Importar PDFs oficiais para a base de consulta da IA

O script `importar-pdf.mjs` lê um PDF (lei, resolução, POP) e cria o arquivo `.md` em `content/documentos/`, já com títulos de artigos, páginas marcadas e cabeçalho/rodapé removidos.

## 1. Instalar a biblioteca de leitura de PDF (só uma vez)

Na pasta do projeto:

```powershell
npm install --save-dev pdfjs-dist
```

Ela é usada só por este script. O sistema em si não depende dela.

## 2. Importar

Tudo em uma linha, na pasta do projeto:

```powershell
node scripts\importar-pdf.mjs "C:\caminho\do\arquivo.pdf" --id lei-14874-2024 --titulo "Lei nº 14.874/2024" --versao 2024-05-28 --data 2024-05-28 --fonte "endereço oficial de onde você baixou o PDF" --escopo global
```

| Opção | O que é |
|---|---|
| `--id` | Nome do documento no sistema (letras minúsculas, números e hífen). Vira o nome do arquivo. |
| `--titulo` | Título que aparece nas citações. |
| `--versao` | Versão ou data da norma. É o que a auditoria vai querer saber. |
| `--data`, `--fonte` | Data do documento e de onde ele veio. |
| `--escopo` | **Obrigatório.** `global` = todas as empresas veem. Para um POP confidencial, o id da empresa (por exemplo `alfa`). |
| `--forcar` | Substitui um arquivo já importado. Cuidado: apaga as revisões que você fez nele. |
| `--saida` | Outra pasta de saída (normalmente não precisa). |

O `--escopo` não tem valor padrão de propósito: assim um POP de uma empresa nunca vira "global" por esquecimento.

## 3. Revisar (obrigatório)

O arquivo nasce com `status: RASCUNHO`, e a IA **ainda não o consulta**. Abra-o e compare com o PDF original:

- Todos os artigos aparecem, com a numeração certa (`## Art. 5º`, `## Art. 10.`)?
- Incisos (I, II...), alíneas (a, b...) e parágrafos (§) estão inteiros e na ordem?
- Números, prazos, datas e valores estão iguais ao original?
- O script listou os "cabeçalhos/rodapés removidos". Algum deles é texto útil que se perdeu?
- Há lixo no meio do texto (número de página solto, nota de rodapé colada num parágrafo)?
- Tabelas: viram texto corrido e precisam de ajuste manual.

## 4. Liberar

Quando estiver conferido, troque a linha `status: RASCUNHO` por `status: VIGENTE`. A IA passa a consultar o documento na próxima pergunta, sem reiniciar nada. Depois, salve no Git:

```powershell
git add content
git commit -m "Importa Lei 14.874/2024"
git push
```

## O que o importador não faz

- **PDF escaneado** (só imagem): não há texto para ler, e o script avisa e não cria o arquivo. Seria preciso OCR.
- **Duas colunas**: o texto pode sair misturado entre as colunas. Confira.
- **Tabelas, figuras e fórmulas**: não são interpretadas.
- **Artigo que passa para a página seguinte**: a continuação vira um trecho da página seguinte, com o mesmo título de artigo.
- **Palavras com hífen no fim da linha** são reunidas ("respon-" + "sável"). Palavras compostas que caírem exatamente na quebra de linha podem perder o hífen: confira no texto final.

## Cuidados

- Use sempre a **fonte oficial** e anote o endereço em `--fonte`.
- Não importe documentos com dados de participantes.
- Respeite a licença de uso de cada documento. POPs de uma empresa só com a autorização dela.
- Quando a norma for atualizada, importe a nova versão com outro `--id` (ou `--forcar`) e troque o antigo para `status: REVOGADO`.
