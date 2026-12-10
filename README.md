# Fluxo CAD — Landing Page Empresarial (3D Interativo + Telas Reais)

Landing page oficial do **Fluxo CAD** (Fase Beta Aberta), desenvolvida pela **VEXX Web**, com exemplos interativos em WebGL 3D (Three.js), capturas reais do sistema funcionando (modos Dia Clássico e Noturno CAD), simulador do **Fluxo AI**, calculadora de retorno operacional, planos e integração direta com WhatsApp e Instagram.

## Destaques Técnicos

- **Viewport 3D Interativo no Hero (Three.js + PBR Studio Lighting):** Coroa anatômica sobre pilar Ti-Base e implante helicoidal com alternância de materiais (`Zircônia`, `E-max`, `Malha STL`, `Mapa Oclusal`), escala VITA e slider de Vista Explodida.
- **Laboratório CAD 3D Interativo:**
  1. **Odontograma FDI 3D Clicável:** Clique diretamente nos 16 dentes da arcada superior 3D com cálculo de orçamento e tempo CAD em tempo real.
  2. **Bloco Zircônia 98mm & Fresagem 5 Eixos:** Simulação CAM com 4 coroas aninhadas, sprues e spindle 5 eixos animado.
  3. **Inspeção de Camadas Protéticas:** Controle individual de visibilidade das camadas e presets de câmera.
- **Capturas Reais do Fluxo CAD em Produção (Beta):** 8 módulos reais (Dashboard, Kanban 5 etapas, Fechamento com QR Code PIX, Fluxo AI, Odontograma FDI, Analytics/Meta, Equipe & DRE e Agenda) com alternância real de tema e ampliação em tela cheia.
- **Pronto para Deploy no Render:** Inclui `render.yaml` configurado com Static Site, cache de assets e rewrite SPA.

## Desenvolvimento Local

```bash
npm install
npm run dev
```

## Build de Produção

```bash
npm run build
```

## Deploy no Render (Static Site)

| Campo no Render | Valor |
| :--- | :--- |
| **Service Type** | Static Site |
| **Branch** | `main` |
| **Root Directory** | *(deixe em branco)* |
| **Build Command** | `npm ci && npm run build` |
| **Publish Directory** | `dist` |
| **Rewrite Rule (SPA)** | Source `/*` → Destination `/index.html` (Action: `Rewrite`) |

## Contato Oficial

- **Telefone / WhatsApp:** `+55 21 98020-2308`
- **Instagram:** [@vexx_web](https://www.instagram.com/vexx_web)
