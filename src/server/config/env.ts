/**
 * Server-only environment accessors.
 * Never import this module from browser code.
 */
function normalizeOptionalSecret(raw: string | undefined): string {
  const value = (raw ?? '').trim();
  if (!value || value.startsWith('MY_')) {
    return '';
  }
  return value;
}

export const serverEnv = {
  nodeEnv: process.env['NODE_ENV'] ?? 'development',
  port: Number(process.env['PORT'] ?? '3000'),
  geminiApiKey: normalizeOptionalSecret(process.env['GEMINI_API_KEY']),
  appUrl: (process.env['APP_URL'] ?? '').trim(),
  sqlHost: (process.env['SQL_HOST'] ?? '').trim(),
  sqlDbName: (process.env['SQL_DB_NAME'] ?? '').trim(),
  sqlUser: (process.env['SQL_USER'] ?? '').trim(),
  sqlPassword: process.env['SQL_PASSWORD'] ?? '',
  integrations: {
    crossrefMailto: normalizeOptionalSecret(process.env['CROSSREF_MAILTO']),
    openalexMailto: normalizeOptionalSecret(process.env['OPENALEX_MAILTO']),
    semanticScholarApiKey: normalizeOptionalSecret(process.env['SEMANTIC_SCHOLAR_API_KEY']),
    orcidClientId: normalizeOptionalSecret(process.env['ORCID_CLIENT_ID']),
  },
};

export function isDatabaseConfigured(): boolean {
  return Boolean(
    serverEnv.sqlHost &&
      serverEnv.sqlDbName &&
      serverEnv.sqlUser &&
      serverEnv.sqlPassword,
  );
}

export function isGeminiConfigured(): boolean {
  return Boolean(serverEnv.geminiApiKey);
}

export function isSemanticScholarKeyConfigured(): boolean {
  return Boolean(serverEnv.integrations.semanticScholarApiKey);
}

export function isOrcidConfigured(): boolean {
  return Boolean(serverEnv.integrations.orcidClientId);
}
