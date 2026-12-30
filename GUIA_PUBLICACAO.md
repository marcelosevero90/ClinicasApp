# Guia de Publicação — ClínicaVende (`clinicavende.fmssistemas.com.br`)

Este guia resume o que já está configurado e os passos finais (ex.: apontar o DNS) para deixar o **ClínicaVende** 100% no ar.

## 1. Infraestrutura já provisionada
- **Repositório GitHub:** `https://github.com/marcelosevero90/ClinicasApp.git`
- **Projeto Vercel:** `clinicavende` (mesmo time do Selo NFS)
- **Banco de Dados:** PostgreSQL Neon compartilhado com o Selo NFS, **100% isolado no schema `clinicas`** (`clinicas.*`), sem tocar nas tabelas `public.*` do Selo NFS.
- **Pagamentos:** Mercado Pago (Pix Transparente, Checkout Pro e Webhook dedicado `/api/billing/webhook` via `notification_url` por pagamento, sem conflitar com o Selo NFS).
- **IA:** DeepSeek (`deepseek-chat`) com chave configurada na Vercel e editável no painel `/admin`, além de ditado por voz nativo do navegador.
- **Robô WhatsApp local:** pasta `whatsapp-bot/` rodando na porta **4546** (sem conflito com a porta `4545` do Selo NFS).

## 2. Apontar o DNS (`clinicavende.fmssistemas.com.br`)
No painel onde gerencia o DNS de `fmssistemas.com.br` (Registro.br ou Cloudflare), crie o registro:
- **Tipo:** `CNAME`
- **Nome / Host:** `clinicavende`
- **Valor / Destino:** o endereço exibido pela Vercel (normalmente `cname.vercel-dns.com`)

Assim que propagar (5 a 30 min), a Vercel emite o certificado HTTPS automaticamente.

## 3. Ligar o Robô WhatsApp (Opcional — para envio automático)
1. Abra `whatsapp-bot/iniciar.bat`.
2. Acesse `http://localhost:4546` e escaneie o QR Code com o WhatsApp Business dedicado.
3. O status no painel `/admin` mudará automaticamente para **Conectado**.

## 4. Como rodar localmente em desenvolvimento
```powershell
npm run dev
```
Acesse `http://localhost:3020`.
- Sem `DATABASE_URL` no `.env.local`, o sistema usa **PGlite** embutido em `.local-pgdata` (já criando o schema `clinicas`).
- Demonstração interativa pública para prospectar clínicas pelo WhatsApp: `/demo`.
