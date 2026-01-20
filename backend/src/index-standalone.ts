import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import routes from './routes';
import { roundProcessor } from './services';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.use('/api', routes);

// health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

async function start() {
  try {
    console.log('Starting in-memory MongoDB...');
    console.log('(first run takes a while, need to download mongodb binaries)');
    
    // используем in-memory mongodb чтобы не требовать установки
    // для прода лучше заменить на нормальный mongodb
    const replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' }
    });
    
    const uri = replSet.getUri();
    console.log('MongoDB started:', uri);
    
    await mongoose.connect(uri, { dbName: 'auction' });
    console.log('Connected to MongoDB');

    // запускаем обработчик раундов
    roundProcessor.start(1000);

    app.listen(PORT, () => {
      console.log(`\nServer running on http://localhost:${PORT}\n`);
    });

    // graceful shutdown
    process.on('SIGTERM', async () => {
      roundProcessor.stop();
      await mongoose.disconnect();
      await replSet.stop();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      console.log('\nShutting down...');
      roundProcessor.stop();
      await mongoose.disconnect();
      await replSet.stop();
      process.exit(0);
    });

  } catch (err) {
    console.error('Failed to start:', err);
    process.exit(1);
  }
}

start();
