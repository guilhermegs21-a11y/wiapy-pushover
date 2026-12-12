// Recebe a venda paga do ABRAÇO ETERNO (gatilho no Supabase do Abraço) e manda notificação no Pushover.
// Arquivo novo e separado: os avisos da Wiapy e da Lowify continuam iguais.

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(200).send('ok');
  if (!process.env.ABRACO_SECRET || req.query.k !== process.env.ABRACO_SECRET) return res.status(401).send('unauthorized');

  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return res.status(400).send('corpo invalido'); }
  }
  if (body.event !== 'paid') return res.status(200).send('ignorado');

  const o = body.order || {};
  const v = (Number(o.valor_centavos) || 0) / 100;
  const [int, dec] = v.toFixed(2).split('.');
  const valor = 'R$ ' + int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
  const tipo = String(o.tipo || '').toLowerCase();
  const kit = tipo.includes('upsell') || tipo.includes('segundo') || o.pedido_origem_id ? '2º vídeo' : 'Vídeo';

  const utm = body.utm || {};
  const tiktok = Object.entries(utm).some(([k, x]) => typeof x === 'string' && x && (/tiktok/i.test(x) || /ttclid/i.test(k)));

  const titulo = (body.teste ? 'TESTE | ' : '') + 'Abraço Eterno | ' + (tiktok ? 'TikTok | Venda aprovada!' : 'Venda aprovada!');

  const r = await fetch('https://api.pushover.net/1/messages.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: process.env.PUSHOVER_TOKEN,
      user: process.env.PUSHOVER_USER,
      title: titulo,
      message: `Valor ${valor} Pix | ${kit}`,
      sound: 'caixa',
    }),
  });
  return res.status(r.ok ? 200 : 502).send(await r.text());
}
