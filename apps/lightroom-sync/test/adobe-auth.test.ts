import assert from "node:assert/strict";
import { test } from "node:test";
import { AdobeSignInError, REDIRECT_URI, codeFromRedirect, exchangeCode, renewSession, signInUrl } from "../src/adobe-auth.ts";

const credentials = { clientId: "client", clientSecret: "s3cret" };
const answer = (body: unknown, status = 200): typeof fetch => async () => Response.json(body, { status });

test("the sign-in page gets the redirect address, state and offline access", () => {
  const params = new URL(signInUrl("client", "abc")).searchParams;
  assert.equal(params.get("redirect_uri"), REDIRECT_URI);
  assert.equal(params.get("state"), "abc");
  assert.ok(params.get("scope")?.split(",").includes("offline_access"));
});

test("the code is read from the redirect address", () => {
  assert.equal(codeFromRedirect(`${REDIRECT_URI}?code=xyz&state=abc`, "abc"), "xyz");
});

test("an address from another sign-in, a refusal, or a partial paste is rejected", () => {
  assert.throws(() => codeFromRedirect(`${REDIRECT_URI}?code=xyz&state=other`, "abc"), /different sign-in/);
  assert.throws(() => codeFromRedirect(`${REDIRECT_URI}?error=invalid_scope&state=abc`, "abc"), /invalid_scope/);
  assert.throws(() => codeFromRedirect("code=xyz", "abc"), /not a web address/);
});

test("a session without a refresh token says so", async () => {
  const session = await exchangeCode(credentials, "xyz", answer({ access_token: "at", expires_in: 3600 }));
  assert.equal(session.refreshToken, null);
});

test("renewing keeps the current refresh token unless Adobe replaces it", async () => {
  const kept = await renewSession(credentials, "old", answer({ access_token: "at", expires_in: 3600 }));
  assert.equal(kept.refreshToken, "old");
  const replaced = await renewSession(
    credentials,
    "old",
    answer({ access_token: "at", expires_in: 3600, refresh_token: "new" }),
  );
  assert.equal(replaced.refreshToken, "new");
});

test("a failed sign-in gives Adobe's reason and no secrets", async () => {
  await assert.rejects(exchangeCode(credentials, "xyz", answer({ error: "invalid_client" }, 400)), (error: Error) => {
    assert.match(error.message, /400.*invalid_client/);
    assert.doesNotMatch(error.message, /s3cret|xyz/);
    return true;
  });
});

test("tells a rejected sign-in apart from Adobe being down", async () => {
  await assert.rejects(renewSession(credentials, "old", answer({ error: "invalid_grant" }, 400)), AdobeSignInError);
  await assert.rejects(
    renewSession(credentials, "old", answer({}, 503)),
    (error: Error) => !(error instanceof AdobeSignInError),
  );
});
