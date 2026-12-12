# Raid Lab

[![CI](https://github.com/hiagoyanes/raid-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/hiagoyanes/raid-lab/actions/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/c%C3%B3digo-MIT-blue.svg)](LICENSE)

**[Abrir o Raid Lab: raid-lab.pages.dev](https://raid-lab.pages.dev/)** · [Read in English](README.md)

Bancada tática bilíngue (`pt-BR` oficial do jogo e `en`), gratuita, sem anúncios e sem login para Pokémon GO, construída com o design system **Pokémon GO Tactical**: **Simulador de Reides Calibrado (Nv 1–53 Mega Nível 4 + Monte Carlo)**, **Top Counters em Web Worker**, **Estúdio de Cards PNG 9:16 (Reides + Dinamax/Gigamax Ativos)**, **Pokédex Estática agrupada por espécie base (`3.553` páginas)**, **Quadro de Eventos estilo LeekDuck**, **Max Lab** e **Bancada de Ferramentas** (**Rank PvP + Tabela Top 30**, **Planejador de ROI**, **Strings de Busca**, **Custo de Nível** e leitor local **IV Vision**).

![Simulador de Reides do Raid Lab no desktop: Mega Rayquaza contra Mega Slowbro](docs/images/desktop.png)

## Plano da semana e qualidade

Acesse [/pt/semana/](https://raid-lab.pages.dev/pt/semana/) e confira a data da rotação. Use a tecla `/` para buscar chefes, espécies, tipos e ataques. A Box é local. O código comprimido inclui nomes personalizados e não é criptografado. Compartilhe apenas com pessoas de confiança.

`pnpm run check` inclui validação dos sprites, Astro Check, traduções e 20 cenários de referência. Rode `pnpm run test:e2e` e `node scripts/lighthouse.mjs` com Chromium instalado. No Windows use `$env:npm_config_shell_emulator='true'` com pnpm 10. Consulte [a auditoria](docs/AUDIT_REPORT.md) para limites e medições.

## Sobre o Projeto

O Raid Lab é um projeto pessoal de estudo e portfólio de engenharia de software. Ele **não tem fins comerciais**: é 100% gratuito, sem anúncios, sem paywalls, sem cadastro obrigatório e com estatísticas opcionais desligadas por padrão. É um projeto de fã não oficial, sem vínculo nem endosso da Niantic, Scopely, Nintendo, Creatures, GAME FREAK ou The Pokémon Company.

## Destaques de Engenharia

| Pilar | Implementação |
| --- | --- |
| **Zero APIs em Runtime** | Hospedagem estática `$0/mês` no Cloudflare Pages; todos os `1.754` Pokémon, `364` ataques e `3.553` páginas são pré-renderizados no build. |
| **DAG Estrito de Pacotes** | `data -> engine -> i18n -> ui -> web` validado mecanicamente por `scripts/check-architecture.mjs` (zero React/DOM/rede em `@raid-lab/engine`). |
| **Simulação fora da Main Thread** | Simulador discreto Monte Carlo e ranqueamento completo de Top Counters rodam em Web Workers dedicados (`worker-src 'self'`). |
| **Mídia 100% Local no Navegador** | **Estúdio de Card PNG 9:16** em Canvas HTML5 (com upload de logo via `data:` URI) e **IV Vision** sem enviar imagens a servidores. |
| **Gates de Qualidade e A11y** | TypeScript 7 (`strict`), `oxlint --deny-warnings`, Vitest (`245` testes, `>= 95%` cobertura), gate de CSP e Playwright + `@axe-core/playwright` (0 violações WCAG 2.2 AA). |

## Recursos Entregues e Galeria

- **Home Tática (`/pt/`):** Chefes ativos da rotação com veredito de Passe Gratuito vs. Premium, otimizador automático de Mega para Doce GG e links diretos para o Simulador.
- **Simulador de Reides v2 (`/pt/raids`):** Layout dividido de 12 colunas no desktop com veredito ao vivo *sticky*, matemática calibrada de `eDPS`/`DPS`/`TDO`/`TTW`, simulador **Monte Carlo** em Web Worker, suporte a **Nível 1–51** (Melhor Companheiro) e **Nível 53 (Mega Nível 4)**, Poder de Grupo, protocolos de Reide Sombrosa e Super Mega, modal flutuante **Quick Pokédex**, Planejador de Lobby compartilhável (`#l=`) e importação local de CSV do Poke Genie.
- **Top Counters (Web Worker):** Ranqueamento fora da *main thread* com os 18 ícones circulares oficiais de tipagem do Pokémon GO, barras segmentadas de energia (`EnergyBarIndicator`) e barras proporcionais (`%`).
- **Pokédex Estática, Eventos & Max Lab (`/pt/dex`, `/pt/events`, `/pt/max`, `/pt/moves`, `/pt/types`):** Pokédex paginada de 72 itens (setas em cima e em baixo), checkbox de Megas/formas alternativas, menu **Mais filtros** com ícones de tipo, matriz de 18 tipos, linha evolutiva alinhada, quadro de eventos estilo LeekDuck e estúdio de dano Max.
- **Ferramentas (`/pt/tools`):**
  - **Rank PvP:** Avalia todas as `4.096` combinações de IV (Grande, Ultra e Mestra) com piso de IV e tabela interativa **Top 30 IVs de PvP**.
  - **Card PNG:** Prévia ao vivo 9:16 em formato de celular para **Reides Ativas** e **Dinamax / Gigamax**, com imagens dos Pokémon, assinatura RaidLab, **upload da logo da comunidade**, **endereço de encontro** e cópia da String de Busca / WhatsApp.
  - **ROI de Investimento, Strings de Busca, Custo de Nível e IV Vision (Beta).**

<p align="center">
  <img src="docs/images/home.png" alt="Home Tática e Otimizador de Mega para Doce GG" width="49%">
  <img src="docs/images/counters.png" alt="Top Counters com ícones oficiais de tipo e barras de energia" width="49%">
</p>
<p align="center">
  <img src="docs/images/tools.png" alt="Estúdio de Card PNG 9:16 com prévia ao vivo em Ferramentas" width="66%">
  <img src="docs/images/mobile.png" alt="Simulador de Reides no celular (390px)" width="26%">
</p>

## Arquitetura e Pipeline ETL

```mermaid
flowchart LR
  DATA["@raid-lab/data<br/>1.754 Pokémon · 364 Ataques · Snapshots"] --> ENGINE["@raid-lab/engine<br/>Matemática pura PvE, PvP, Nível & Max"]
  ENGINE --> I18N["@raid-lab/i18n<br/>Dicionários pt-BR & en"]
  I18N --> UI["@raid-lab/ui<br/>Pokémon GO Tactical + Ícones Oficiais"]
  UI --> WEB["apps/web<br/>Astro 6 Estático + React 19 Islands"]
  WEB --> WORKERS["Web Workers<br/>Monte Carlo & Top Counters"]
  WEB --> CANVAS["Canvas Local<br/>Card PNG 9:16 & IV Vision"]
```

```mermaid
flowchart LR
  GM["Game Master + PvPoke + APK pt-BR"] --> ETL["build-data.mjs"]
  LD["LeekDuck / ScrapedDuck"] --> EV["build-events.mjs"]
  ETL --> AUDIT{"Auditoria de Schema & Refs"}
  EV --> AUDIT
  AUDIT -->|Aprovado| SNAP["Gravação Atômica + Snapshot"]
  AUDIT -->|Falha| FALLBACK["Mantém Snapshot Commitado (Exit 1)"]
  SNAP --> ASTRO["Build Astro (3.553 Páginas + CSP)"]
```

## Como Rodar Localmente

Requer **Node.js 22+** (`.node-version`) e **pnpm 10+** (`corepack enable`).

```bash
pnpm install --frozen-lockfile
pnpm run dev      # http://localhost:3000
```

Antes de abrir um PR, execute `pnpm run check` e `pnpm run test:e2e`. A lista completa de scripts e documentação técnica está no [README em inglês](README.md#canonical-cli-scripts), em [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md) e [docs/PROJECT.md](docs/PROJECT.md).

## Limitações Conhecidas e Feedback

PS e CPM dos chefes de reide e a taxa de recarga do Poder de Grupo não constam no Game Master público e usam estimativas medidas pela comunidade documentadas em [docs/dps-model.md](docs/dps-model.md) — use os tempos como referência comparativa entre counters.

Reporte divergências ou envie sugestões em [GitHub Issues](https://github.com/hiagoyanes/raid-lab/issues/new/choose). Por privacidade, **nunca** anexe exportações CSV pessoais completas do Poke Genie nem tokens em issues públicas; compartilhe apenas o link `#s=` da simulação.

## Autor e Licença

Criado por Hiago Yanes ([@hiagoyanes](https://github.com/hiagoyanes)) como projeto de estudo e portfólio. Código-fonte sob [Licença MIT](LICENSE); nomes, dados, ícones e artes de Pokémon e Pokémon GO pertencem à Niantic, Scopely, Nintendo, Creatures, GAME FREAK e The Pokémon Company.
