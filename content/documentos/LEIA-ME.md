# Como adicionar documentos à base de consulta da IA

Cada documento é um arquivo `.md` nesta pasta. A tutora (Clara) só responde com base nas aulas dos módulos e nos documentos daqui, e sempre cita a fonte.

## Modelo

```
---
id: lei-14874-2024
titulo: Lei nº 14.874/2024 (marco legal da pesquisa com seres humanos)
versao: 2024-05-28
data: 2024-05-28
fonte: https://www.planalto.gov.br/...   (endereço oficial do documento)
escopo: global
status: VIGENTE
---

<!-- pagina: 1 -->
## Art. 1º
Texto do artigo...

<!-- pagina: 2 -->
## Art. 2º
Texto do artigo...
```

## Campos

- `id`: identificador único, só letras minúsculas, números e hífen.
- `versao` e `data`: obrigatório anotar. Em auditoria, é preciso saber qual versão foi consultada.
- `fonte`: de onde o texto veio (site oficial, número do POP etc.).
- `escopo`: `global` = todas as empresas veem. Para um POP confidencial, escreva o **id da empresa** (por exemplo `alfa`): só os alunos daquela empresa terão acesso, e a IA nunca o usará para outra.
- `status`: só `VIGENTE` entra na busca. Use `RASCUNHO` enquanto estiver revisando e `REVOGADO` quando a norma deixar de valer. O arquivo pode ficar guardado sem ser consultado.

## Páginas e títulos

- Marque as páginas com `<!-- pagina: N -->`: a resposta cita "p. N".
- Títulos (`## Art. 5º`, `## 3. Registro`) viram a "seção" mostrada na citação.
- Notas suas entre `<!--` e `-->` (que não sejam de página) não vão para a IA.

## Cuidados

- Copie o texto de fonte oficial e confira antes de marcar `VIGENTE`. A IA responde com o que está aqui: texto errado vira resposta errada.
- Não coloque dados de participantes nem informações pessoais.
- Respeite a licença de uso do documento. POPs de uma empresa só devem ser carregados com autorização dela.
- Quando uma norma for atualizada, troque a `versao` (ou crie um novo arquivo e marque o antigo como `REVOGADO`).
