# FOMO PROJECT | DJ PETROSKI — Pix Mercado Pago

## O que foi integrado
- Ao clicar em **Finalizar compra**, o site envia os dados do comprador ao backend.
- O backend cria o pagamento Pix no Mercado Pago.
- A página exibe QR Code, Pix copia e cola e botão para copiar.
- O comprador pode consultar o status do pagamento.
- O valor é calculado no servidor a partir dos setores permitidos: FRONT STAGE (R$ 60) e BACKSTAGE (R$ 160). O navegador não escolhe livremente o preço.
- O Access Token fica somente no servidor.

## Rodar localmente
1. Instale Node.js 18 ou superior.
2. Na pasta do projeto, execute `npm install`.
3. Copie `.env.example` para `.env`.
4. Coloque seu Access Token de teste em `MP_ACCESS_TOKEN`.
5. Execute `npm start`.
6. Abra `http://localhost:3000`.

## Credenciais e publicação
- Comece com credenciais de teste do Mercado Pago.
- Para receber pagamentos reais, configure o Access Token de produção no ambiente seguro do servidor (nunca no HTML, JavaScript do navegador ou repositório).
- Publique o projeto em um host que execute Node.js e configure `MP_ACCESS_TOKEN` nas variáveis de ambiente.
- O endereço do site precisa usar HTTPS em produção.
- Configure uma URL pública de webhook em `MP_NOTIFICATION_URL` e implemente/valide notificações antes de usar a aprovação do pagamento para liberar ingressos automaticamente.
- O botão de consulta de status já consulta o endpoint do Mercado Pago; ele não substitui um webhook para conciliação e automação confiáveis.

## Importante
Este pacote integra a criação de pagamentos Pix e a exibição do QR Code/copia e cola. Ele ainda não emite nem envia ingressos automaticamente, não grava pedidos em banco de dados e não implementa webhook com validação de assinatura. Antes de vender ao público, adicione persistência de pedidos, webhook validado, política de expiração/duplicidade e fluxo de entrega do ingresso.


## Publicar na Vercel

Este pacote inclui uma função serverless em `api/[...path].js` para atender as rotas `/api/*` na Vercel. O `index.html` e a pasta `assets/` ficam na raiz e são servidos como arquivos estáticos.

1. Envie esta pasta para um repositório GitHub.
2. Na Vercel, clique em **Add New → Project** e importe o repositório.
3. Deixe **Framework Preset: Other**, **Build Command** vazio e **Output Directory** vazio (raiz do projeto).
4. Em **Project → Settings → Environment Variables**, crie `MP_ACCESS_TOKEN` com seu Access Token do Mercado Pago. Use primeiro credenciais de teste.
5. Faça **Redeploy** depois de salvar a variável.
6. Teste o checkout no domínio HTTPS gerado pela Vercel.

Não configure `MP_NOTIFICATION_URL` ainda: este pacote não possui webhook validado. A consulta de status do pagamento funciona, mas a liberação automática/entrega dos ingressos exige persistência e webhook com validação de assinatura antes de vender ao público.
