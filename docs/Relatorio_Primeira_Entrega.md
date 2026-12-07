# FitPlan — Relatório da Primeira Entrega

| | |
|---|---|
| **Curso** | Licenciatura em Tecnologias e Desenvolvimento Web |
| **U.C.** | Serviços e Interfaces para a Cloud |
| **Tema** | Conceção e implementação de uma aplicação baseada numa arquitetura de microserviços |
| **Docente** | Eduardo Peixoto |
| **Ano letivo** | 2026/2027 |
| **Grupo** | _(nomes e números dos elementos)_ |
| **Repositório GitHub** | _(ligação para o repositório)_ |
| **Data de entrega** | 04/12/2026 |

---

## 1. Contexto de negócio

A **FitPlan** é uma plataforma de treino personalizado para praticantes de desporto amador. O utilizador indica o que pratica (basquetebol, futebol, voleibol, corrida, musculação, pliometria), o nível, o equipamento disponível, o objetivo e eventuais lesões. Com isso, a plataforma gera um **plano semanal** de treino, nutrição, suplementação e recuperação adaptado a esse perfil.

Ao longo da semana o utilizador:

- executa os treinos, registando séries, cargas e repetições;
- grava corridas com GPS (distância, ritmo, elevação e parciais por quilómetro);
- ganha experiência (XP), sobe de nível e compete numa **liga** com outros atletas;
- pode perguntar dúvidas a um **assistente virtual** sobre treino, nutrição e recuperação.

A plataforma tem também uma **área para treinadores**. No registo, o utilizador escolhe se é atleta ou coach. O coach indica a modalidade e, se for uma modalidade de equipa, o número de atletas. A app gera o treino da equipa, e o coach atribui-o, regista as presenças e monitoriza e classifica a progressão de cada atleta, em vez de ver o rank normal. Os atletas podem entrar na equipa do coach com um código, apenas para acompanhar o progresso do grupo, sem poderem alterar nada.

**Problema que resolve.** Os planos genéricos ignoram o perfil, o material e as lesões de cada pessoa, e o acompanhamento do progresso fica disperso por várias aplicações. A FitPlan junta planeamento, execução, registo e motivação num único serviço.

**Estado atual.** Existe um protótipo móvel (Expo / React Native) que funciona localmente no dispositivo. Este projeto evolui-o para uma aplicação distribuída: o protótipo passa a ser o cliente, e a lógica e os dados passam para microserviços independentes, escaláveis e tolerantes a falhas.

### Utilizadores

| Perfil | Descrição |
|---|---|
| **Atleta** | Utilizador registado que cria o perfil, segue o plano, treina, corre e compete. |
| **Coach (treinador)** | Gere uma equipa ou atletas individuais: atribui o treino, regista presenças e monitoriza e classifica a progressão de cada atleta. |
| **Atleta membro de equipa** | Atleta que entrou numa equipa com o código do coach. Vê o progresso da equipa em modo só de leitura. |
| **Administrador** | Gere o catálogo de exercícios e as modalidades, e modera as ligas. |

---

## 2. Operações principais

1. **Registar-se e autenticar-se** — criar conta e iniciar sessão (token JWT).
2. **Criar e atualizar o perfil de atleta** — modalidades, nível, equipamento, objetivo e lesões.
3. **Gerar o plano semanal** — o plano é composto a partir do perfil e do catálogo de exercícios.
4. **Consultar o plano e os treinos do dia** — treinos, nutrição, suplementos e recuperação.
5. **Executar um treino** — concluir exercícios, registar séries, carga e repetições, e terminar a sessão.
6. **Gravar uma corrida** — iniciar, pausar e terminar, guardando o percurso, o ritmo e os parciais.
7. **Consultar o histórico e os recordes pessoais** — corridas e treinos anteriores.
8. **Ganhar XP e subir de nível** — cada treino ou corrida concluído atribui XP e melhora os atributos.
9. **Consultar o perfil e a liga** — rating global, atributos em radar e classificação.
10. **Falar com o assistente virtual** — enviar perguntas e receber respostas adaptadas ao plano.
11. **Registar-se como coach** — indicar a modalidade e, nas modalidades de equipa, o número de atletas; a equipa recebe um código.
12. **Gerir atletas** — adicionar, renomear e remover atletas da equipa ou do grupo.
13. **Atribuir o treino e registar a sessão** — o coach escolhe o treino da modalidade e marca as presenças de cada atleta.
14. **Monitorizar e classificar atletas** — ranking por pontuação combinada (treinos concluídos, assiduidade, OVR e sequência de dias).
15. **Entrar numa equipa** — o atleta usa o código do coach para ver o progresso da equipa, sem poder alterar dados.

---

## 3. Requisitos funcionais

### Autenticação e utilizadores
- **RF01** — O sistema deve permitir registar um utilizador com nome, email e palavra-passe.
- **RF02** — O sistema deve autenticar um utilizador e devolver um token JWT.
- **RF03** — O sistema deve validar o token em todos os pedidos protegidos e controlar o acesso por perfil (atleta ou administrador).
- **RF04** — O utilizador deve poder consultar, atualizar e eliminar a sua conta.

### Planos e treinos
- **RF05** — O utilizador deve poder criar e atualizar o perfil de atleta (modalidades, nível, equipamento, objetivo, disponibilidade e lesões).
- **RF06** — O sistema deve gerar um plano semanal adaptado ao perfil, protegendo as zonas lesionadas.
- **RF07** — O administrador deve poder gerir o catálogo de exercícios (criar, consultar, atualizar e eliminar).
- **RF08** — O utilizador deve poder consultar o plano por semana e por dia.
- **RF09** — O utilizador deve poder marcar exercícios como concluídos e registar séries, carga e repetições.
- **RF10** — O sistema deve guardar sessões de treino concluídas, com duração, séries e volume total.
- **RF11** — O utilizador deve poder eliminar um plano e gerar um novo.

### Corridas
- **RF12** — O utilizador deve poder criar uma corrida e adicionar-lhe pontos GPS.
- **RF13** — O sistema deve calcular distância, tempo em movimento, ritmo, elevação, calorias e parciais por quilómetro.
- **RF14** — O utilizador deve poder consultar, atualizar (título e notas) e eliminar corridas.
- **RF15** — O sistema deve identificar e destacar recordes pessoais.

### Progressão e liga
- **RF16** — O sistema deve atribuir XP e melhorar os atributos do atleta quando um treino ou uma corrida é concluído.
- **RF17** — O sistema deve manter o nível, o rating global (OVR) e a sequência de dias seguidos.
- **RF18** — O sistema deve apresentar a classificação da liga.

### Coach virtual
- **RF19** — O utilizador deve poder enviar uma pergunta ao assistente virtual e receber uma resposta.
- **RF20** — O sistema deve guardar o histórico das conversas e permitir consultá-lo e apagá-lo.

### Treinadores e equipas
- **RF23** — No registo, o utilizador deve poder escolher o perfil de atleta ou de coach.
- **RF24** — O coach deve indicar a modalidade e, se for de equipa, o número de atletas; o sistema cria a equipa e gera um código único.
- **RF25** — O coach deve poder adicionar, atualizar e remover atletas.
- **RF26** — O coach deve poder atribuir à equipa um treino da modalidade (gerado pelo sistema) e registar cada sessão com as presenças.
- **RF27** — O sistema deve calcular, para cada atleta, uma pontuação combinada: 30% treinos concluídos, 30% assiduidade, 25% OVR e 15% sequência de dias.
- **RF28** — O coach deve ver o ranking dos atletas por esta pontuação, em vez da liga normal, com o detalhe de cada critério.
- **RF29** — O atleta deve poder entrar numa equipa com o código do coach e sair dela quando quiser.
- **RF30** — Um atleta membro de uma equipa deve ver o treino atribuído e o ranking da equipa, apenas em modo de leitura. Só o coach pode alterar dados da equipa.

### Transversais
- **RF21** — Todos os serviços devem ser acedidos através de um único ponto de entrada.
- **RF22** — Cada serviço deve expor a sua API documentada com OpenAPI/Swagger.

---

## 4. Divisão em microserviços

A aplicação é dividida por **capacidades de negócio** (_bounded contexts_). Cada serviço tem uma responsabilidade única, a sua própria base de dados e comunica com os outros apenas por API ou por eventos.

| Serviço | Responsabilidade | Dados que possui |
|---|---|---|
| **api-gateway** | Ponto de entrada único: encaminhamento, balanceamento de carga, validação do JWT e limite de pedidos. | Sem estado |
| **auth-service** | Registo, autenticação, emissão e validação de JWT, gestão de contas e papéis (atleta, coach, administrador). | Utilizadores, credenciais, papéis |
| **plan-service** | Perfil de atleta, catálogo de exercícios, geração e consulta de planos, sessões de treino. | Perfis, exercícios, planos, sessões |
| **run-service** | Gravação e histórico de corridas, cálculo de métricas, parciais e recordes. | Corridas, pontos GPS, recordes |
| **social-service** | XP, níveis, atributos, liga, equipas e treinadores (atletas, sessões, presenças e ranking de equipa) e assistente virtual. | Progressão, classificação, equipas, atletas, conversas |

### Justificação da divisão

- **Autenticação isolada.** Todos os outros serviços dependem dela, e é a parte mais sensível do ponto de vista da segurança. Isolá-la permite protegê-la e escalá-la de forma independente.
- **Planos separados de corridas.** Têm modelos de dados e padrões de carga diferentes. Os planos são documentos relativamente estáveis e muito consultados. As corridas são séries de pontos GPS, com muitas escritas e dados volumosos.
- **Progressão, liga e equipas à parte.** São uma consequência dos treinos e das corridas, não uma parte deles. O ranking dos atletas de um coach usa os mesmos dados e a mesma lógica da liga, por isso ficam juntos. Ficam desacoplados, e os serviços de treino não esperam pela atualização da classificação.
- **Gateway como fronteira.** Os clientes não conhecem a topologia interna, e cada serviço pode ser movido ou replicado sem alterar a app.
- **Base de dados por serviço.** Nenhum serviço lê diretamente os dados de outro. Isto evita acoplamento e permite escolher o armazenamento mais adequado a cada caso.

---

## 5. Diagrama de arquitetura

```mermaid
flowchart TB
    subgraph Clientes
        APP["App móvel FitPlan<br/>(Expo / React Native)"]
        DOCS["Documentação<br/>Swagger / OpenAPI"]
    end

    subgraph Swarm["Docker Swarm"]
        GW["api-gateway<br/>(réplicas)"]

        subgraph Servicos["Microserviços (réplicas)"]
            AUTH["auth-service"]
            PLAN["plan-service"]
            RUN["run-service<br/>(REST + GraphQL)"]
            SOC["social-service"]
        end

        MQ[("RabbitMQ<br/>mensagens assíncronas")]

        DBA[("PostgreSQL<br/>utilizadores")]
        DBP[("MySQL<br/>planos e treinos")]
        DBR[("MongoDB<br/>corridas")]
        DBS[("PostgreSQL<br/>progressão e liga")]

        LOG["Recolha de logs<br/>centralizada"]
    end

    APP -->|HTTPS| GW
    DOCS -->|HTTPS| GW

    GW -->|"/auth"| AUTH
    GW -->|"/plans"| PLAN
    GW -->|"/runs, /graphql"| RUN
    GW -->|"/social"| SOC
    GW -. "valida JWT" .-> AUTH

    AUTH --> DBA
    PLAN --> DBP
    RUN --> DBR
    SOC --> DBS

    PLAN -- "workout.completed" --> MQ
    RUN -- "run.finished" --> MQ
    MQ -- "eventos" --> SOC

    PLAN -. "perfil do utilizador" .-> AUTH
    SOC -. "dados do plano" .-> PLAN

    AUTH --> LOG
    PLAN --> LOG
    RUN --> LOG
    SOC --> LOG
    GW --> LOG
```

### Dependências entre serviços

| Origem | Destino | Tipo | Finalidade |
|---|---|---|---|
| App | api-gateway | HTTPS | Único ponto de entrada |
| api-gateway | auth-service | Síncrona (REST) | Validar o JWT e encaminhar `/auth` |
| api-gateway | plan, run, social | Síncrona (REST/GraphQL) | Encaminhar pedidos |
| plan-service | auth-service | Síncrona (REST) | Obter dados básicos do utilizador |
| social-service | plan-service | Síncrona (REST) | Obter o plano para o coach |
| plan-service | social-service | Assíncrona (evento `workout.completed`) | Atribuir XP após um treino |
| run-service | social-service | Assíncrona (evento `run.finished`) | Atribuir XP e atualizar a liga |

A comunicação assíncrona para a progressão faz com que terminar um treino ou uma corrida **não dependa** da disponibilidade do `social-service`. Se este estiver em baixo, os eventos ficam na fila e são processados quando regressa.

---

## 6. Tecnologias (proposta)

Os serviços usam tecnologias diferentes, e o `run-service` usa linguagem e base de dados distintas das dos restantes, como pede o enunciado.

| Serviço | Linguagem / framework | Base de dados | Justificação |
|---|---|---|---|
| api-gateway | Traefik ou Nginx | — | Balanceamento nativo e integração com o Docker Swarm. |
| auth-service | Node.js + Express | PostgreSQL | Dados relacionais e consistência forte para as credenciais. |
| plan-service | Node.js + Express | MySQL | Entidades relacionadas (perfil, plano, dia, exercício) e consultas com junções. |
| run-service | **Python + FastAPI** | **MongoDB** | Documentos flexíveis para trajetos GPS com muitos pontos. FastAPI gera OpenAPI automaticamente e facilita o GraphQL. |
| social-service | Node.js + Express | PostgreSQL | Classificações, equipas e agregações relacionais (atletas por equipa, pontuação por critério). |
| Mensagens | RabbitMQ | — | Desacoplamento assíncrono entre serviços _(bónus)_. |

**GraphQL** fica no `run-service`, em complemento ao REST. O cliente pede só os campos de que precisa (por exemplo, percurso e parciais de uma corrida) e agrega num pedido o histórico, os recordes e as estatísticas.

### Organização interna de cada serviço

```
service/
├── src/
│   ├── routes/        # definição dos endpoints
│   ├── controllers/   # validação de pedidos e respostas HTTP
│   ├── services/      # regras de negócio
│   └── models/        # acesso e estrutura dos dados
├── Dockerfile
└── README.md
```

---

## 7. Repositório

O código base de todos os serviços está disponível em:

- **GitHub:** _(ligação para o repositório)_

```
fitplan/
├── gateway/
├── services/
│   ├── auth-service/
│   ├── plan-service/
│   ├── run-service/
│   └── social-service/
├── mobile/              # app Expo / React Native (cliente)
├── docs/                # relatório e diagramas
├── postman/             # coleção de pedidos
└── docker-compose.yml / stack.yml
```

---

## 8. Próximos passos (entrega final)

- Implementar as APIs REST com CRUD, documentadas em Swagger/OpenAPI, e o GraphQL no `run-service`.
- Registo e autenticação com JWT, validados no gateway.
- Contentorização e publicação em Docker Swarm, com réplicas e demonstração de escalabilidade.
- Alta disponibilidade sem pontos únicos de falha (gateway, serviços e bases de dados).
- Logging estruturado e centralizado.
- Coleção Postman, diagramas de sequência, README de execução e relatório final.
- Bónus: processamento assíncrono com RabbitMQ e testes automáticos.
