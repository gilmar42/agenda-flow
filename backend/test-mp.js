const { MercadoPagoConfig, PreApproval } = require('mercadopago');

const client = new MercadoPagoConfig({ accessToken: 'APP_USR-6122225729215076-121220-a5866259f3603394f9ff8b4e0a70a9d2-194511733' });
const preApproval = new PreApproval(client);

const payload = {
  back_url: 'https://agenda-flow.online/dashboard/planos?checkout=success',
  notification_url: 'https://agenda-flow.online/api/billing/webhook',
  reason: 'Agenda Inteligente - Plano Mensal',
  external_reference: 'workspace-123',
  auto_recurring: {
    frequency: 1,
    frequency_type: 'months',
    transaction_amount: 50,
    currency_id: 'BRL',
    free_trial: {
      frequency: 5,
      frequency_type: 'days'
    }
  },
  payer_email: 'test@example.com',
  status: 'pending'
};

preApproval.create({ body: payload })
  .then(res => console.log('Success:', res.id))
  .catch(err => {
    console.error('Error status:', err.status);
    console.error('Error response:', JSON.stringify(err.response || err, null, 2));
  });
