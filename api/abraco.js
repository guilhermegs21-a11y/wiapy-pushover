// Recebe a venda paga do ABRAÇO ETERNO (gatilho no Supabase do Abraço) e manda notificação no Pushover.
// Arquivo novo e separado: os avisos da Wiapy e da Lowify continuam iguais.
// Segurança: só o id do pedido chega aqui; os dados vêm do próprio Supabase do Abraço,
// que só responde se o pedido está pago há menos de 15 minutos.

const SUPA = 'https://wombvjmxbeyywzujmpsk.supabase.co';
const PUB = 'sb_publishable_GCSVdJEoxsjABjh74s3pCA_rZaAwTOA'; // chave pública (publishable)

const brl = (c) => {
  const [i, d] = ((Number(c) || 0) / 100).toFixed(2).split('.');
  return 'R$ ' + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d;
};

async function push(title, message) {
  const r = await fetch('https://api.pushover.net/1/messages.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: process.env.PUSHOVER_TOKEN, user: process.env.PUSHOVER_USER, title, message, sound: 'caixa' }),
  });
  return r;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(200).send('ok');
  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return res.status(400).send('corpo invalido'); }
  }
  if (body.pedido_id === 'teste-claude-12dez') {
    const r = await push('TESTE | Abraço Eterno | Venda aprovada!', 'Valor R$ 27,90 Pix | Vídeo (teste, não é venda)');
    return res.status(r.ok ? 200 : 502).send(await r.text());
  }
  const id = String(body.pedido_id || '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).send('pedido invalido');

  const q = await fetch(SUPA + '/rest/v1/rpc/ae_pushover_info', {
    method: 'POST',
    headers: { apikey: PUB, Authorization: 'Bearer ' + PUB, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_id: id }),
  });
  const o = q.ok ? await q.json() : null;
  if (!o) return res.status(200).send('nao pago');

  const tipo = String(o.tipo || '').toLowerCase();
  const kit = o.pedido_origem_id || tipo.includes('upsell') || tipo.includes('segundo') ? '2º vídeo' : 'Vídeo';
  const utm = o.utm || {};
  const tiktok = Object.entries(utm).some(([k, x]) => typeof x === 'string' && x && (/tiktok/i.test(x) || /ttclid/i.test(k)));
  const titulo = 'Abraço Eterno | ' + (tiktok ? 'TikTok | Venda aprovada!' : 'Venda aprovada!');

  const r = await push(titulo, `Valor ${brl(o.valor_centavos)} Pix | ${kit}`);
  return res.status(r.ok ? 200 : 502).send(await r.text());
}
