import { Request, Response, NextFunction } from 'express';
import { AccountService } from '../services/account';
import { TransactionService } from '../services/transaction';
import { DomainError } from '../services/errors';
import { CreateAccountInput } from '../schemas/account';
import { CreateTransactionInput } from '../schemas/transaction';

const accountService = new AccountService();
const transactionService = new TransactionService();

/**
 * Attaches request-scoped banking services to req.service.
 *
 * Routes run `authenticate` before their handlers, so req.user is set by
 * the time any service method is invoked; the user id is read lazily at
 * call time and a missing user is rejected with a 401 domain error.
 */
export const serviceMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const userId = (): string => {
    const id = req.user?.id;
    if (!id) {
      throw new DomainError('Unauthorized', 401);
    }
    return id;
  };

  req.service = {
    createAccount: (input: CreateAccountInput) =>
      accountService.createAccount(userId(), input),
    getAccounts: () => accountService.getAccounts(userId()),
    getAccountById: (id: string) => accountService.getAccountById(userId(), id),
    createTransaction: (input: CreateTransactionInput) =>
      transactionService.createTransaction(input, userId()),
    getTransactions: () => transactionService.getTransactions(userId()),
  };

  next();
};
