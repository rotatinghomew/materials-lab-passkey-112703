// 输出 Chromium 虚拟认证器的登记及持有证明响应。
const { createServer } = require("node:http");
const { randomBytes } = require("node:crypto");

async function run() {
  const playwrightPath = process.env.LAB_PLAYWRIGHT || "/opt/ccusr/browser-runtime/node_modules/playwright";
  const { chromium } = require(playwrightPath);
  const server = createServer((_request, response) => {
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.end("<!doctype html><html lang='zh'><title>认证器工作台</title><p>本地演练设备</p>");
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  let browser;
  try {
    const origin = "http://localhost:" + server.address().port;
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("WebAuthn.enable");
    await cdp.send("WebAuthn.addVirtualAuthenticator", {
      options: { protocol: "ctap2", transport: "usb",
        hasResidentKey: true, hasUserVerification: true, isUserVerified: true },
    });
    await page.goto(origin);
    const challenges = [randomBytes(32), randomBytes(32)].map(bytes => [...bytes]);
    const output = await page.evaluate(async ([registrationChallenge, authenticationChallenge]) => {
      const site = { id: "localhost", name: "装样工作台" };
      const credential = await navigator.credentials.create({ publicKey: {
        challenge: Uint8Array.from(registrationChallenge), rp: site,
        user: { id: new TextEncoder().encode("u12"), name: "u12", displayName: "操作员甲" },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }],
        authenticatorSelection: { residentKey: "required", userVerification: "required" },
        attestation: "none",
      } });
      const assertion = await navigator.credentials.get({ publicKey: {
        challenge: Uint8Array.from(authenticationChallenge), rpId: site.id,
        allowCredentials: [{ id: credential.rawId, type: "public-key" }], userVerification: "required",
      } });
      return { origin: location.origin, registration: credential.toJSON(), assertion: assertion.toJSON() };
    }, challenges);
    if (output.registration.id !== output.assertion.id || !output.assertion.response.signature) {
      throw new Error("虚拟认证器返回的凭据不一致");
    }
    console.log(JSON.stringify(output));
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

run().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
