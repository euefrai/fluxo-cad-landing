# Fluxo CAD — Landing Page + Central na Nuvem (Render)

Landing page oficial + **Central na Nuvem unificada** do **Fluxo CAD** (desenvolvida pela **VEXX Web**), hospedada em um único serviço Node.js no **Render**.

Além da landing page 3D interativa (Three.js), o mesmo servidor opera em tempo real:
- **Licenciamento Vitalício e Acessos Momentâneos** com trava de máquina (Hardware Fingerprint) e assinatura Ed25519;
- **Checkout PIX ao vivo** com QR Code + liberação do código único `FCAD-XXXX-XXXX-XXXX` na tela do cliente assim que o Admin aprova;
- **Portal Multi-Admin Oculto** (7 cliques no logo `F` do rodapé, atalho `Ctrl+Shift+Alt+A` ou `?admin=1`) sincronizado em tempo real para qualquer administrador logado;
- **Central OTA na Nuvem** via SSE push instantâneo para disparar o botão flutuante **Atualizar** em todos os computadores clientes (compatível com pacotes `.bundle.gz` no GitHub Releases / R2 ou upload direto);
- **Webhooks de Pagamento Automático** prontos para ativar (`/api/webhook/mercadopago`, `/api/webhook/asaas`, `/api/webhook/kiwify`, `/api/webhook/payment`).

## Desenvolvimento Local

```bash
npm install
npm run build
npm start
```
Acesse `http://localhost:5180` (ou rode `npm run dev` em paralelo ao `npm run dev:server`).

## Deploy no Render (Web Service Node.js)

O arquivo `render.yaml` já está configurado como **Web Service** (`runtime: node`).
> Se você já tinha o site no Render como **Static Site**, crie um novo **Web Service** apontando para este repositório (ou aplique o Blueprint `render.yaml`) para ativar a API da Central na Nuvem na mesma URL.

| Campo no Render | Valor |
| :--- | :--- |
| **Service Type** | Web Service (`Node`) |
| **Branch** | `main` |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm start` |
| **Health Check Path** | `/api/health` |

### Variáveis de Ambiente no Render (Environment)

| Variável | Obrigatória? | Descrição |
| :--- | :---: | :--- |
| `DATABASE_URL` | **Sim (produção)** | String PostgreSQL gratuita do **Neon** ou **Supabase** (garante que usuários, códigos e OTA nunca se percam ao reiniciar o Render) |
| `ADMIN_MASTER_PASSWORD` | Recomendada | Senha inicial do Super Admin `admin` (se omitida, usa `admin123` até você trocar no painel) |
| `WEBHOOK_SECRET` | Opcional (futuro) | Segredo para ativar emissão automática de licenças via Mercado Pago / Asaas / Kiwify |
| `CLOUD_PUBLIC_URL` | Opcional | URL pública final do serviço no Render (ex.: `https://fluxo-cad.onrender.com`) |

## Como Acessar o Painel Admin Oculto na Nuvem

1. Na Landing Page, clique **7 vezes seguidas no ícone `F`** no rodapé (ou pressione `Ctrl + Shift + Alt + A`, ou abra `https://sua-url/?admin=1`).
2. Entre com seu usuário (`admin`) e senha.
3. Na aba **Admins**, você pode criar logins individuais para sócios/equipe — qualquer alteração feita por qualquer administrador sincroniza na hora.

## Contato Oficial

- **Telefone / WhatsApp:** `+55 21 98020-2308`
- **Instagram:** [@vexx_web](https://www.instagram.com/vexx_web)
