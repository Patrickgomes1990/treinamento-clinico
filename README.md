# Clinical Training Platform | AI-Powered Learning Assistant

An AI-powered clinical training platform designed to support healthcare professionals through structured learning materials and an intelligent conversational tutor.

This project explores the development of AI-enabled applications, combining Generative AI integration, modern web technologies, identity management, and enterprise-oriented architecture.

**Project Status:** In Development  
**Repository:** [GitHub – treinamento-clinico](https://github.com/Patrickgomes1990/treinamento-clinico)

---

## Project Overview

The platform is designed to provide a centralized learning environment where healthcare professionals can access clinical training materials and interact with an AI-powered tutor.

The AI tutor integrates with Anthropic's Claude API to provide conversational assistance, while also supporting a material-based search mode that does not require an external LLM API.

The project focuses on practical challenges involved in building AI-powered business applications, including:

- LLM integration and API orchestration.
- AI-assisted knowledge retrieval from training materials.
- Authentication and identity management.
- Usage limits and AI cost management.
- Secure application configuration.
- Modular application architecture.

## Key Features

### 1. Generative AI Integration

- Integration with Anthropic Claude API.
- Conversational AI tutor for clinical learning.
- Configurable AI model selection.
- Configurable response token limits.
- Alternative material-based search mode without LLM consumption.

### 2. AI Usage and Cost Management

- Daily AI usage limits.
- Company-level monthly usage limits.
- Configurable AI execution mode.
- Environment-based API configuration.

### 3. Authentication and Identity Management

- Keycloak integration.
- OpenID Connect (OIDC) authentication.
- Centralized identity management.
- Configurable authentication modes for development.

### 4. Learning Content Management

- Structured clinical training materials.
- PDF document support.
- Document viewing and content access.

## Technical Architecture

The application uses a modular architecture combining a modern frontend, AI service integration, and centralized authentication.

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 |
| UI Library | React 19 |
| Programming Language | TypeScript |
| Styling | Tailwind CSS 4 |
| AI Integration | Anthropic Claude API |
| Identity Management | Keycloak 26 |
| Authentication Protocol | OpenID Connect (OIDC) |
| Infrastructure | Docker Compose |
| Document Processing | PDF.js |
| Package Management | npm |

## Architecture Overview

```mermaid
flowchart TD
    U[Healthcare Professional] --> UI[Next.js Application]

    UI --> AUTH[Keycloak Authentication]
    UI --> API[Application Backend]

    API --> AI[AI Tutor Integration]
    API --> KB[Training Materials]

    AI --> CLAUDE[Anthropic Claude API]
    AI --> LIMITS[AI Usage Limits]

    KB --> PDF[PDF Documents]
```

*Conceptual architecture illustrating the main application integrations.*

## AI Integration Strategy

The project explores two approaches to delivering learning assistance:

**LLM-powered assistance**
- Uses Anthropic Claude API.
- Supports configurable models.
- Allows response token configuration.
- Uses environment-based API credentials.

**Material-based assistance**
- Provides an alternative to external LLM processing.
- Allows the application to operate without consuming LLM API credits.

This separation supports experimentation with different AI execution strategies and cost-control mechanisms.

## Security and Enterprise Considerations

The platform incorporates several concepts relevant to enterprise AI applications:

- Centralized authentication through Keycloak.
- OIDC-based identity integration.
- Environment-based secrets configuration.
- Configurable AI usage restrictions.
- Separation between application configuration and source code.

The local Keycloak Docker configuration is intended for development, not production deployment.

## Running Locally

### Prerequisites

- Node.js
- npm
- Docker Desktop
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Patrickgomes1990/treinamento-clinico.git

cd treinamento-clinico
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example configuration:

**PowerShell:**

```powershell
Copy-Item env.local.exemplo .env.local
```

Update the environment variables according to your local configuration.

The main configuration parameters include:

```env
AUTH_MODE=oidc
APP_URL=http://localhost:3000

OIDC_ISSUER=http://localhost:8080/realms/treinamento
OIDC_CLIENT_ID=treinamento-clinico
OIDC_CLIENT_SECRET=your-client-secret

ANTHROPIC_API_KEY=your-api-key

TUTOR_MODO=claude
TUTOR_MAX_TOKENS=700

IA_LIMITE_DIA=30
IA_LIMITE_MES_EMPRESA=1500
```

Generate a secure authentication secret and configure the remaining Keycloak credentials according to your local environment.

Never commit real API keys, passwords, or secrets to the repository.

### 4. Start Keycloak

```bash
docker compose up -d
```

The local configuration imports the Keycloak realm from the project's `keycloak` directory.

### 5. Start the application

```bash
npm run dev
```

Access the application:

http://localhost:3000

### 6. Production build validation

```bash
npm run build
```

## Project Structure

```text
treinamento-clinico/
│
├── app/                 # Next.js application
├── components/          # Reusable UI components
├── content/             # Training content
├── data/                # Application data
├── keycloak/            # Keycloak realm configuration
├── lib/                 # Application utilities and integrations
├── postman/             # API testing resources
├── public/              # Static assets
├── scripts/             # Development scripts
│
├── docker-compose.yml   # Local infrastructure
├── env.local.exemplo    # Environment configuration example
├── package.json         # Dependencies and scripts
└── README.md
```

## Engineering Focus

This project is part of my practical development journey toward AI Engineering and Generative AI application development.

The implementation involves engineering concepts and technologies relevant to modern AI solutions:

- Generative AI and LLM integration.
- API integration and backend development.
- AI application architecture.
- Authentication and access management.
- Cloud-ready application design.
- Usage governance and cost optimization.
- TypeScript and modern software engineering practices.

## Planned Technical Evolution

The following capabilities represent potential future development, not necessarily features already implemented:

- Retrieval-Augmented Generation (RAG).
- Vector databases and semantic search.
- Embedding-based document retrieval.
- Advanced prompt engineering.
- AI agent workflows and tool calling.
- Automated AI response evaluation.
- AWS-based AI infrastructure and deployment.
- Observability and LLM performance monitoring.

## Author

**Patrick Gomes**

Senior Software Developer | Pega System Architect | AI Engineering Enthusiast

12+ years of experience in software development, enterprise systems, financial services, and application architecture.

Currently expanding my technical expertise toward:

- AI Engineering
- Generative AI
- LLM Applications
- AI Agents
- AWS Cloud
- Python
- Backend Engineering

**Professional Objective:** AI Engineer | Generative AI Engineer | AI Application Developer | AI Integration Engineer

[GitHub](https://github.com/Patrickgomes1990)  
[LinkedIn](https://www.linkedin.com/)

## System Architecture

[View editable architecture diagrams](docs/architecture/clinical-training-architecture.drawio)
---

*This project is an independent technical portfolio initiative focused on exploring the engineering principles behind enterprise-oriented Generative AI applications.*