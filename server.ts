/**
 * Express server entry point for ROYAL FOOD WORLD Durgapur.
 * Serves hardened /api/* routes, compressed WebP uploads, and either
 * Vite dev middleware (development) or the static dist/ SPA (production).
 */
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { SERVER_ENV } from './server/env.ts';
import { logEvent } from './server/logger.ts';
import { orderingRouter, razorpayWebhookHandler } from './server/orderingRoutes.ts';
import { apiRouter } from './server/routes.ts';
import { generalApiLimiter, paymentLimiter } from './server/security.ts';

const app = express();
app.set('trust proxy', 1);

// Security headers tuned to allow embedded previews, Google Fonts, and Google Maps.
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    frameguard: false,
  })
);

// Production HTTPS redirect (skips localhost, health checks, and webhook POSTs).
app.use((req: Request, res: Response, next: NextFunction) => {
  if (!SERVER_ENV.isProd) {
    next();
    return;
  }
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol).split(',')[0].trim();
  const host = String(req.headers.host || '');
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const isExempt = req.path === '/api/health' || req.path === '/api/ordering/webhooks/razorpay';
  if (proto !== 'https' && !isLocal && !isExempt && (req.method === 'GET' || req.method === 'HEAD')) {
    res.redirect(301, `https://${host}${req.originalUrl}`);
    return;
  }
  next();
});

// Preserve raw request bytes for Razorpay HMAC-SHA256 webhook verification.
app.use(
  express.json({
    limit: '512kb',
    verify: (req, _res, buf) => {
      (req as Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: false, limit: '256kb' }));

// Confined static serving for compressed WebP uploads.
const uploadsDir = path.resolve(process.cwd(), SERVER_ENV.uploadsDir);
fs.mkdirSync(uploadsDir, { recursive: true });
app.use(
  '/uploads',
  express.static(uploadsDir, {
    dotfiles: 'ignore',
    maxAge: '30d',
    immutable: true,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

// Razorpay webhook endpoint (HMAC-SHA256 verified, rate-limited, bypasses CSRF).
app.post('/api/ordering/webhooks/razorpay', paymentLimiter, razorpayWebhookHandler);

// Rate-limited REST API routes.
app.use('/api', generalApiLimiter, apiRouter, orderingRouter);

// Global API error handler preventing stack trace leaks.
app.use('/api', (err: Error, _req: Request, res: Response, _next: NextFunction) => {
  logEvent('error', 'express.api', err.message || 'Unhandled API error');
  if (err.message?.includes('Only JPEG, PNG, WebP')) {
    res.status(400).json({ error: err.message });
    return;
  }
  res.status(500).json({ error: 'Unexpected server error.' });
});

async function start() {
  if (!SERVER_ENV.isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (filePath.endsWith('robots.txt') || filePath.endsWith('sitemap.xml')) {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(SERVER_ENV.port, '0.0.0.0', () => {
    logEvent('info', 'server.start', `ROYAL FOOD WORLD server listening on port ${SERVER_ENV.port}`);
  });
}

void start();
