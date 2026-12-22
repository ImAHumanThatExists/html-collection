// Steam sign-in (OpenID 2.0) + trading card import for Steam Card Clash.
// Deploy on Vercel. Env vars: SESSION_SECRET (required), STEAM_API_KEY (optional, for display name).
const crypto = require('crypto');
const https = require('https');

const STEAM_OPENID = 'https://steamcommunity.com/openid/login';
const REALM = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000';
const RETURN_TO = `${REALM}/api/steam`;

function getSession(req) {
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/session=([^;]+)/);
  if (!match) return null;
  try {
    const [payload, sig] = match[1].split('.');
    const expected = crypto.createHmac('sha256', process.env.SESSION_SECRET || 'dev').update(payload).digest('hex');
    if (sig !== expected) return null;
    return JSON.parse(Buffer.from(payload, 'base64url').toString());
  } catch {
    return null;
  }
}

function setSession(res, data) {
  const payload = Buffer.from(JSON.stringify(data)).toString('base64url');
  const sig = crypto.createHmac('sha256', process.env.SESSION_SECRET || 'dev').update(payload).digest('hex');
  res.setHeader('Set-Cookie', `session=${payload}.${sig}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`);
}

function openidLoginUrl() {
  const params = new URLSearchParams({
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'checkid_setup',
    'openid.return_to': RETURN_TO,
    'openid.realm': REALM,
    'openid.identity': 'http://specs.openid.net/auth/2.0/identifier_select',
    'openid.claimed_id': 'http://specs.openid.net/auth/2.0/identifier_select',
  });
  return `${STEAM_OPENID}?${params}`;
}

function verifyOpenid(query) {
  return new Promise((resolve, reject) => {
    const params = new URLSearchParams({ ...query, 'openid.mode': 'check_authentication' });
    const req = https.request(STEAM_OPENID, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => resolve(body.includes('is_valid:true')));
    });
    req.on('error', reject);
    req.write(params.toString());
    req.end();
  });
}

function extractSteamId(claimedId) {
  const m = claimedId && claimedId.match(/\/id\/(\d+)$/);
  return m ? m[1] : null;
}

async function fetchPlayerSummary(steamId) {
  if (!process.env.STEAM_API_KEY) return { personaname: `Player ${steamId.slice(-4)}` };
  return new Promise((resolve) => {
    const url = `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${process.env.STEAM_API_KEY}&steamids=${steamId}`;
    https.get(url, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        try {
          const players = JSON.parse(body).response.players;
          resolve(players[0] || { personaname: `Player ${steamId.slice(-4)}` });
        } catch {
          resolve({ personaname: `Player ${steamId.slice(-4)}` });
        }
      });
    }).on('error', () => resolve({ personaname: `Player ${steamId.slice(-4)}` }));
  });
}

module.exports = async (req, res) => {
  if (req.method === 'GET' && !req.query['openid.mode']) {
    // Start login
    res.writeHead(302, { Location: openidLoginUrl() });
    res.end();
    return;
  }

  if (req.query['openid.mode'] === 'id_res') {
    const valid = await verifyOpenid(req.query);
    if (!valid) {
      res.statusCode = 400;
      res.end('Invalid OpenID response');
      return;
    }
    const steamId = extractSteamId(req.query['openid.claimed_id']);
    if (!steamId) {
      res.statusCode = 400;
      res.end('Could not extract Steam ID');
      return;
    }
    const summary = await fetchPlayerSummary(steamId);
    setSession(res, { steamId, name: summary.personaname, avatar: summary.avatarfull || summary.avatar });
    res.writeHead(302, { Location: '/' });
    res.end();
    return;
  }

  // Check session
  const session = getSession(req);
  if (session) {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(session));
  } else {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Not logged in' }));
  }
};
