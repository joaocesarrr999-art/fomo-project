import 'dotenv/config';
import express from 'express';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const PORT = process.env.PORT || 3000;
const ACCESS_TOKEN = process.env.MP_ACCESS_TOKEN;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: '20kb' }));
app.use(express.static(__dirname));

const TICKETS = {
  'FRONT STAGE': 60,
  'BACKSTAGE': 160
};

function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

app.post('/api/create-pix', async (req, res) => {
  try {
    if (!ACCESS_TOKEN) {
      return res.status(503).json({ error: 'Configure MP_ACCESS_TOKEN no servidor antes de receber pagamentos.' });
    }

    const { sector, quantity, name, email, cpf } = req.body || {};
    const unitPrice = TICKETS[sector];
    const qty = Number(quantity);
    const document = digits(cpf);
    const buyerName = String(name || '').trim();
    const buyerEmail = String(email || '').trim().toLowerCase();

    if (!unitPrice) return res.status(400).json({ error: 'Ingresso inválido.' });
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) {
      return res.status(400).json({ error: 'Quantidade inválida (máximo de 10 ingressos por compra).' });
    }
    if (buyerName.length < 3 || buyerName.length > 120) {
      return res.status(400).json({ error: 'Informe o nome completo.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
      return res.status(400).json({ error: 'E-mail inválido.' });
    }
    if (document.length !== 11) {
      return res.status(400).json({ error: 'CPF deve conter 11 números.' });
    }

    const [firstName, ...lastParts] = buyerName.split(/\s+/);
    const lastName = lastParts.join(' ') || firstName;
    const amount = Number((unitPrice * qty).toFixed(2));
    const idempotencyKey = randomUUID();

    const paymentBody = {
      transaction_amount: amount,
      description: `${qty} ingresso(s) ${sector} - FOMO PROJECT | DJ PETROSKI`,
      payment_method_id: 'pix',
      payer: {
        email: buyerEmail,
        first_name: firstName,
        last_name: lastName,
        identification: { type: 'CPF', number: document }
      },
      metadata: { event: 'FOMO PROJECT | DJ PETROSKI', sector, quantity: qty },
      date_of_expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString()
    };

    if (process.env.MP_NOTIFICATION_URL) {
      paymentBody.notification_url = process.env.MP_NOTIFICATION_URL;
    }

    const mpResponse = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': idempotencyKey
      },
      body: JSON.stringify(paymentBody)
    });

    const payment = await mpResponse.json();
    if (!mpResponse.ok) {
      console.error('Mercado Pago error:', payment);
      return res.status(502).json({
        error: payment.message || 'O Mercado Pago não conseguiu criar o pagamento. Verifique as credenciais e os dados do comprador.'
      });
    }

    const transaction = payment.point_of_interaction?.transaction_data;
    if (!transaction?.qr_code || !transaction?.qr_code_base64) {
      console.error('Unexpected Mercado Pago response:', payment);
      return res.status(502).json({ error: 'O Mercado Pago não retornou os dados do Pix.' });
    }

    return res.json({
      payment_id: String(payment.id),
      status: payment.status,
      qr_code: transaction.qr_code,
      qr_code_base64: transaction.qr_code_base64,
      ticket_url: transaction.ticket_url || null,
      amount
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erro interno ao gerar o Pix.' });
  }
});

app.get('/api/payment-status/:id', async (req, res) => {
  try {
    if (!ACCESS_TOKEN) return res.status(503).json({ error: 'Mercado Pago não configurado.' });
    if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: 'ID de pagamento inválido.' });

    const response = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(req.params.id)}`, {
      headers: { Authorization: `Bearer ${ACCESS_TOKEN}` }
    });
    const payment = await response.json();
    if (!response.ok) {
      return res.status(502).json({ error: payment.message || 'Não foi possível consultar o pagamento.' });
    }
    return res.json({ status: payment.status, status_detail: payment.status_detail });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erro interno ao consultar o pagamento.' });
  }
});

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`FOMO checkout rodando em http://localhost:${PORT}`);
  });
}

export default app;
