import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import userRoutes from './routes/user';
import accountRoutes from './routes/account';
import transactionRoutes from './routes/transaction';

const app = express();

// Body parser middleware
app.use(express.json());

// Security middleware
app.use(helmet());
app.use(cors());

// Logging middleware
app.use(morgan('combined'));

// Rate limiting basic per-IP limit
const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { error: 'Too many requests from this IP, please try again later.' },
});
app.use(globalRateLimiter);

// Routes registration
app.use('/api/auth', userRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/transactions', transactionRoutes);

// 404 handler
app.use(_req => {
  throw new Error('Not Found');
});

// Generic error handling middleware
app.use(
  (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    console.error('Error:', err);
    const status = err.message === 'Not Found' ? 404 : 500;
    res.status(status).json({
      error: err.message || 'Internal Server Error',
    });
  },
);

export { app };
export default app;
