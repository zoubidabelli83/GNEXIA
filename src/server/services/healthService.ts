import { isDatabaseConfigured, isGeminiConfigured, serverEnv } from '../config/env.ts';
import { getIntegrationStatus } from './externalIntegrations.ts';
import type { HealthResponse } from '../../types/index.ts';

/**
 * Returns non-sensitive runtime readiness metadata without executing eager DB probes.
 */
export function getHealthStatus(): HealthResponse {
  return {
    service: 'gnexia-api',
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: serverEnv.nodeEnv,
    database: isDatabaseConfigured() ? 'postgresql_configured' : 'postgresql_unconfigured',
    aiService: isGeminiConfigured() ? 'gemini_configured' : 'gemini_unconfigured',
    integrations: getIntegrationStatus(),
  };
}
