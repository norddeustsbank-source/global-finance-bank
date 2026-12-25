import 'dotenv/config';
import { app } from './app';

const port = Number(process.env.PORT || 3000);

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set to a random value of at least 32 characters.');
}

app.listen(port, '127.0.0.1', () => {
  console.log(`API listening on http://127.0.0.1:${port}`);
  console.log(`Authentication endpoints: /api/auth/register, /api/auth/login, /api/auth/me`);
});
import path from 'path';

// Catch-all: serve React app for any non-API route (React Router support)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});