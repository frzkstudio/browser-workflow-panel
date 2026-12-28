const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const { after, before, test } = require('node:test');
const { chromium } = require('playwright');
const { startLab } = require('../server');

const artifacts = join(__dirname, '..', 'artifacts');
let browser;

before(async () => {
  await mkdir(artifacts, { recursive: true });
  const executablePath = process.env.CHECKOUT_BROWSER_PATH;
  browser = await chromium.launch(executablePath ? { executablePath } : {});
});
after(async () => { await browser?.close(); });

async function fixture(t, options) {
  const lab = await startLab(options);
  t.after(() => lab.close());
  const open = async (viewport = { width: 980, height: 570 }) => {
    const context = await browser.newContext({ viewport });
    t.after(() => context.close());
    await context.route('**/*', route => new URL(route.request().url()).origin === lab.url
      ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto(lab.url);
    await page.getByRole('button', { name: 'Konfirmasi reservasi' }).waitFor();
    return page;
  };
  return { lab, open };
}

const confirm = (page) => page.getByRole('button', { name: 'Konfirmasi reservasi' }).click();
const message = (page, text) => page.getByRole('status').getByText(text, { exact: true }).waitFor();
const receipt = (page) => page.getByRole('heading', { name: 'Reservasi berhasil' }).waitFor();
const shot = async (page, name) => page.locator('main').screenshot({ path: join(artifacts, `${name}.png`) });

test('promo 20% diterapkan dan bukti cocok dengan total yang ditampilkan', async (t) => {
  const { lab, open } = await fixture(t);
  const page = await open();
  await page.getByRole('checkbox', { name: /Pakai promo/ }).check();
  assert.equal(await page.locator('#discount').textContent(), 'Rp50.000');
  assert.equal(await page.locator('#total').textContent(), 'Rp200.000');
  await shot(page, 'promo');
  await confirm(page);
  await receipt(page);
  assert.equal(await page.locator('#receipt-total').textContent(), 'Rp200.000');
  assert.deepEqual(lab.state(), { stock: 2, orders: 1 });
  await shot(page, 'receipt');
});

test('promo kedaluwarsa mengembalikan harga awal dan meminta konfirmasi baru', async (t) => {
  const { lab, open } = await fixture(t);
  const page = await open();
  await page.getByRole('checkbox', { name: /Pakai promo/ }).check();
  lab.expirePromotion();
  await confirm(page);
  await message(page, 'Promo sudah tidak berlaku. Tinjau kembali total sebelum mengonfirmasi.');
  assert.equal(await page.locator('#total').textContent(), 'Rp250.000');
  assert.deepEqual(lab.state(), { stock: 3, orders: 0 });
  await shot(page, 'expired');
  await confirm(page);
  await receipt(page);
  assert.equal(await page.locator('#receipt-total').textContent(), 'Rp250.000');
  assert.deepEqual(lab.state(), { stock: 2, orders: 1 });
});

test('konfirmasi putus setelah reservasi lalu dipulihkan tanpa pesanan ganda', async (t) => {
  const { lab, open } = await fixture(t, { stock: 1, interruptConfirmation: true });
  const page = await open();
  await confirm(page);
  await message(page, 'Konfirmasi tertunda. Coba lagi untuk melihat hasil reservasi.');
  assert.deepEqual(lab.state(), { stock: 0, orders: 1 });
  await shot(page, 'interrupted');
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await receipt(page);
  assert.equal(await page.locator('#reference').textContent(), 'LAB-0001');
  assert.deepEqual(lab.state(), { stock: 0, orders: 1 });
  await shot(page, 'recovered');
});

test('dua pembeli mencoba stok terakhir dan tepat satu reservasi dibuat', async (t) => {
  const { lab, open } = await fixture(t, { stock: 1 });
  const pages = await Promise.all([open(), open()]);
  await Promise.all(pages.map(confirm));
  const results = await Promise.all(pages.map(async (page) => {
    await page.getByText(/^(Reservasi berhasil|Tiket habis\. Reservasi tidak dibuat\.)$/).filter({ visible: true }).waitFor();
    return (await page.locator('#receipt').isVisible()) ? 'confirmed' : 'sold-out';
  }));
  assert.deepEqual([...results].sort(), ['confirmed', 'sold-out']);
  assert.deepEqual(lab.state(), { stock: 0, orders: 1 });
  await shot(pages[results.indexOf('sold-out')], 'sold-out');
});

test('tampilan ponsel menahan reservasi saat stok sudah habis', async (t) => {
  const { lab, open } = await fixture(t, { stock: 0 });
  const page = await open({ width: 390, height: 844 });
  await message(page, 'Tiket habis.');
  assert.ok(await page.getByRole('button', { name: 'Konfirmasi reservasi' }).isDisabled());
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.deepEqual(lab.state(), { stock: 0, orders: 0 });
});
