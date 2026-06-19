exports.handler = async (event) => {
  const apiKey = event.headers['x-api-key'] || '';
  if (!apiKey) return { statusCode: 400, body: JSON.stringify({ error: 'Missing API key' }) };

  const url = 'https://api.football-data.org/v4/competitions/WC/matches?status=FINISHED';
  try {
    const res = await fetch(url, { headers: { 'X-Auth-Token': apiKey } });
    const data = await res.text();
    return {
      statusCode: res.status,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: data
    };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
  }
};
