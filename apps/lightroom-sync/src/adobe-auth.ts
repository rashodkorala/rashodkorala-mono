import { z } from "zod";

const IMS = "https://ims-na1.adobelogin.com/ims";

/** Must match the redirect URI pattern of the credential in the Adobe Developer Console. */
export const REDIRECT_URI = "https://localhost:3000/api/lightroom/callback";

/** offline_access is what makes Adobe return a refresh token. */
const SCOPES = ["openid", "AdobeID", "lr_partner_apis", "lr_partner_rendition_apis", "offline_access"];

export interface Credentials {
  clientId: string;
  clientSecret: string;
}

export const sessionSchema = z.object({
  accessToken: z.string().min(1),
  /** Epoch milliseconds. */
  accessTokenExpiresAt: z.number(),
  /** Null when Adobe did not grant offline access, so the session cannot be renewed. */
  refreshToken: z.string().min(1).nullable(),
});
export type Session = z.infer<typeof sessionSchema>;

/** Adobe rejected the sign-in itself, so only signing in again can fix it. */
export class AdobeSignInError extends Error {
  override readonly name = "AdobeSignInError";
}

const tokenResponse = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
  refresh_token: z.string().min(1).optional(),
});

const tokenError = z.object({ error: z.string(), error_description: z.string().optional() });

export function signInUrl(clientId: string, state: string): string {
  const url = new URL(`${IMS}/authorize/v2`);
  url.search = new URLSearchParams({
    client_id: clientId,
    scope: SCOPES.join(","),
    response_type: "code",
    redirect_uri: REDIRECT_URI,
    state,
  }).toString();
  return url.href;
}

/** Reads the one-time code out of the address Adobe redirected to. */
export function codeFromRedirect(address: string, expectedState: string): string {
  if (!URL.canParse(address)) throw new Error("That is not a web address. Copy the whole address bar.");
  const params = new URL(address).searchParams;
  const error = params.get("error");
  if (error) throw new Error(`Adobe refused the sign-in: ${error} ${params.get("error_description") ?? ""}`.trim());
  if (params.get("state") !== expectedState) {
    throw new Error("That address is from a different sign-in. Run the command again.");
  }
  const code = params.get("code");
  if (!code) throw new Error("That address has no sign-in code in it.");
  return code;
}

export function exchangeCode(credentials: Credentials, code: string, fetcher: typeof fetch = fetch): Promise<Session> {
  return requestSession(credentials, { grant_type: "authorization_code", code }, null, fetcher);
}

export function renewSession(
  credentials: Credentials,
  refreshToken: string,
  fetcher: typeof fetch = fetch,
): Promise<Session> {
  // Adobe may or may not send a new refresh token; without one, the current one stays valid.
  return requestSession(credentials, { grant_type: "refresh_token", refresh_token: refreshToken }, refreshToken, fetcher);
}

async function requestSession(
  { clientId, clientSecret }: Credentials,
  grant: Record<string, string>,
  currentRefreshToken: string | null,
  fetcher: typeof fetch,
): Promise<Session> {
  const response = await fetcher(`${IMS}/token/v3`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
    },
    body: new URLSearchParams(grant),
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const reason = tokenError.safeParse(body).data;
    const message = `Adobe sign-in failed (${response.status}): ${reason ? `${reason.error} ${reason.error_description ?? ""}`.trim() : "no reason given"}`;
    throw response.status === 400 || response.status === 401 ? new AdobeSignInError(message) : new Error(message);
  }
  const tokens = tokenResponse.safeParse(body);
  // The body holds tokens, so the error says only that its shape was wrong.
  if (!tokens.success) throw new Error("Adobe sign-in returned an unexpected response");
  return {
    accessToken: tokens.data.access_token,
    accessTokenExpiresAt: Date.now() + tokens.data.expires_in * 1000,
    refreshToken: tokens.data.refresh_token ?? currentRefreshToken,
  };
}
