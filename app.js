const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

let next;
try {
  next = require('next');
} catch (err) {
  console.error(
    'Dependencies are not installed yet (missing "next" in node_modules). Run "npm install" (or "yarn install") and "npm run build" first.'
  );
  throw err;
}

const port = parseInt(process.env.PORT || '3000', 10);
const hasProductionBuild = fs.existsSync(path.join(__dirname, '.next', 'BUILD_ID'));
const dev = process.env.NODE_ENV === 'development' || !hasProductionBuild;

const app = next({ dev, dir: __dirname });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = http.createServer((req, res) => {
      handle(req, res);
    });

    // Leaving host unspecified lets Phusion Passenger intercept listen() cleanly
    // while standard Node.js binds on all interfaces (0.0.0.0 / ::).
    server.listen(port, () => {
      console.log(
        `Masar Web Proxy ready on port ${port} (mode: ${dev ? 'development' : 'production'})`
      );
    });
  })
  .catch((err) => {
    console.error('Failed to start Masar Web Proxy:', err);
    process.exit(1);
  });
