// Sin tiempo máximo, una red colgada dejaba la página en «Consultando SENAMHI…» para siempre.
export async function getJson<T = unknown>(url: string, ms = 15000): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!response.ok) throw Error('HTTP ' + response.status);
  return response.json() as Promise<T>;
}
