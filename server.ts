import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mountApiApp } from './server/app.js';
import { connectDB } from './server/config/db.js';
import { env } from './server/config/env.js';
import { User } from './server/models/User.js';
import { seedRichWorkspace } from './server/services/demoWorkspaceService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const startServer = async () => {
  await connectDB();

  if (env.demoPassword && env.demoPassword.length >= 6) {
    const existingUsers = await User.countDocuments();
    if (existingUsers === 0) {
      await seedRichWorkspace({ demoPassword: env.demoPassword });
      console.log('Initialized SprintDesk demo workspace from DEMO_PASSWORD.');
    }
  }

  const app = express();
  mountApiApp(app);

  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`SprintDesk full-stack server running on http://0.0.0.0:${port}`);
  });
};

startServer().catch((err) => {
  console.error('Failed to start SprintDesk server:', err);
  process.exit(1);
});
