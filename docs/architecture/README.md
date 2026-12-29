# Diagramas de arquitetura — Treinamento Clínico

Este pacote contém 10 arquivos editáveis do diagrams.net / draw.io.

## Conteúdo
1. `01-arquitetura-geral.drawio` — arquitetura geral da plataforma.
2. `02-pipeline-processamento-documentos.drawio` — ingestão e processamento de documentos.
3. `03-arquitetura-ia-rag.drawio` — arquitetura-alvo do tutor com RAG.
4. `04-infraestrutura-aws.drawio` — recursos AWS atuais e evolução planejada.
5. `05-seguranca-autenticacao.drawio` — autenticação OIDC / Keycloak.
6. `06-eventos-mensageria-kafka.drawio` — tópicos e fluxo de eventos Kafka.
7. `07-modelo-dados-conceitual.drawio` — modelo conceitual proposto.
8. `08-ambiente-local-docker-compose.drawio` — ambiente local.
9. `09-pipeline-cicd.drawio` — pipeline CI/CD proposto.
10. `10-observabilidade-monitoramento.drawio` — observabilidade como arquitetura-alvo.

## Como abrir
- Acesse https://app.diagrams.net/
- Selecione **Device** e abra o arquivo `.drawio` desejado.
- Para importar no repositório, copie os 10 arquivos para `docs/architecture/`.

## Notas de precisão
- Os diagramas 01 e 05 reutilizam páginas editáveis de um arquivo anterior do projeto.
- Os demais foram organizados como diagramas editáveis com base no estado conhecido do projeto e nas decisões registradas.
- Diagramas identificados como **alvo**, **proposta**, **futuro** ou **conceitual** não significam que esses componentes estejam implementados.
- Em particular, RAG vetorial, ECS, CI/CD completo e observabilidade devem ser tratados como evolução planejada até validação no código/infra.
