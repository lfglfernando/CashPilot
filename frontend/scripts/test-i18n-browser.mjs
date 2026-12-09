import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";

const browserUrl = process.argv[2] ?? "http://127.0.0.1:9223";
const appUrl = process.argv[3] ?? "http://127.0.0.1:5174";
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class CDP {
  constructor(socket) {
    this.socket = socket;
    this.counter = 0;
    this.pending = new Map();
    this.listeners = new Map();
    socket.addEventListener("message", ({ data }) => {
      const message = JSON.parse(data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        clearTimeout(pending.timeout);
        if (message.error) pending.reject(new Error(JSON.stringify(message.error)));
        else pending.resolve(message.result);
      } else {
        for (const listener of this.listeners.get(message.method) ?? []) listener(message.params);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.counter;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, 30_000);
      this.pending.set(id, { resolve, reject, timeout });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, listener) {
    const listeners = this.listeners.get(method) ?? new Set();
    listeners.add(listener);
    this.listeners.set(method, listeners);
    return () => listeners.delete(listener);
  }

  once(method) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        unsubscribe();
        reject(new Error(`CDP event timeout: ${method}`));
      }, 10_000);
      const unsubscribe = this.on(method, (event) => {
        clearTimeout(timeout);
        unsubscribe();
        resolve(event);
      });
    });
  }

  async evaluate(fn, ...args) {
    const response = await this.send("Runtime.evaluate", {
      expression: `(${fn.toString()})(...${JSON.stringify(args)})`,
      returnByValue: true,
      awaitPromise: true,
    });
    if (response.exceptionDetails) {
      throw new Error(response.exceptionDetails.exception?.description ?? response.exceptionDetails.text);
    }
    return response.result.value;
  }

  async until(fn, description, ...args) {
    const deadline = Date.now() + 10_000;
    while (Date.now() < deadline) {
      try {
        if (await this.evaluate(fn, ...args)) return;
      } catch (error) {
        if (!/navigated or closed|context was destroyed|Cannot find context/.test(error.message)) throw error;
      }
      await delay(75);
    }
    throw new Error(`Timed out waiting for ${description}`);
  }
}

const dictionaries = Object.fromEntries(await Promise.all(
  ["en", "es", "fr", "pt"].map(async (code) => [code, JSON.parse(await readFile(new URL(`../src/i18n/locales/${code}.json`, import.meta.url), "utf8"))]),
));
const targetResponse = await fetch(`${browserUrl}/json/new?about:blank`, { method: "PUT" });
assert(targetResponse.ok, "Start an isolated Chrome instance with remote debugging enabled.");
const target = await targetResponse.json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});
const cdp = new CDP(socket);
const exceptions = [];
const requestFailures = [];
let apiMode = "success";
let lastCalculation;
cdp.on("Runtime.exceptionThrown", ({ exceptionDetails }) => exceptions.push(exceptionDetails.exception?.description ?? exceptionDetails.text));
cdp.on("Fetch.requestPaused", async ({ requestId, request }) => {
  try {
    const path = new URL(request.url).pathname;
    if (path.startsWith("/api/dashboard/")) {
      assert.equal(Object.entries(request.headers).find(([name]) => name.toLowerCase() === "authorization")?.[1], "Bearer test-token", "Dashboard calls must send the stored bearer token");
    }

    let data;
    let responseCode = 200;
    if (apiMode === "failure") {
      responseCode = path === "/auth/login" ? 401 : 500;
      data = { detail: "Raw server error must never appear in the interface." };
    } else if (path === "/profile/me") {
      data = { fullName: "Ana García", email: "ana@example.test", phoneNumber: null, recoveryEmail: null, profilePhoto: null };
    } else if (path === "/auth/login") {
      data = { accessToken: "test-token" };
      if (apiMode === "twoFactor" && !JSON.parse(request.postData).twoFactorCode) {
        responseCode = 401;
        data = { detail: "RequiresTwoFactor" };
      }
    } else if (path === "/auth/register-custom") {
      if (apiMode === "duplicate") {
        responseCode = 400;
        data = { message: "Email 'ana@example.test' is already taken." };
      } else data = { message: "Account created successfully." };
    } else if (path === "/transaction/all") {
      data = [{ id: 1, time: "2026-11-06T13:05:33", type: "Income", categoryId: 1, category: "Custom category", description: "Test income", amount: 123.45 }];
    } else if (path === "/transcat/all") {
      data = [{ id: 1, category: "Custom category" }];
    } else if (path === "/auth/manage/2fa") {
      data = { sharedKey: "JBSWY3DPEHPK3PXP", recoveryCodes: ["TEST-CODE-1", "TEST-CODE-2"] };
    } else if (path === "/api/products/") {
      data = [{ id: "sample-product", name: "Café", sellingPrice: 50.5, costPrice: 30.25, profitPerUnit: 20.25, profitMarginPercent: 40.1 }];
    } else if (path === "/api/dashboard/summary") {
      data = { totalRevenue: 12345.67, totalExpenses: 2345.67, netProfit: 10000, profitMargin: 81 };
    } else if (path === "/api/dashboard/monthly-profit-loss") {
      data = { months: Array.from({ length: 12 }, (_, index) => ({ month: index + 1, revenue: 12345.67, expenses: 2345.67, netProfit: 10000 })) };
    } else if (path === "/api/calculators/product-profit") {
      lastCalculation = JSON.parse(request.postData);
      const { sellingPrice, costPrice } = lastCalculation;
      data = { sellingPrice, costPrice, profitPerUnit: sellingPrice - costPrice, profitMarginPercent: (sellingPrice - costPrice) / sellingPrice * 100 };
      if (apiMode === "validation") {
        responseCode = 400;
        data = { errors: { sellingPrice: ["Selling price must be valid."] } };
      }
    } else data = {};
    await cdp.send("Fetch.fulfillRequest", {
      requestId, responseCode,
      responseHeaders: [{ name: "Content-Type", value: "application/json" }],
      body: Buffer.from(JSON.stringify(data)).toString("base64"),
    });
  } catch (error) {
    // Navigation or Fetch.disable can cancel a paused request before fulfillment.
    // Chrome discards that interception ID; application exceptions are checked separately.
    if (!error.message.includes('"code":-32602,"message":"Invalid InterceptionId."')) {
      requestFailures.push(error.message);
    }
  }
});

async function navigate(path, selector = "h1") {
  await cdp.send("Page.navigate", { url: appUrl + path });
  await cdp.until((selector) => !!document.querySelector(selector), path, selector);
}
async function language(code) {
  await cdp.evaluate((code) => {
    const select = document.querySelector("select");
    select.value = code;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }, code);
  await cdp.until((code) => document.documentElement.lang === code, "language", code);
}
async function input(selector, value) {
  await cdp.evaluate((selector, value) => {
    const field = document.querySelector(selector);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }, selector, value);
}
async function submit() {
  await cdp.evaluate(() => [...document.querySelectorAll("form")].find(form => !form.closest("[hidden]")).requestSubmit());
}
async function textVisible(text) {
  await cdp.until((text) => document.body.textContent.includes(text), text, text);
}
async function screenshot(name) {
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
  await writeFile(`/tmp/cashpilot-${name}.png`, Buffer.from(data, "base64"));
}

try {
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Fetch.enable", { patterns: ["*/api/*", "*/auth/*", "*/profile/me*", "*/transaction/*", "*/transcat/*"].map((urlPattern) => ({ urlPattern, resourceType: "Fetch" })) });
  await navigate("/");
  await cdp.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await navigate("/");
  assert.equal(await cdp.evaluate(() => document.documentElement.lang), "en");

  const routes = [
    ["/", "home", "title"], ["/login", "auth", "loginTitle"],
    ["/register", "auth", "registerTitle"], ["/dashboard", "dashboard", "title"],
    ["/profile", "profile", "title"], ["/calculators/product-profit", "calculator", "title"],
    ["/products/compare", "products", "title"],
    ["/transactions", "navigation", "transactions"],
    ["/forgot-password", "recovery", "welcome"],
    ["/reset-password?email=ana%40example.test&token=test-token", "recovery", "resetWelcome"],
  ];
  for (const code of ["en", "es", "fr", "pt"]) {
    await language(code);
    for (const [path, group, key] of routes) {
      await cdp.evaluate(() => sessionStorage.setItem("cashPilotToken", "test-token"));
      await navigate(path);
      await textVisible(dictionaries[code][group][key]);
      if (path === "/profile") await textVisible("Ana García");
      if (path === "/products/compare") await textVisible("Café");
      if (path === "/calculators/product-profit") await cdp.until(() => !!document.querySelector("#selling-price"), "calculator session");
      if (path === "/dashboard") {
        await textVisible(dictionaries[code].charts.title);
        const locale = { en: "en-US", es: "es-ES", fr: "fr-FR", pt: "pt-BR" }[code];
        await textVisible(new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(12345.67));
      }
      for (const width of [320, 375, 768, 1280]) {
        await cdp.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
        await delay(80);
        const overflow = await cdp.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, elements: [...document.querySelectorAll("body *")].filter((el) => el.getBoundingClientRect().right > innerWidth + 1).slice(0, 8).map((el) => ({ tag: el.tagName, class: el.className })) }));
        assert(overflow.document <= overflow.viewport + 1, `${code} ${path} ${width}px: ${JSON.stringify(overflow)}`);
      }
    }
    console.log(`PASS ${code}: ten routes, translated data and four viewport widths`);
  }

  await navigate("/login");
  await language("es");
  await submit();
  await textVisible(dictionaries.es.errors.credentialsRequired);
  await language("fr");
  await textVisible(dictionaries.fr.errors.credentialsRequired);
  await input("#email", "ana@example.test");
  await input("#password", "Password1");
  apiMode = "failure";
  await submit();
  await textVisible(dictionaries.fr.errors.credentials);
  await language("es");
  await textVisible(dictionaries.es.errors.credentials);
  assert.equal(await cdp.evaluate(() => document.querySelector("#email").value), "ana@example.test");
  apiMode = "twoFactor";
  await submit();
  await textVisible(dictionaries.es.notices.twoFactor);
  await input("#twoFactorCode", "123456");
  await submit();
  apiMode = "success";
  await textVisible(dictionaries.es.dashboard.title);
  assert.equal(await cdp.evaluate(() => sessionStorage.getItem("cashPilotToken")), "test-token");
  console.log("PASS login, live validation translation, retained inputs and navigation");

  await navigate("/register");
  await submit();
  await textVisible(dictionaries.es.errors.required);
  for (const [selector, value] of [["#fullName", "Ana García"], ["#email", "ana@example.test"], ["#confirmEmail", "other@example.test"], ["#password", "Password1"], ["#confirmPassword", "Password1"]]) await input(selector, value);
  await submit();
  await textVisible(dictionaries.es.errors.emailsMatch);
  await input("#confirmEmail", "ana@example.test");
  await submit();
  await textVisible(dictionaries.es.errors.terms);
  await cdp.evaluate(() => document.querySelector('input[type="checkbox"]').click());
  apiMode = "duplicate";
  await submit();
  await textVisible(dictionaries.es.errors.emailUsed);
  apiMode = "success";
  await submit();
  await textVisible(dictionaries.es.notices.registered);
  await language("pt");
  await textVisible(dictionaries.pt.notices.registered);
  console.log("PASS registration validation, server errors and translated success notice");

  await navigate("/calculators/product-profit", "#selling-price");
  await language("es");
  await submit();
  await textVisible(dictionaries.es.errors.amountRequired);
  await input("#selling-price", "50,50");
  await input("#cost-price", "30,25");
  await submit();
  await textVisible(dictionaries.es.calculator.profitable);
  assert.deepEqual(lastCalculation, { sellingPrice: 50.5, costPrice: 30.25 });
  await language("fr");
  await textVisible(dictionaries.fr.calculator.profitExplanation.replace("{{amount}}", new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" }).format(20.25)));
  await input("#cost-price", "60");
  await submit();
  await textVisible(dictionaries.fr.calculator.loss);
  await input("#cost-price", "50.50");
  await submit();
  await textVisible(dictionaries.fr.calculator.breakEven);
  for (const [value, key] of [["-1", "costNegative"], ["1,234.56", "amount"], ["0.001", "decimals"], ["1000000001", "amountMax"]]) {
    await input("#cost-price", value);
    await submit();
    await textVisible(dictionaries.fr.errors[key]);
  }
  await input("#cost-price", "30");
  apiMode = "validation";
  await submit();
  await textVisible(dictionaries.fr.errors.checkAmounts);
  await textVisible(dictionaries.fr.errors.amount);
  apiMode = "failure";
  await submit();
  await textVisible(dictionaries.fr.errors.calculator);
  apiMode = "success";
  await cdp.evaluate(() => document.querySelector('form button[type="button"]').click());
  assert.equal(await cdp.evaluate(() => document.querySelector("#selling-price").value), "");
  console.log("PASS decimal input, profit/loss/break-even, limits, server errors and reset");

  apiMode = "failure";
  await navigate("/dashboard");
  await textVisible(dictionaries.fr.errors.dashboard);
  await language("es");
  await textVisible(dictionaries.es.errors.dashboard);
  apiMode = "success";
  await cdp.evaluate(() => document.querySelector('[role="alert"] button').click());
  await textVisible("10.000,00");
  await navigate("/profile");
  await textVisible("Ana García");
  await cdp.evaluate(() => {
    const data = new DataTransfer(); data.items.add(new File(["text"], "invalid.txt", { type: "text/plain" }));
    const field = document.querySelector('input[type="file"]'); field.files = data.files; field.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await textVisible(dictionaries.es.errors.image);
  await language("pt");
  await textVisible(dictionaries.pt.errors.image);
  console.log("PASS dashboard retry and profile validation");

  async function clickText(text) {
    await cdp.evaluate((text) => [...document.querySelectorAll("button")].find(button => button.textContent.trim() === text).click(), text);
  }
  await navigate("/forgot-password");
  await language("es");
  await input("#email", "invalid");
  await submit();
  await textVisible(dictionaries.es.errors.email);
  await language("fr");
  await textVisible(dictionaries.fr.errors.email);
  await input("#email", "ana@example.test");
  apiMode = "failure";
  await submit();
  await textVisible(dictionaries.fr.errors.recovery);
  apiMode = "success";
  await submit();
  await textVisible(dictionaries.fr.notices.recoverySent);
  await language("pt");
  await textVisible(dictionaries.pt.notices.recoverySent);
  await navigate("/reset-password");
  await submit();
  await textVisible(dictionaries.pt.errors.resetLink);
  await navigate("/reset-password?email=ana%40example.test&token=test-token");
  await input("#password", "TestPassword123");
  await input("#confirmPassword", "Different123");
  await submit();
  await textVisible(dictionaries.pt.errors.passwordsMatch);
  await language("es");
  await textVisible(dictionaries.es.errors.passwordsMatch);
  await input("#confirmPassword", "TestPassword123");
  apiMode = "failure";
  await submit();
  await textVisible(dictionaries.es.errors.reset);
  apiMode = "success";
  await submit();
  await textVisible(dictionaries.es.notices.passwordReset);
  await language("fr");
  await textVisible(dictionaries.fr.notices.passwordReset);

  await navigate("/profile", "#fullName");
  await input("#fullName", "");
  await clickText(dictionaries.fr.common.save);
  await textVisible(dictionaries.fr.errors.fullName);
  await input("#fullName", "Ana García");
  await input("#recoveryEmail", "invalid");
  await clickText(dictionaries.fr.common.save);
  await textVisible(dictionaries.fr.errors.recoveryEmail);
  await input("#recoveryEmail", "recovery@example.test");
  apiMode = "failure";
  await clickText(dictionaries.fr.common.save);
  await textVisible(dictionaries.fr.errors.profileSave);
  apiMode = "success";
  await clickText(dictionaries.fr.common.save);
  await textVisible(dictionaries.fr.notices.profileSaved);
  await language("es");
  await textVisible(dictionaries.es.notices.profileSaved);
  apiMode = "failure";
  await clickText(dictionaries.es.security.enable);
  await textVisible(dictionaries.es.errors.authSetup);
  apiMode = "success";
  await clickText(dictionaries.es.security.enable);
  await textVisible(dictionaries.es.security.scan);
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 900, deviceScaleFactor: 1, mobile: true });
  assert(await cdp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "authenticator QR setup overflow");

  await clickText(dictionaries.es.security.verify);
  await textVisible(dictionaries.es.errors.authCode);
  await input("#authenticatorCode", "123456");
  apiMode = "failure";
  await clickText(dictionaries.es.security.verify);
  await textVisible(dictionaries.es.errors.authEnable);
  apiMode = "success";
  await clickText(dictionaries.es.security.verify);
  await textVisible(dictionaries.es.notices.authEnabled);
  for (const code of ["en", "es", "fr", "pt"]) {
    await language(code);
    await textVisible(dictionaries[code].security.codes);
    await textVisible(dictionaries[code].notices.authEnabled);
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 900, deviceScaleFactor: 1, mobile: true });
    assert(await cdp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${code}: authenticator overflow`);
  }
  await cdp.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined }));
  await clickText(dictionaries.pt.security.copy);
  await textVisible(dictionaries.pt.errors.copyCodes);
  await language("es");
  await textVisible(dictionaries.es.errors.copyCodes);
  await language("pt");
  const disableDialog = cdp.once("Page.javascriptDialogOpening");
  const disableClick = clickText(dictionaries.pt.security.disable);
  assert.equal((await disableDialog).message, dictionaries.pt.security.confirmDisable);
  await cdp.send("Page.handleJavaScriptDialog", { accept: true });
  await disableClick;
  await textVisible(dictionaries.pt.notices.authDisabled);
  console.log("PASS password recovery/reset, profile editing and authenticator validation, failures and live translations (mock API)");

  await navigate("/transactions", 'form input[name="time"]');
  await language("es");
  await submit();
  await textVisible(dictionaries.es.errors.transactionFields);
  await language("fr");
  await textVisible(dictionaries.fr.errors.transactionFields);
  assert.deepEqual(await cdp.evaluate(() => [...document.querySelectorAll('select[name="type"]')].at(-1).querySelectorAll("option").length), 2);
  await cdp.evaluate(() => [...document.querySelectorAll("form")].find(form => !form.closest("[hidden]") && form.querySelector('input[name="category"]')).requestSubmit());
  await textVisible(dictionaries.fr.errors.categoryName);
  await language("es");
  await textVisible(dictionaries.es.errors.categoryName);
  await input('main > form input[name="category"]', "User category");
  apiMode = "failure";
  await cdp.evaluate(() => [...document.querySelectorAll("form")].find(form => !form.closest("[hidden]") && form.querySelector('input[name="category"]')).requestSubmit());
  await textVisible(dictionaries.es.errors.categorySave);
  apiMode = "success";
  console.log("PASS transaction and category validation with preserved inputs and API enum values");
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 900, deviceScaleFactor: 1, mobile: true });
  await screenshot("transactions-es-mobile");


  // Exercise export modules using fixtures separately from the live dashboard.

  for (const code of ["en", "es", "fr", "pt"]) {
    await language(code);
    // Vite can reload once when these lazy dependencies are first optimized.
    await cdp.until(async () => {
      const { buildReportCsv } = await import("/src/utils/exportCsv.ts");
      const { exportReportPdf } = await import("/src/utils/exportPdf.ts");
      const report = { month: "2026-11", totalIncome: 50.5, totalExpenses: 30.25, netProfit: 20.25, transactions: [{ time: "2026-11-30T00:00:00", type: "Income", amount: 50.5, category: "=formula", description: 'Custom, "description"' }] };
      const csv = buildReportCsv(report);
      let pdf;
      const create = URL.createObjectURL;
      const click = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = (blob) => { pdf = blob; return create(blob); };
      HTMLAnchorElement.prototype.click = () => {};
      try { await exportReportPdf(report); } finally { URL.createObjectURL = create; HTMLAnchorElement.prototype.click = click; }
      window.__i18nExport = { csv, pdf: await pdf.text(), size: pdf.size };
      return true;
    }, "CSV and PDF export");
    const exported = await cdp.evaluate(() => window.__i18nExport);
    assert(exported.csv.includes(dictionaries[code].reports.title));
    assert(exported.csv.includes(dictionaries[code].common.income));
    assert(exported.csv.includes("'=formula"));
    assert(exported.csv.includes('"Custom, ""description"""'));
    assert(exported.csv.includes("50.50"));
    assert(exported.pdf.startsWith("%PDF-") && exported.size > 1000);
  }
  console.log("PASS four-language CSV/PDF exports, preserved amounts and CSV escaping");

  await cdp.evaluate(() => localStorage.setItem("cashPilotLanguage", "unsupported"));
  await navigate("/");
  assert.equal(await cdp.evaluate(() => document.documentElement.lang), "en");
  await language("es");
  await navigate("/login");
  assert.equal(await cdp.evaluate(() => document.documentElement.lang), "es");
  const { identifier } = await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: `for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, { get() { throw new DOMException('blocked', 'SecurityError'); } });` });
  for (const [path, group, key] of routes) {
    await navigate(path);
    await language("fr");
    await textVisible(["/dashboard", "/transactions"].includes(path) ? dictionaries.fr.auth.loginTitle : dictionaries.fr[group][key]);
  }
  await cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  console.log("PASS persistence, unsupported-language fallback and blocked storage");
  await navigate("/");
  for (const storage of ["localStorage", "sessionStorage"]) {
    const result = await cdp.evaluate(async (storage) => {
      localStorage.removeItem("cashPilotToken"); sessionStorage.removeItem("cashPilotToken");
      window[storage].setItem("cashPilotToken", "test-token");
      const service = await import("/src/services/dashboardService.ts");
      return Promise.all([service.getDashboardSummary(2026, 11), service.getMonthlyProfitLoss(2026)]);
    }, storage);
    assert.equal(result[0].totalRevenue, 12345.67);
    assert.equal(result[1].length, 12);
  }
  const noToken = await cdp.evaluate(async () => {
    localStorage.removeItem("cashPilotToken"); sessionStorage.removeItem("cashPilotToken");
    const service = await import("/src/services/dashboardService.ts");
    return Promise.all([service.getDashboardSummary(2026, 11), service.getMonthlyProfitLoss(2026)].map(promise => promise.then(() => "unexpected-success", error => error.message)));
  });
  assert.deepEqual(noToken, ["errors.session", "errors.session"]);
  await cdp.evaluate(() => sessionStorage.setItem("cashPilotToken", "test-token"));
  console.log("PASS dashboard authorization with persistent/session tokens and missing-token rejection");


  await navigate("/dashboard");
  await language("fr");
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 900, deviceScaleFactor: 1, mobile: true });
  await screenshot("dashboard-fr-mobile");
  await navigate("/register");
  await screenshot("register-fr-mobile");

  if (process.argv.includes("--real-api")) {
    // Opt in only with a disposable local database; this creates a test account.
    await cdp.send("Fetch.disable");
    await cdp.evaluate(() => { localStorage.removeItem("cashPilotToken"); sessionStorage.removeItem("cashPilotToken"); });
    const email = `i18n-${Date.now()}@example.test`;
    await navigate("/register");
    await language("es");
    for (const [selector, value] of [["#fullName", "Prueba de idiomas"], ["#email", email], ["#confirmEmail", email], ["#password", "TestPassword123"], ["#confirmPassword", "TestPassword123"]]) await input(selector, value);
    await cdp.evaluate(() => document.querySelector('input[type="checkbox"]').click());
    await submit();
    await textVisible(dictionaries.es.notices.registered);
    await input("#email", email);
    await input("#password", "TestPassword123");
    await submit();
    await textVisible(dictionaries.es.dashboard.title);
    await textVisible("Prueba de idiomas");
    await cdp.until(() => !!document.querySelector("#report-month") && !document.querySelector("#report-month").value, "no sample reports for new account");
    await navigate("/profile");
    await textVisible(email);
    await navigate("/dashboard");
    await cdp.evaluate(() => {
      for (const [id, value] of [["yearFilter", "2026"], ["monthFilter", "11"]]) {
        const select = document.getElementById(id); select.value = value; select.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    await textVisible(dictionaries.es.dashboard.empty);
    await textVisible(dictionaries.es.charts.empty);
    assert.equal(await cdp.evaluate(() => document.body.textContent.includes("2341,56")), false);
    assert.equal(await cdp.evaluate(() => !!document.querySelector('[role="alert"]')), false);
    await navigate("/calculators/product-profit", "#selling-price");
    await input("#selling-price", "50,50");
    await input("#cost-price", "30,25");
    await submit();
    await textVisible(dictionaries.es.calculator.profitable);
    await textVisible("20,25");
    console.log("PASS real API through Vite: registration, login, profile, dashboard and calculation");
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await navigate("/transactions", 'form input[name="time"]');
    await cdp.until(() => document.querySelectorAll('select[name="category"] option').length > 1, "transaction categories through proxy");
    await input('input[name="time"]', "2026-12-05T12:00");
    await input('input[name="description"]', "Integration transaction");
    await input('input[name="amount"]', "42.50");
    await cdp.evaluate(() => {
      const select = document.querySelector('select[name="category"]');
      select.value = select.options[1].value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await submit();
    await cdp.until(() => [...document.querySelectorAll("tbody tr")].some(row => !row.hidden && row.textContent.includes("Integration transaction")), "created transaction");
    await cdp.evaluate(() => [...document.querySelectorAll("tbody tr")].find(row => !row.hidden && row.textContent.includes("Integration transaction")).querySelector("button").click());
    await input('tbody input[name="description"]', "Updated integration transaction");
    await input('tbody input[name="amount"]', "45.25");
    await cdp.evaluate(() => document.querySelector('tr:not([hidden]) > td > form').requestSubmit());
    await cdp.until(() => [...document.querySelectorAll("tbody tr")].some(row => !row.hidden && row.textContent.includes("Updated integration transaction") && row.textContent.includes("45,25")), "updated transaction");
    await navigate("/dashboard");
    await cdp.until(() => document.querySelector("#report-month")?.value === "2026-12", "report month from real transaction");
    await cdp.evaluate(() => {
      for (const [id, value] of [["yearFilter", "2026"], ["monthFilter", "12"]]) {
        const select = document.getElementById(id); select.value = value; select.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    const expectedSummary = [0, 45.25, -45.25].map(value => new Intl.NumberFormat("es-ES", { style: "currency", currency: "USD" }).format(value));
    await cdp.until((expected) => {
      const cards = [...document.querySelectorAll("main > section:first-of-type h2")].map(el => el.textContent);
      return expected.every((value, index) => cards[index] === value);
    }, "dashboard cards show only the new user's expense", expectedSummary);

    await cdp.evaluate(() => {
      window.__reportBlobs = [];
      const create = URL.createObjectURL;
      URL.createObjectURL = blob => { window.__reportBlobs.push(blob); return create(blob); };
      HTMLAnchorElement.prototype.click = () => {};
    });
    await clickText(dictionaries.es.reports.csv);
    await cdp.until(() => window.__reportBlobs.length === 1, "live CSV");
    const csv = await cdp.evaluate(() => window.__reportBlobs[0].text());
    assert(csv.includes("Updated integration transaction") && csv.includes("45.25"));
    assert(csv.includes(dictionaries.es.common.expenses));
    await clickText(dictionaries.es.reports.pdf);
    await cdp.until(() => window.__reportBlobs.length === 2, "live PDF");
    assert((await cdp.evaluate(() => window.__reportBlobs[1].text())).startsWith("%PDF-"));
    await navigate("/transactions", "tbody");
    await textVisible("Updated integration transaction");
    await cdp.evaluate(() => [...document.querySelectorAll("tbody tr")].find(row => !row.hidden && row.textContent.includes("Updated integration transaction")).querySelectorAll("button")[1].click());
    await cdp.until(() => !!document.querySelector("tbody") && !document.querySelector("tbody").textContent.includes("Updated integration transaction"), "deleted transaction");
    console.log("PASS real transaction create, list, update and delete through Vite");
    const categoryName = `Integration category ${Date.now()}`;
    await cdp.until(() => !!document.querySelector('input[name="category"]'), "category create form");
    await input('main > form input[name="category"]', categoryName);
    await cdp.evaluate(() => [...document.querySelectorAll("form")].find(form => !form.closest("[hidden]") && form.querySelector('input[name="category"]')).requestSubmit());
    await cdp.until((name) => [...document.querySelectorAll("tbody tr")].some(row => !row.hidden && row.textContent.includes(name)), "created category", categoryName);
    await cdp.evaluate((name) => [...document.querySelectorAll("tbody tr")].find(row => !row.hidden && row.textContent.includes(name)).querySelector("button").click(), categoryName);
    await input('tr:not([hidden]) input[name="category"]', categoryName + " updated");
    await cdp.evaluate(() => document.querySelector('tr:not([hidden]) > td > form').requestSubmit());
    await textVisible(categoryName + " updated");
    await cdp.evaluate((name) => [...document.querySelectorAll("tbody tr")].find(row => !row.hidden && row.textContent.includes(name)).querySelectorAll("button")[1].click(), categoryName + " updated");
    await cdp.until((name) => !!document.querySelector('input[name="category"]') && !document.body.textContent.includes(name), "deleted category", categoryName + " updated");
    console.log("PASS real category create/edit/delete and CSV/PDF exports from live transactions");


    await navigate("/products/compare", "#product-name");
    await textVisible(dictionaries.es.products.empty);
    await submit();
    await textVisible(dictionaries.es.errors.productName);
    await language("fr");
    await textVisible(dictionaries.fr.errors.productName);
    await language("es");
    for (const [name, selling, cost] of [["Coffee", "50,50", "30,25"], ["Tea", "100", "20"], ["Loss", "20", "50"], ["Break even", "20", "20"]]) {
      await input("#product-name", name);
      await input("#product-selling-price", selling);
      await input("#product-cost-price", cost);
      await submit();
      await textVisible(dictionaries.es.products.saved.replace("{{name}}", name));
    }
    const names = () => [...document.querySelectorAll("tbody th")].map(el => el.firstChild.textContent);
    assert.deepEqual(await cdp.evaluate(names), ["Tea", "Coffee", "Break even", "Loss"]);
    for (const code of ["en", "es", "fr", "pt"]) {
      await language(code);
      await textVisible(dictionaries[code].products.title);
      await textVisible(dictionaries[code].products.highest);
      await textVisible(dictionaries[code].calculator.loss);
      await textVisible(dictionaries[code].calculator.breakEven);
      await textVisible(dictionaries[code].products.saved.replace("{{name}}", "Break even"));
      const locale = { en: "en-US", es: "es-ES", fr: "fr-FR", pt: "pt-BR" }[code];
      await textVisible(new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(20.25));
      await textVisible(new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(0.401));
      for (const width of [320, 375, 768, 1280]) {
        await cdp.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
        assert(await cdp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${code}: comparison table overflows viewport at ${width}`);
      }
    }
    await language("es");
    await cdp.evaluate(() => [...document.querySelectorAll("tbody tr")].find(row => row.textContent.includes("Coffee")).querySelector("button").click());
    await input("#product-cost-price", "0.001");
    await submit();
    await textVisible(dictionaries.es.errors.decimals);
    await input("#product-cost-price", "60");
    await language("fr");
    assert.equal(await cdp.evaluate(() => document.querySelector("#product-name").value), "Coffee");
    await submit();
    await textVisible(dictionaries.fr.products.updated.replace("{{name}}", "Coffee"));
    await navigate("/products/compare", "#product-name");
    await textVisible("Coffee");
    assert.deepEqual(await cdp.evaluate(names), ["Tea", "Break even", "Coffee", "Loss"]);
    await language("es");
    await screenshot("compare-products-es");
    const access = await cdp.evaluate(async () => {
      const token = localStorage.getItem("cashPilotToken") || sessionStorage.getItem("cashPilotToken");
      const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
      const products = await (await fetch("/api/products/", { headers })).json();
      const id = products[0].id;
      const anon = await fetch("/api/products/");
      const anonCalc = await fetch("/api/calculators/product-profit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sellingPrice: 50, costPrice: 30 }) });
      const invalid = await fetch("/api/products/", { method: "POST", headers, body: JSON.stringify({ name: "Invalid", sellingPrice: 0, costPrice: -1 }) });
      const invalidDecimals = await fetch("/api/products/", { method: "POST", headers, body: JSON.stringify({ name: "Invalid", sellingPrice: 50, costPrice: 0.001 }) });
      const email = `isolation-${Date.now()}@example.test`;
      const registration = await fetch("/auth/register-custom", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fullName: "Isolation test", email, password: "TestPassword123" }) });
      const login = await fetch("/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "TestPassword123" }) });
      const otherToken = (await login.json()).accessToken;
      const otherHeaders = { Authorization: `Bearer ${otherToken}`, "Content-Type": "application/json" };
      const otherList = await (await fetch("/api/products/", { headers: otherHeaders })).json();
      const denied = [];
      for (const method of ["GET", "PUT", "DELETE"]) {
        const response = await fetch(`/api/products/${id}`, { method, headers: otherHeaders, ...(method === "PUT" ? { body: JSON.stringify({ name: "Forbidden", sellingPrice: 50, costPrice: 30 }) } : {}) });
        denied.push(response.status);
      }
      const unchanged = await (await fetch(`/api/products/${id}`, { headers })).json();
      return { anon: anon.status, anonCalc: anonCalc.status, invalid: invalid.status, invalidDecimals: invalidDecimals.status, registration: registration.status, login: login.status, otherList, denied, unchanged: unchanged.name };
    });
    assert.equal(access.anon, 401);
    assert.equal(access.anonCalc, 401);
    assert.equal(access.invalid, 400);
    assert.equal(access.invalidDecimals, 400);
    assert.equal(access.registration, 200);
    assert.equal(access.login, 200);
    assert.deepEqual(access.otherList, []);
    assert.deepEqual(access.denied, [404, 404, 404]);
    assert.equal(access.unchanged, "Tea");
    for (const name of ["Coffee", "Tea", "Loss", "Break even"]) {
      const dialog = cdp.once("Page.javascriptDialogOpening");
      const click = cdp.evaluate((name) => [...document.querySelectorAll("tbody tr")].find(row => row.querySelector("th").firstChild.textContent === name).querySelectorAll("button")[1].click(), name);
      const opened = await dialog;
      assert.equal(opened.message, dictionaries.es.products.confirmDelete.replace("{{name}}", name));
      await cdp.send("Page.handleJavaScriptDialog", { accept: true });
      await click;
      await textVisible(dictionaries.es.products.deleted.replace("{{name}}", name));
    }
    await textVisible(dictionaries.es.products.empty);
    await cdp.evaluate(() => { localStorage.removeItem("cashPilotToken"); sessionStorage.removeItem("cashPilotToken"); });
    await navigate("/products/compare");
    await textVisible(dictionaries.es.errors.productsLogin);
    assert.equal(await cdp.evaluate(() => !!document.querySelector("form")), false);
    await navigate("/calculators/product-profit");
    await textVisible(dictionaries.es.errors.calculatorLogin);
    assert.equal(await cdp.evaluate(() => !!document.querySelector("form")), false);
    console.log("PASS real products: multilingual CRUD, comma decimals, validation, ranking, persistence, responsive table and user isolation");

  }
  assert.deepEqual(exceptions, []);
  assert.deepEqual(requestFailures, []);
  console.log("PASS no uncaught browser errors");
} finally {
  // Close only this test tab; never close a user's browser.
  await fetch(`${browserUrl}/json/close/${target.id}`);
  socket.close();
}

