// Only expose the public track link and display text. Spotify tokens stay here.
let accessToken, expires = 0;
module.exports = async (req, res) => {
  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } = process.env;
  res.setHeader('Cache-Control', 'public, max-age=15, s-maxage=30');
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !SPOTIFY_REFRESH_TOKEN) {
    return res.json({configured:false});
  }
  try {
    if (Date.now() >= expires) {
      const credentials = Buffer.from(SPOTIFY_CLIENT_ID + ':' + SPOTIFY_CLIENT_SECRET).toString('base64');
      const response = await fetch('https://accounts.spotify.com/api/token', {
        method:'POST', headers:{Authorization:'Basic ' + credentials},
        body:new URLSearchParams({grant_type:'refresh_token', refresh_token:SPOTIFY_REFRESH_TOKEN}),
        signal:AbortSignal.timeout(4000)
      });
      if (!response.ok) return res.json({});
      const token = await response.json();
      accessToken = token.access_token;
      expires = Date.now() + (token.expires_in - 60) * 1000;
    }
    const response = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
      headers:{Authorization:'Bearer ' + accessToken}, signal:AbortSignal.timeout(4000)
    });
    if (response.status === 401) expires = 0;
    if (response.status !== 200) return res.json({});
    const {is_playing, item} = await response.json();
    if (!is_playing || item?.type !== 'track' || !/^[a-zA-Z0-9]{22}$/.test(item.id)) return res.json({});
    return res.json({id:item.id, title:item.name, artist:item.artists.map(a=>a.name).join(', ')});
  } catch {
    return res.json({});
  }
};
