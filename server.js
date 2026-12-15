// Página de vendas do Candian Pro. Servidor estático simples, sem dependências.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const RAIZ = path.join(__dirname, 'public');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4' };
const pagina = fs.readFileSync(path.join(RAIZ, 'index.html')), paginaGz = zlib.gzipSync(pagina);
http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  const host = String(req.headers.host || '').toLowerCase();
  if (host.startsWith('www.')) { res.writeHead(301, { Location: 'https://' + host.slice(4) + req.url }); return res.end(); }
  let rota; try { rota = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  if (rota === '/saude') { res.writeHead(200); return res.end('ok'); }
  if (rota === '/') {
    const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    res.writeHead(200, { 'Content-Type': TIPOS['.html'], 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding', 'X-Content-Type-Options': 'nosniff', ...(gz ? { 'Content-Encoding': 'gzip' } : {}) });
    return res.end(req.method === 'HEAD' ? undefined : gz ? paginaGz : pagina);
  }
  const arq = path.normalize(path.join(RAIZ, rota)), tipo = TIPOS[path.extname(arq)];
  if (!arq.startsWith(RAIZ + path.sep) || !tipo) { res.writeHead(302, { Location: '/' }); return res.end(); }
  fs.stat(arq, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404); return res.end(); }
    const h = { 'Content-Type': tipo, 'Cache-Control': 'public, max-age=86400', 'Accept-Ranges': 'bytes' };
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    let ini = 0, fim = st.size - 1, cod = 200;
    if (m && (m[1] || m[2])) {
      ini = m[1] ? +m[1] : Math.max(0, st.size - +m[2]); if (m[1] && m[2]) fim = Math.min(+m[2], fim);
      if (ini > fim) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      cod = 206; h['Content-Range'] = `bytes ${ini}-${fim}/${st.size}`;
    }
    h['Content-Length'] = fim - ini + 1; res.writeHead(cod, h);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(arq, { start: ini, end: fim }).on('error', () => res.destroy()).pipe(res);
  });
}).listen(process.env.PORT || 3000, () => console.log('[Candian Pro] página de vendas no ar'));
