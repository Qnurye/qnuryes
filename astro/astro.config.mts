import process from 'node:process';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import { sentryVitePlugin } from '@sentry/bundler-plugins/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, envField, fontProviders } from 'astro/config';
import { loadEnv } from 'vite';
import tomlI18n from './integrations/toml-i18n.ts';

const { SENTRY_AUTH_TOKEN, PUBLIC_BASE_URL } = loadEnv(process.env.NODE_ENV || 'development', process.cwd(), '');

const PLACEHOLDER_SENTRY_AUTH_TOKEN = 'sntrys_xxx';

const uploadSourceMaps =
  process.env.CI === 'true' && Boolean(SENTRY_AUTH_TOKEN) && SENTRY_AUTH_TOKEN !== PLACEHOLDER_SENTRY_AUTH_TOKEN;

const sentrySourceMapPlugins = uploadSourceMaps
  ? sentryVitePlugin({
      org: process.env.SENTRY_ORG,
      project: 'qnuryes',
      authToken: SENTRY_AUTH_TOKEN,
      telemetry: false,
      sourcemaps: {
        assets: ['./dist/**/*'],
        filesToDeleteAfterUpload: ['./dist/**/*.map'],
      },
    })
  : [];

export default defineConfig({
  env: {
    schema: {
      PUBLIC_SENTRY_DSN: envField.string({ context: 'client', access: 'public' }),
      SENTRY_AUTH_TOKEN: envField.string({ context: 'server', access: 'secret' }),
      GA_ID: envField.string({ context: 'client', access: 'public' }),
      PUBLIC_API_BASE_URL: envField.string({ context: 'client', access: 'public' }),
      PUBLIC_BASE_URL: envField.string({ context: 'client', access: 'public' }),
      UMAMI_ID: envField.string({ context: 'client', access: 'public' }),
    },
  },
  site: PUBLIC_BASE_URL,
  build: {
    inlineStylesheets: 'always',
  },
  vite: {
    plugins: [tailwindcss(), ...sentrySourceMapPlugins],
    build: {
      sourcemap: uploadSourceMaps ? 'hidden' : false,
    },
  },
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Arvo',
      cssVariable: '--font-arvo',
      weights: [400, 700],
      styles: ['normal', 'italic'],
      fallbacks: ['serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'IBM Plex Sans',
      cssVariable: '--font-ibm-plex-sans',
      weights: ['400 700'],
      styles: ['normal', 'italic'],
      fallbacks: ['LXGW Neo XiHei', 'sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Baskervville',
      cssVariable: '--font-baskervville',
      weights: [400],
      styles: ['normal', 'italic'],
      fallbacks: ['GenRyuMin2 TC', 'Songti SC', 'serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Maple Mono',
      cssVariable: '--font-maple-mono',
      weights: [400],
      styles: ['normal'],
      fallbacks: ['monospace'],
    },
  ],
  integrations: [
    react(),
    tomlI18n(),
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
    defaultStrategy: 'viewport',
  },
});
