# Como escrever um módulo

Cada módulo é um arquivo `.md` dentro de `content/modulos/`. Os módulos aparecem na ordem do campo `ordem`.

## Estrutura

```
---
id: identificador-sem-espacos
ordem: 1
titulo: Título do módulo
nivel: Básico            (Básico, Intermediário ou Avançado)
nota_minima: 70          (0 a 100)
duracao_min: 12
status: RASCUNHO         (troque para APROVADO quando um especialista revisar)
versao: 0.1              (mude a cada alteração de conteúdo: fica gravada em cada tentativa do aluno)
---

## Objetivos
- Primeiro objetivo
- Segundo objetivo

## Aula: Título da primeira parte
Texto da aula. Parágrafos separados por linha em branco.

## Questão
Enunciado da pergunta?
- [ ] Alternativa errada
- [x] Alternativa correta (exatamente uma por questão)
- [ ] Outra alternativa errada
> Explicação mostrada ao aluno depois da correção.

## Fontes
- Norma ou documento usado como base
```

## Notas do autor

Tudo entre `<!--` e `-->` é invisível para o aluno e aparece no terminal (`npm run dev`) como pendência de revisão. Use para marcar o que precisa ser verificado:

```
<!-- VERIFICAR: confirmar o prazo vigente com o setor regulatório. -->
```

## Regras que o sistema confere

- Seções permitidas: `Objetivos`, `Aula: ...`, `Questão`, `Fontes`. Qualquer outra gera erro com o nome do arquivo.
- Cada questão precisa de 2 ou mais alternativas, exatamente uma marcada com `[x]` e uma explicação (linha com `>`).
- Varie a posição da alternativa correta entre as questões.
- Ao mudar o conteúdo de um módulo, aumente a `versao`.
