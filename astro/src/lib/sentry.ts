import { browserTracingIntegration, init } from '@sentry/browser';

export const initSentry = (dsn: string): void => {
  init({
    dsn,
    integrations: [browserTracingIntegration()],
    tracesSampleRate: 1.0,
  });
};
