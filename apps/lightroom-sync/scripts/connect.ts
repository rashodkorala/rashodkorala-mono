// Signs in to Adobe in the browser and hands the sign-in to the sync Worker.
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { codeFromRedirect, exchangeCode, signInUrl } from "../src/adobe-auth.ts";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Add ${name} to apps/lightroom-sync/.dev.vars`);
  return value;
}

async function callSync(method: string, path: string, body?: unknown): Promise<void> {
  const url = new URL(path, required("LIGHTROOM_SYNC_URL"));
  const response = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${required("LIGHTROOM_SYNC_SECRET")}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "error",
  }).catch((cause: unknown) => {
    throw new Error(`The sync did not answer at ${url.origin}. Is LIGHTROOM_SYNC_URL right?`, { cause });
  });
  if (response.status === 401) throw new Error("The sync refused LIGHTROOM_SYNC_SECRET. It must match the Worker's.");
  if (!response.ok) throw new Error(`The sync answered ${response.status} for ${path}`);
}

async function main() {
  const credentials = { clientId: required("LIGHTROOM_CLIENT_ID"), clientSecret: required("LIGHTROOM_CLIENT_SECRET") };
  // Adobe's code works once, so find out now whether the sync can take the sign-in.
  await callSync("GET", "/");

  const state = randomUUID();
  const url = signInUrl(credentials.clientId, state);
  console.log("Opening Adobe's sign-in page. If it does not open, go to:\n");
  console.log(`${url}\n`);
  execFile("open", [url], () => {}); // The address is printed above, so a failed open needs no handling.

  console.log("After you sign in, the browser lands on a localhost page that does not load. That is expected.");
  // A terminal cuts a pasted line at 1,024 characters unless readline runs it, and Adobe's codes are longer.
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  let address = (await prompt.question("Copy that page's whole address, paste it here and press Enter:\n")).trim();
  while (!URL.canParse(address)) {
    address = (await prompt.question("\nThat is not a web address. Paste the whole address, then press Enter:\n")).trim();
  }
  prompt.close();

  const session = await exchangeCode(credentials, codeFromRedirect(address, state));
  await callSync("PUT", "/session", session);
  console.log("\nSigned in to Adobe, and the sync has the sign-in.");
  if (!session.refreshToken) console.log("Adobe gave no refresh token, so this sign-in stops working soon.");
}

main().catch((error: unknown) => {
  console.error(`\n${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
