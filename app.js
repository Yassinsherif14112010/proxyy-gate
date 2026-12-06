const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

let next;
try {
  next = require('next');
} catch (err) {
  console.error(
    'Dependencies are not installed yet (missing "next" in node_modules). Run "npm install" and "npm run build" first.'
  );
  throw err;
}

const port = parseInt(process.env.PORT || '3000', 10);
const host = process.env.HOST ? process.env.HOST.trim() : '';
const hasProductionBuild = fs.existsSync(path.join(__dirname, '.next', 'BUILD_ID'));
const dev = process.env.NODE_ENV === 'development' || !hasProductionBuild;

const app = next({ dev, dir: __dirname });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = http.createServer((req, res) => {
      // Preserve forwarded host/protocol headers when served behind Passenger or IPv4 tunnels
      if (!req.headers['x-forwarded-host'] && req.headers.host) {
        req.headers['x-forwarded-host'] = req.headers.host;
      }
      if (!req.headers['x-forwarded-proto']) {
        req.headers['x-forwarded-proto'] = req.socket.encrypted ? 'https' : 'http';
      }
      handle(req, res);
    });

    const onReady = () => {
      const bindLabel = host ? `${host}:${port}` : `port ${port}`;
      console.log(
        `Masar Web Proxy ready on ${bindLabel} (mode: ${dev ? 'development' : 'production'})`
      );
    };

    // Leaving host unspecified by default lets Phusion Passenger intercept listen() cleanly,
    // while setting HOST=0.0.0.0 binds explicitly for standalone VPS or IPv4 tunnels.
    if (host) {
      server.listen(port, host, onReady);
    } else {
      server.listen(port, onReady);
    }
  })
  .catch((err) => {
    console.error('Failed to start Masar Web Proxy:', err);
    process.exit(1);
  });
