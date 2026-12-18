import { createStandaloneApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { User } from './models/User.js';
import { seedRichWorkspace } from './services/demoWorkspaceService.js';

const startStandaloneServer = async () => {
  await connectDB();

  if (env.demoPassword && env.demoPassword.length >= 6) {
    const existingUsers = await User.countDocuments();
    if (existingUsers === 0) {
      await seedRichWorkspace({ demoPassword: env.demoPassword });
      console.log('Initialized SprintDesk demo workspace from DEMO_PASSWORD.');
    }
  }

  const app = createStandaloneApp();
  const port = Number(process.env.PORT) || 5000;

  app.listen(port, '0.0.0.0', () => {
    console.log(`SprintDesk standalone API server running on http://0.0.0.0:${port}`);
  });
};

startStandaloneServer().catch((err) => {
  console.error('Failed to start SprintDesk API server:', err);
  process.exit(1);
});
