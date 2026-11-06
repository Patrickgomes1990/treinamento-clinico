---
id: dados-documentacao
ordem: 5
titulo: Dados, privacidade e documentação do estudo
nivel: Avançado
nota_minima: 70
duracao_min: 18
status: RASCUNHO
versao: 0.1
---

<!-- AUTOR: rascunho de exemplo. Parte jurídica (LGPD) precisa de validação do jurídico/DPO antes de uso com alunos reais. -->

## Objetivos
- Aplicar a LGPD ao tratamento de dados de participantes
- Registrar e corrigir dados seguindo o princípio ALCOA+
- Usar sistemas eletrônicos com rastreabilidade e agir diante de incidentes

## Aula: Dados de saúde são dados sensíveis
A Lei Geral de Proteção de Dados (Lei nº 13.709/2018) classifica os dados sobre saúde como dados pessoais sensíveis, que têm regras de tratamento mais rígidas. Em pesquisa clínica, quase tudo o que você manipula entra nessa categoria.

Boas práticas do dia a dia:
• o participante é identificado nos registros do estudo por um código, e a lista que liga o código ao nome é guardada separadamente, com acesso restrito;
• só acessa dados quem precisa deles para a sua função e foi autorizado;
• dados não devem ser enviados por canais pessoais, como aplicativos de mensagem ou e-mails particulares;
• o TCLE (consentimento ético) e a base legal para tratar dados pessoais são conceitos diferentes: quem define a base legal adequada é o responsável pelo tratamento, com apoio jurídico e do encarregado de dados (DPO).

<!-- VERIFICAR: validação jurídica sobre as bases legais da LGPD aplicáveis à pesquisa clínica, os papéis de controlador e operador entre patrocinador, centro e ORPC, e eventuais regras novas da INEP ou da ANPD. -->

## Aula: Documento-fonte e o princípio ALCOA+
O documento-fonte é o lugar onde o dado nasce: prontuário, resultado de exame, diário do participante. Os formulários do estudo (CRF) apenas transcrevem o que está no fonte, e qualquer divergência precisa ser explicada e corrigida.

Para ter qualidade, o dado deve ser: Atribuível (se sabe quem registrou), Legível, Contemporâneo (registrado na hora), Original e Exato. O sinal de + acrescenta: completo, consistente, duradouro e disponível.

Correções nunca apagam o registro original. Em papel, risca-se com uma linha, mantendo o texto legível, e anotam-se data, rubrica e, quando necessário, o motivo. Em sistemas eletrônicos, a correção deve gerar uma trilha de auditoria.

## Aula: Sistemas eletrônicos e trilha de auditoria
Sistemas eletrônicos usados no estudo precisam de controle de acesso individual: cada pessoa tem o seu login e a sua senha, que nunca são compartilhados. É isso que permite saber quem fez o quê.

A trilha de auditoria registra quem alterou um dado, quando, o que mudou e por quê, sem permitir apagar o histórico. Também são esperados backup, controle de versões e treinamento dos usuários antes do uso.

A revisão mais recente das Boas Práticas Clínicas (ICH E6(R3)) dá destaque à governança de dados, com responsabilidades específicas para investigador e patrocinador. Patrocinadores que submetem estudos aos Estados Unidos costumam exigir também conformidade com a norma 21 CFR Part 11, da FDA.

Esta plataforma de treinamento segue a mesma lógica: cada tentativa de avaliação guarda quem fez, quando, qual versão do módulo e qual foi o resultado.

<!-- VERIFICAR: confirmar quais exigências sobre sistemas computadorizados já são obrigatórias no Brasil (RDC 945/2024 e guias da Anvisa) e o estágio de implementação do ICH E6(R3). -->

## Aula: Guarda de documentos e incidentes
Os documentos essenciais do estudo devem ser guardados pelo prazo definido na norma aplicável, no contrato e no protocolo, e nunca descartados sem autorização do patrocinador. Confirme o prazo com o responsável do seu centro.

Se houver perda de prontuário, envio de dados ao destinatário errado, acesso indevido ou qualquer incidente de segurança, avise imediatamente o responsável pelo estudo e siga o procedimento do centro. Quem comunica cada parte (patrocinador, CEP, participantes ou autoridade de proteção de dados) depende dos papéis definidos em contrato.

A LGPD prevê a comunicação à ANPD e aos titulares quando o incidente puder acarretar risco ou dano relevante. Demorar para avisar costuma agravar o problema.

<!-- VERIFICAR: prazo de guarda aplicável (norma, protocolo e contrato) e os prazos de comunicação de incidentes definidos pela ANPD. -->

## Questão
Segundo a LGPD, os dados sobre a saúde de uma pessoa são:
- [ ] Dados pessoais comuns, sem regras especiais
- [x] Dados pessoais sensíveis, com regras de tratamento mais rígidas
- [ ] Dados anonimizados por definição
- [ ] Dados fora da LGPD quando usados em pesquisa
> Dados de saúde são dados pessoais sensíveis. A pesquisa não os retira do alcance da lei.

## Questão
No princípio ALCOA+, "contemporâneo" significa que o dado deve ser registrado:
- [x] No momento em que a atividade é realizada ou observada
- [ ] Ao final do estudo
- [ ] Na próxima visita de monitoria
- [ ] Em lote, uma vez por semana
> Registrar na hora reduz erros e esquecimentos e garante a confiabilidade do dado.

## Questão
Como se corrige um erro em um documento-fonte em papel?
- [ ] Apagando com corretivo
- [ ] Rasurando até o texto ficar ilegível
- [ ] Reescrevendo a folha e descartando a anterior
- [x] Riscando com uma linha, mantendo o original legível, com data, rubrica e, quando necessário, o motivo
> A correção nunca pode esconder o registro original. Ele precisa continuar legível, com quem corrigiu e quando.

## Questão
Um colega pede para usar o seu login do sistema eletrônico do estudo "só dessa vez". O que você faz?
- [ ] Aceita, porque a equipe é a mesma
- [ ] Aceita, desde que avise depois
- [x] Recusa: as credenciais são pessoais e a trilha de auditoria depende de saber quem fez cada ação
- [ ] Aceita se for urgente
> Compartilhar credenciais impede saber quem realizou cada ação e compromete a integridade dos dados.

## Fontes
- Lei nº 13.709/2018 (LGPD)
- ICH E6 - Boas Práticas Clínicas (documentos essenciais e governança de dados)
- RDC nº 945/2024 (Anvisa)
