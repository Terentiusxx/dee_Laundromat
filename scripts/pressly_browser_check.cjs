const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:3000';

(async () => {
  const dir = path.resolve('.test-artifacts');
  fs.mkdirSync(dir, { recursive: true });
  const browser = spawn(
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=9229',
      '--user-data-dir=' + path.join(dir, 'chrome-profile-verify'),
      'about:blank',
    ],
    { windowsHide: true, stdio: 'ignore' }
  );
  let ws;
  try {
    let tabs;
    for (let i = 0; i < 30; i++) {
      try {
        tabs = await (await fetch('http://127.0.0.1:9229/json/list')).json();
        break;
      } catch {
        await delay(300);
      }
    }
    assert(tabs, 'Chrome debugger unavailable');
    ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await new Promise((r, j) => {
      ws.onopen = r;
      ws.onerror = j;
    });
    let id = 0;
    const pending = new Map();
    const errors = [];
    ws.onmessage = (event) => {
      const d = JSON.parse(event.data);
      if (d.id) {
        const p = pending.get(d.id);
        pending.delete(d.id);
        if (d.error) p.reject(Error(JSON.stringify(d.error)));
        else p.resolve(d.result);
      }
      if (d.method === 'Runtime.exceptionThrown') {
        errors.push(d.params.exceptionDetails.text);
      }
    };
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const n = ++id;
        pending.set(n, { resolve, reject });
        ws.send(JSON.stringify({ id: n, method, params }));
      });
    await send('Page.enable');
    await send('Runtime.enable');
    const evaluate = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
      return r.result.value;
    };
    const visit = async (route) => {
      await send('Page.navigate', { url: BASE_URL + route });
      await delay(900);
      return evaluate('document.body.innerText');
    };
    const shot = async (name) => {
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(r.data, 'base64'));
    };

    // 1. Public routes at 1440px and 390px
    for (const width of [1440, 390]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 500 });
      for (const route of [
        '/', '/services', '/contact', '/locations', '/about', '/faq',
        '/how-it-works', '/corporate', '/privacy', '/terms', '/login', '/register', '/forgot-password',
      ]) {
        const text = await visit(route);
        assert(!/Dee[']s|Ghana|Accra|East Legon|GHS|awaiting confirmation|AWAITING APPROVAL/i.test(text), route + ' stale text found');
        const overflow = await evaluate('document.documentElement.scrollWidth > innerWidth + 2');
        assert(!overflow, route + ' horizontal overflow at ' + width);
        if (width === 1440 && (route === '/services' || route === '/locations' || route === '/contact' || route === '/')) {
          await shot('verify-' + (route === '/' ? 'home' : route.slice(1)) + '-1440');
        }
      }
    }

    // 2. Customer login + authenticated routes
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    const login = async (email) =>
      evaluate(
        `fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json','X-Requested-With':'DeesWeb'},body:JSON.stringify({email:${JSON.stringify(
          email
        )},password:${JSON.stringify(email.startsWith('admin') ? 'AdminPass123!' : 'DemoPass123!')}})}).then(async r=>({status:r.status,body:await r.json()}))`
      );
    assert.equal((await login('alex.mensah@example.com')).status, 200);
    const cross = await fetch(BASE_URL + '/api/auth/login', {
      method: 'POST',
      headers: { Origin: 'https://attacker.invalid', 'Content-Type': 'application/json', 'X-Requested-With': 'DeesWeb' },
      body: '{}',
    });
    assert.equal(cross.status, 403);

    for (const route of ['/dashboard', '/my-orders', '/saved-addresses', '/payments', '/account-settings', '/support']) {
      const text = await visit(route);
      assert(!text.includes('Application error'), route);
      assert(!/GHS|East Legon|Monday\?Saturday|Let\?s talk/i.test(text), route + ' stale or garbled text');
      if (route === '/support') await shot('verify-support-1440');
    }

    // 3. Full interactive 5-step booking flow
    const step1 = await visit('/book-a-pickup');
    assert(!step1.includes('Online booking opens soon'), 'Booking banner should not block');
    await shot('verify-booking-step1-1440');
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Continue to Laundry Services')).click()`);
    await delay(500);

    const step2 = await evaluate('document.body.innerText');
    assert(step2.includes('Washing') && step2.includes('Ironing'), 'Services missing on Step 2');
    assert(!step2.includes('awaiting confirmation'), 'Step 2 should show configured prices');
    await evaluate(`document.querySelectorAll('button').forEach(b => { if (b.innerText.trim() === 'Add') b.click(); })`);
    await delay(300);
    await shot('verify-booking-step2-1440');
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Continue to Date & Time')).click()`);
    await delay(500);

    // Step 3: Pick first enabled date in calendar
    await evaluate(`Array.from(document.querySelectorAll('button[aria-pressed]')).find(b => !b.disabled && /^\\d+$/.test(b.innerText.trim())).click()`);
    await delay(700);
    const step3 = await evaluate('document.body.innerText');
    assert(step3.includes('Preferred return delivery'), 'Return delivery section missing');
    await shot('verify-booking-step3-1440');
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Continue to Location Details')).click()`);
    await delay(500);

    // Step 4: Location details
    const step4 = await evaluate('document.body.innerText');
    assert(step4.includes('Wuse II'), 'Abuja saved address missing on Step 4');
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Continue to Review & Confirm')).click()`);
    await delay(500);

    // Step 5: Review & Confirm
    await shot('verify-booking-step5-1440');
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Confirm Booking')).click()`);
    await delay(1000);

    // Step 6: Confirmation
    const step6 = await evaluate('document.body.innerText');
    assert(step6.includes('BOOKING CONFIRMED'), 'Booking confirmation screen did not appear: ' + step6.slice(0, 300));
    const match = step6.match(/PL-\d{6}-[A-F0-9]{6}/);
    assert(match, 'Order reference missing on confirmation screen');
    const createdRef = match[0];
    await shot('verify-booking-confirmed-1440');

    // Track Order link
    const trackText = await visit('/my-orders/' + encodeURIComponent(createdRef));
    assert(trackText.includes(createdRef), 'Order details page failed for ' + createdRef);

    // 4. Admin dashboard & inline pricing edit
    assert.equal((await login('admin@pressly.example.com')).status, 200);
    const adminText = await visit('/admin');
    assert(!adminText.includes('Launch configuration'), 'Plain Launch configuration block still visible on admin');
    assert(adminText.includes(createdRef), 'Newly booked order not visible in Admin Overview');
    await shot('verify-admin-overview-1440');

    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Service Pricing')).click()`);
    await delay(400);
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Edit rate')).click()`);
    await delay(300);
    const pricingHasInline = await evaluate(`Boolean(document.querySelector('input[type="number"]'))`);
    assert(pricingHasInline, 'Inline pricing editor did not open');
    await shot('verify-admin-pricing-1440');

    assert.deepEqual(errors, [], 'Uncaught JS errors: ' + errors.join('; '));
    console.log('PASS: Full E2E verification succeeded! Created & tracked order ' + createdRef + '. Zero JS errors, zero overflow.');
  } finally {
    if (ws) ws.close();
    browser.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
