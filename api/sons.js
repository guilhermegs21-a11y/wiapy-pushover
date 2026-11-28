// Diagnóstico: lista os sons que o Pushover aceita nesta conta (nomes dos sons personalizados).
export default async function handler(req, res) {
  if (!process.env.LOWIFY_SECRET || req.query.k !== process.env.LOWIFY_SECRET) return res.status(401).send('unauthorized');
  const r = await fetch('https://api.pushover.net/1/sounds.json?token=' + process.env.PUSHOVER_TOKEN);
  return res.status(200).send(await r.text());
}
