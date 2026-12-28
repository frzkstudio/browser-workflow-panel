const form = document.querySelector('#reservation');
const promo = form.elements.promo;
const button = form.querySelector('button');
const stockDisplay = document.querySelector('#stock');
const message = document.querySelector('#message');
const money = (amount) => `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;

let event;
let requestId = crypto.randomUUID();

function updateTotals() {
  const discount = promo.checked ? event.price * event.discountRate / 100 : 0;
  document.querySelector('#price').textContent = money(event.price);
  document.querySelector('#discount').textContent = money(discount);
  document.querySelector('#total').textContent = money(event.price - discount);
}

async function loadEvent() {
  const response = await fetch('/api/event');
  if (!response.ok) throw new Error('Event unavailable');
  event = await response.json();
  stockDisplay.textContent = `Stok: ${event.stock}`;
  updateTotals();
  button.disabled = !event.stock;
  promo.disabled = !event.stock;
  if (!event.stock) message.textContent = 'Tiket habis.';
}

promo.addEventListener('change', () => {
  requestId = crypto.randomUUID();
  updateTotals();
});

form.addEventListener('submit', async (eventSubmit) => {
  eventSubmit.preventDefault();
  button.disabled = true;
  promo.disabled = true;
  message.textContent = '';
  try {
    const response = await fetch('/api/reservations', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId, coupon: promo.checked ? event.promo : '' }),
    });
    const result = await response.json();
    if (response.ok) {
      stockDisplay.textContent = `Stok: ${result.stock}`;
      form.hidden = true;
      document.querySelector('#receipt').hidden = false;
      document.querySelector('#reference').textContent = result.reference;
      document.querySelector('#receipt-total').textContent = money(result.total);
      return;
    }
    if (result.error === 'sold_out') {
      stockDisplay.textContent = 'Stok: 0';
      message.textContent = 'Tiket habis. Reservasi tidak dibuat.';
      return;
    }
    if (result.error === 'promo_ended' || result.error === 'invalid_coupon') {
      promo.checked = false;
      promo.disabled = false;
      requestId = crypto.randomUUID();
      updateTotals();
      message.textContent = 'Promo sudah tidak berlaku. Tinjau kembali total sebelum mengonfirmasi.';
      button.disabled = false;
      return;
    }
  } catch {
    // Keep the request unchanged so that retry can recover an existing receipt.
  }
  message.textContent = 'Konfirmasi tertunda. Coba lagi untuk melihat hasil reservasi.';
  button.textContent = 'Coba lagi';
  button.disabled = false;
});

loadEvent().catch(() => { message.textContent = 'Data acara belum bisa dimuat. Muat ulang halaman.'; });
