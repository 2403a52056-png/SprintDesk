import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;
let connectionMode = 'unconnected';

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return { mode: connectionMode, uri: mongoose.connection.host };
  }

  let uri = env.mongoUri;

  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'sprintdesk',
      },
    });
    uri = memoryServer.getUri();
    connectionMode = 'memory';
    console.log('MongoDB connected using local in-memory MongoDB instance (configure MONGODB_URI for MongoDB Atlas).');
  } else {
    connectionMode = 'atlas';
    console.log('Connecting to MongoDB Atlas...');
  }

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB ready (${connectionMode}): ${conn.connection.host}`);
  return { mode: connectionMode, host: conn.connection.host };
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

export const getDbMode = () => connectionMode;
