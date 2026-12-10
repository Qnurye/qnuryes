import process from 'node:process';
import partytown from '@astrojs/partytown';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import sentry from '@sentry/astro';
import tailwindcss from '@tailwindcss/vite';
import umami from '@yeskunall/astro-umami';
import { defineConfig, envField } from 'astro/config';
import { loadEnv } from 'vite';
import tomlI18n from './integrations/toml-i18n.ts';

const { SENTRY_AUTH_TOKEN, PUBLIC_BASE_URL, NODE_ENV, UMAMI_ID } = loadEnv(
  process.env.NODE_ENV || 'development',
  process.cwd(),
  '',
);

const PLACEHOLDER_SENTRY_AUTH_TOKEN = 'sntrys_xxx';

const uploadSourceMaps =
  process.env.CI === 'true' && Boolean(SENTRY_AUTH_TOKEN) && SENTRY_AUTH_TOKEN !== PLACEHOLDER_SENTRY_AUTH_TOKEN;

export default defineConfig({
  env: {
    schema: {
      PUBLIC_SENTRY_DSN: envField.string({ context: 'server', access: 'public' }),
      SENTRY_AUTH_TOKEN: envField.string({ context: 'server', access: 'secret' }),
      GA_ID: envField.string({ context: 'client', access: 'public' }),
      PUBLIC_API_BASE_URL: envField.string({ context: 'client', access: 'public' }),
      PUBLIC_BASE_URL: envField.string({ context: 'client', access: 'public' }),
      UMAMI_ID: envField.string({ context: 'client', access: 'public' }),
    },
  },
  site: PUBLIC_BASE_URL,
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    react(),
    tomlI18n(),
    sentry({
      enabled: NODE_ENV === 'production',
      project: 'qnuryes',
      telemetry: false,
      authToken: uploadSourceMaps ? SENTRY_AUTH_TOKEN : undefined,
      sourcemaps: {
        upload: uploadSourceMaps,
        delete: true,
      },
    }),
    sitemap({
      i18n: {
        defaultLocale: 'en',
        locales: {
          en: 'en-US',
          'zh-cn': 'zh-CN',
          'zh-tw': 'zh-TW',
        },
      },
      xslURL: '/rss/pretty-feed-v3.xsl',
    }),
    partytown({
      config: {
        forward: ['dataLayer.push', 'gtag', 'umami.track', 'umami.identify'],
      },
    }),
    umami({
      id: UMAMI_ID,
      withPartytown: true,
    }),
  ],
  i18n: {
    locales: ['en', 'zh-cn', 'zh-tw'],
    defaultLocale: 'en',
    routing: 'manual',
    fallback: {
      'zh-tw': 'zh-cn',
    },
  },
  markdown: {
    shikiConfig: {
      theme: 'github-light',
    },
  },
  prefetch: {
    prefetchAll: true,
  },
});
