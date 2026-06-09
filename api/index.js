// Vercel Serverless Entry Point
import express from 'express';
import aiApi from '../src/server/routes/aiApi';
import { browserService } from '../src/server/browser/BrowserService';

const app = express();
app.use(express.json());
app.use('/api', aiApi);

export default app;
