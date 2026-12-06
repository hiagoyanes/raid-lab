# Raid Lab

[![CI](https://github.com/hiagoyanes/raid-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/hiagoyanes/raid-lab/actions/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/c%C3%B3digo-MIT-blue.svg)](LICENSE)

**[Abrir o Raid Lab: raid-lab.pages.dev](https://raid-lab.pages.dev/)** · [Read in English](README.md)

Bancada tática bilíngue (`pt-BR` oficial do jogo e `en`), gratuita, sem anúncios e sem login para Pokémon GO, construída com o design system **GO-Tactile Clean**: **Simulador de Reides Calibrado (Nv 1–53 Mega Nível 4 + Monte Carlo)**, **Top Counters em Web Worker**, **Estúdio Editável de Cards Táticos & Strings de Busca para WhatsApp/Campfire/Stories**, **Pokédex Estática agrupada por espécie base (`3.500+` páginas)**, **Quadro de Eventos estilo LeekDuck**, **Max Lab** e **Bancada de Ferramentas** (**Rank PvP**, **Planejador de ROI**, **Strings de Busca**, **Custo de Nível** e leitor local **IV Vision**).

![O simulador do Raid Lab: Mega Rayquaza contra Giratina (Origem)](docs/images/desktop.webp)

## Sobre o Projeto

O Raid Lab é um projeto pessoal de estudo e portfólio de engenharia de software assistida por IA. Ele **não tem fins comerciais**: é 100% gratuito, sem anúncios, sem paywalls, sem cadastro obrigatório e sem cookies de rastreamento. É um projeto de fã não oficial, sem vínculo nem endosso da Niantic, Nintendo, Creatures, GAME FREAK ou The Pokémon Company.

## Recursos Entregues

- **Home Tática & Estúdio de Cards WhatsApp/Campfire (`/pt/`, `/en/`):** Chefes ativos da rotação com veredito de Passe Gratuito vs. Premium, otimizador automático de Mega para Doce GG e **Estúdio Editável** por chefe que gera em 1 clique a **String de Busca**, o **Resumo formatado para WhatsApp/Campfire** e um **Card Vertical PNG (1080×1920)** pronto para Stories.
- **Simulador de Reides v2 (`/pt/raids`, `/en/raids`):** Layout dividido de 12 colunas no desktop com veredito ao vivo *sticky* acima da dobra, matemática calibrada de `eDPS`/`DPS`/`TDO`/`TTW` (validada contra referências da comunidade), simulador discreto **Monte Carlo** em Web Worker, suporte a **Nível 1–51** (fita de Melhor Companheiro) e **Nível 53 (Mega Nível 4)**, Poder de Grupo, protocolos de Reide Sombrosa e Super Mega, modal flutuante **Quick Pokédex** em qualquer avatar, Planejador de Lobby compartilhável (`#l=`) e importação local de CSV do Poke Genie.
- **Top Counters (Web Worker):** Ranqueamento fora da *main thread* com os 18 ícones circulares oficiais de tipagem do Pokémon GO, barras segmentadas de energia (`EnergyBarIndicator`) nos Ataques Carregados e barras proporcionais (`% do melhor`).
- **Pokédex Estática, Eventos & Max Lab (`/pt/dex`, `/pt/events`, `/pt/max`, `/pt/moves`, `/pt/types`):** Mais de 3.500 páginas estáticas pré-renderizadas (`0 KB` de JSON de jogo no cliente), grid da Pokédex agrupado por espécie base com selo `+N formas`, árvores evolutivas/Mega conectadas, quadro de eventos com banners e categorias do LeekDuck e estúdio de dano para Batalhas Max.
- **Ferramentas (`/pt/tools`):** Rank PvP nas 4.096 combinações de IV (Grande, Ultra e Mestra), Planejador de ROI de Poeira Estelar/Doce GG/MT de Elite, Gerador de Strings de Busca oficiais `pt-BR`/`en`, Calculadora de Custo de Nível e leitor local **IV Vision (Beta)** via Canvas.

<p align="center"><img src="docs/images/counters.webp" alt="Ranking de Top Counters contra Giratina (Origem)" width="70%"> <img src="docs/images/mobile.webp" alt="O simulador no celular" width="24%"></p>

## Arquitetura e Qualidade

Monorepo `pnpm` *static-first* hospedado gratuitamente no **Cloudflare Pages** (`apps/web` com Astro 6 + React 19 Islands + Tailwind CSS 4; pacotes `@raid-lab/{data,engine,i18n,ui}` com grafo acíclico validado mecanicamente por `scripts/check-architecture.mjs`), TypeScript 7 (`strict`), `oxlint --deny-warnings`, Prettier, Vitest com piso de `>= 95%` de cobertura no motor/estado (`216` testes), ETL diário *Write-Audit-Publish* (`364` ataques, `1.754` Pokémon), gate de CSP estrito e E2E com Playwright + `@axe-core/playwright` (zero violações WCAG 2.2 AA).

## Como Rodar Localmente

Requer **Node.js 22+** (`.node-version`) e **pnpm 10+** (`corepack enable`).

```bash
pnpm install --frozen-lockfile
pnpm run dev      # http://localhost:4321
```

Antes de abrir um PR, execute `pnpm run check` e `pnpm run test:e2e`. A lista completa de scripts e documentação técnica está no [README em inglês](README.md#canonical-cli-scripts), em [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md) e [docs/PROJECT.md](docs/PROJECT.md).

## Limitações Conhecidas e Feedback

PS e CPM dos chefes de reide e a taxa de recarga do Poder de Grupo não constam no Game Master público e usam estimativas medidas pela comunidade documentadas em [docs/dps-model.md](docs/dps-model.md) — use os tempos como referência comparativa entre counters.

Reporte divergências ou envie sugestões em [GitHub Issues](https://github.com/hiagoyanes/raid-lab/issues/new/choose). Por privacidade, **nunca** anexe exportações CSV pessoais completas do Poke Genie nem tokens em issues públicas; compartilhe apenas o link `#s=` da simulação.

## Autor e Licença

Criado por Hiago Yanes ([@hiagoyanes](https://github.com/hiagoyanes)) como projeto de estudo e portfólio. Código-fonte sob [Licença MIT](LICENSE); nomes, dados, ícones e artes de Pokémon e Pokémon GO pertencem à Niantic, Nintendo, Creatures, GAME FREAK e The Pokémon Company.
