const BASE = '/api';
const TOKEN_KEY = 'frappe_auth_token';
const USER_KEY = 'frappe_user_name';

// ---------------------------------------------------------------------------
// Token storage
// ---------------------------------------------------------------------------

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): string | null {
  return localStorage.getItem(USER_KEY);
}

function persistToken(apiKey: string, apiSecret: string, fullName: string): void {
  localStorage.setItem(TOKEN_KEY, `${apiKey}:${apiSecret}`);
  localStorage.setItem(USER_KEY, fullName);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// ---------------------------------------------------------------------------
// Fetch helpers
// ---------------------------------------------------------------------------

/** All requests after login use the stored API token — no session cookies. */
function tokenFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getStoredToken();
  return fetch(url, {
    ...options,
    credentials: 'omit',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `token ${token}` } : {}),
      ...options.headers,
    },
  });
}

/** Used only during the login handshake where we need a session cookie. */
function sessionFetch(url: string, options: RequestInit = {}): Promise<Response> {
  return fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Frappe-CSRF-Token': 'fetch',
      ...options.headers,
    },
  });
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

/**
 * Full JWT-style login flow:
 * 1. Authenticate with usr/pwd (session cookie, needed to call generate_keys)
 * 2. Generate a fresh API key+secret for this user
 * 3. Fetch the user's api_key from their User doc
 * 4. Persist api_key:api_secret in localStorage and drop the session
 */
export async function login(usr: string, pwd: string): Promise<{ full_name: string }> {
  // Step 1 — password authentication
  const loginRes = await sessionFetch(`${BASE}/method/login`, {
    method: 'POST',
    body: JSON.stringify({ usr, pwd }),
  });
  const loginData = await loginRes.json();
  if (!loginRes.ok) {
    throw new Error(loginData.message || loginData.exc_type || 'Invalid credentials');
  }

  // Step 2 — generate API secret (invalidates any previous secret)
  const keysRes = await sessionFetch(
    `${BASE}/method/frappe.core.doctype.user.user.generate_keys`,
    { method: 'POST', body: JSON.stringify({ user: usr }) }
  );
  const keysData = await keysRes.json();
  if (!keysRes.ok) {
    throw new Error(keysData.message || 'Failed to generate API token');
  }
  const apiSecret: string = keysData.message?.api_secret;

  // Step 3 — fetch the api_key (stored on the User doc) and full_name
  const userRes = await sessionFetch(
    `${BASE}/resource/User/${encodeURIComponent(usr)}?fields=["api_key","full_name"]`
  );
  const userData = await userRes.json();
  if (!userRes.ok) throw new Error('Failed to fetch user info');

  const { api_key: apiKey, full_name } = userData.data as {
    api_key: string;
    full_name: string;
  };

  // Step 4 — persist token and drop the session
  persistToken(apiKey, apiSecret, full_name || loginData.full_name || usr);
  await sessionFetch(`${BASE}/method/logout`, { method: 'POST' }).catch(() => {});

  return { full_name: full_name || loginData.full_name || usr };
}

/**
 * Validate an existing stored token by calling a lightweight authenticated endpoint.
 * Returns the user's full name, or throws if the token is invalid/expired.
 */
export async function validateToken(): Promise<string> {
  const user = getStoredUser();
  if (!getStoredToken() || !user) throw new Error('No token');

  const res = await tokenFetch(`${BASE}/method/frappe.auth.get_logged_user`);
  if (!res.ok) {
    clearToken();
    throw new Error('Token invalid');
  }
  return user;
}

export async function logout(): Promise<void> {
  clearToken();
}

/**
 * Register a new user via Frappe's built-in sign_up endpoint.
 * Frappe sends a welcome/verification email — the user must click the link
 * to set their password before they can log in.
 *
 * Returns a human-readable success message on success, throws on failure.
 */
export async function signUp(email: string, fullName: string, password: string): Promise<string> {
  const res = await fetch(`${BASE}/method/frappe.core.doctype.user.user.sign_up`, {
    method: 'POST',
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, full_name: fullName, new_password: password, redirect_to: '' }),
  });
  const data = await res.json();

  // When Frappe throws (e.g. "Sign Up is disabled"), it returns a non-2xx
  // response with _server_messages containing the user-facing message.
  if (!res.ok) {
    const serverMsg = parseFrappeServerMessage(data._server_messages);
    throw new Error(serverMsg || data.exception?.split('\n').pop() || 'Sign up failed.');
  }

  // Frappe returns message as [status_code, human_readable_text]
  // 0 = failure (already registered, limit reached, etc.)
  // 1 = success, verification email sent
  // 2 = success, but needs administrator approval (no outgoing email configured)
  const [status, text]: [number, string] = data.message ?? [];

  if (status === 1 || status === 2) return text;
  throw new Error(text || 'Sign up failed. Please try again.');
}

/** Extract the human-readable message from Frappe's _server_messages JSON string. */
function parseFrappeServerMessage(raw: string | undefined): string {
  if (!raw) return '';
  try {
    const msgs: Array<{ message: string }> = JSON.parse(raw).map((s: string) => JSON.parse(s));
    return msgs.map(m => m.message).join(' ');
  } catch {
    return '';
  }
}

// ---------------------------------------------------------------------------
// ToDo CRUD
// ---------------------------------------------------------------------------

export interface FrappeTodo {
  name: string;
  description: string;
  status: 'Open' | 'Closed';
}

export async function getTodos(): Promise<FrappeTodo[]> {
  const res = await tokenFetch(
    `${BASE}/resource/ToDo?fields=["name","description","status"]` +
      `&filters=[["status","!=","Cancelled"]]&limit=100&order_by=creation desc`
  );
  if (!res.ok) throw new Error('Failed to fetch todos');
  const data = await res.json();
  return data.data as FrappeTodo[];
}

export async function createTodo(description: string): Promise<FrappeTodo> {
  const res = await tokenFetch(`${BASE}/resource/ToDo`, {
    method: 'POST',
    body: JSON.stringify({ description, status: 'Open' }),
  });
  if (!res.ok) throw new Error('Failed to create todo');
  const data = await res.json();
  return data.data as FrappeTodo;
}

export async function updateTodo(name: string, status: 'Open' | 'Closed'): Promise<FrappeTodo> {
  const res = await tokenFetch(`${BASE}/resource/ToDo/${encodeURIComponent(name)}`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error('Failed to update todo');
  const data = await res.json();
  return data.data as FrappeTodo;
}

export async function deleteTodo(name: string): Promise<void> {
  const res = await tokenFetch(`${BASE}/resource/ToDo/${encodeURIComponent(name)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete todo');
}
