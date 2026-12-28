const http = require('node:http');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const PRICE = 250_000;
const PROMO = 'STUDIO20';
const HOST = '127.0.0.1';
const assets = new Map([
  ['/', ['text/html; charset=utf-8', 'index.html']],
  ['/checkout.js', ['text/javascript; charset=utf-8', 'checkout.js']],
  ['/styles.css', ['text/css; charset=utf-8', 'styles.css']],
].map(([url, [type, file]]) => [url, [type, readFileSync(join(__dirname, 'web', file))]]));

function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

async function readOrder(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 2048) throw new Error('Request too large');
  }
  return JSON.parse(body);
}

async function startLab({ port = 0, stock: initialStock = 3, interruptConfirmation = false } = {}) {
  let stock = initialStock;
  let promoActive = true;
  let interrupted = false;
  const orders = new Map();

  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, `http://${HOST}`);
    const asset = assets.get(url.pathname);
    if (request.method === 'GET' && asset) {
      const [type, body] = asset;
      response.writeHead(200, { 'Content-Type': type });
      return response.end(body);
    }
    if (request.method === 'GET' && url.pathname === '/api/event') {
      return json(response, 200, { stock, price: PRICE, promo: PROMO, discountRate: 20 });
    }
    if (request.method !== 'POST' || url.pathname !== '/api/reservations') {
      return json(response, 404, { error: 'not_found' });
    }

    let input;
    try {
      input = await readOrder(request);
    } catch {
      return json(response, 400, { error: 'bad_input' });
    }
    if (!input || typeof input !== 'object') return json(response, 400, { error: 'bad_input' });
    const { requestId, coupon } = input;
    if (typeof requestId !== 'string' || !/^[a-f0-9-]{36}$/.test(requestId) || typeof coupon !== 'string') {
      return json(response, 400, { error: 'bad_input' });
    }
    const previous = orders.get(requestId);
    if (previous) {
      if (previous.coupon !== coupon) return json(response, 409, { error: 'request_changed' });
      return json(response, 200, { ...previous, stock });
    }
    if (!stock) return json(response, 409, { error: 'sold_out' });
    if (coupon && coupon !== PROMO) return json(response, 422, { error: 'invalid_coupon' });
    if (coupon && !promoActive) return json(response, 422, { error: 'promo_ended' });

    // Inventory and order state change together, before any response goes out.
    const discount = coupon ? PRICE / 5 : 0;
    const order = { reference: `LAB-${String(orders.size + 1).padStart(4, '0')}`,
      coupon, total: PRICE - discount, discount };
    stock -= 1;
    orders.set(requestId, order);
    if (interruptConfirmation && !interrupted) {
      interrupted = true;
      return json(response, 503, { error: 'confirmation_unavailable' });
    }
    return json(response, 201, { ...order, stock });
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, HOST, resolve);
  });
  return {
    url: `http://${HOST}:${server.address().port}`,
    expirePromotion() { promoActive = false; },
    state() { return { stock, orders: orders.size }; },
    close() { return new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); },
  };
}

module.exports = { startLab };

if (require.main === module) {
  startLab({ port: 4173 }).then(lab => console.log(`Checkout lab: ${lab.url}`)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
