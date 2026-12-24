import { Prisma } from '@prisma/client';
import { db } from '../config/database';
import { DomainError } from './errors';

export type TransactionType = 'transfer' | 'deposit' | 'withdrawal';

export interface CreateTransactionInput {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  type: TransactionType;
}

export class TransactionService {
  /**
   * Ownership check: when a userId is provided, the account must belong
   * to that user. Missing and foreign accounts are treated identically
   * so account existence is never leaked.
   */
  private isOwned(account: any, userId?: string): boolean {
    if (!account) return false;
    if (!userId) return true;
    return account.userId === userId;
  }

  /**
   * Balance comparison must go through Prisma's Decimal: balances come back
   * as Decimal objects, and `<` on them coerces through valueOf/string —
   * not exact decimal arithmetic.
   */
  private hasFunds(balance: any, amount: number): boolean {
    return !new Prisma.Decimal(balance).lt(new Prisma.Decimal(amount.toString()));
  }

  async createTransaction(input: CreateTransactionInput, userId?: string) {
    const { fromAccountId, toAccountId, amount, type } = input;

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new DomainError('Amount must be greater than zero', 422);
    }

    if (!fromAccountId || !toAccountId) {
      throw new DomainError('Account IDs are required', 422);
    }

    return db.$transaction(async (tx: any) => {
      if (type === 'deposit') {
        const toAccount = await tx.account.findUnique({ where: { id: toAccountId } });
        if (!this.isOwned(toAccount, userId)) {
          throw new DomainError('Destination account not found', 404);
        }

        const updatedTo = await tx.account.update({
          where: { id: toAccountId },
          data: { balance: { increment: amount } },
        });

        return tx.transaction.create({
          data: { fromAccountId, toAccountId, amount, type },
        }).then((created: any) => ({ ...created, toBalance: updatedTo.balance }));
      }

      if (type === 'withdrawal') {
        const fromAccount = await tx.account.findUnique({ where: { id: fromAccountId } });
        if (!this.isOwned(fromAccount, userId)) {
          throw new DomainError('Source account not found', 404);
        }
        if (!this.hasFunds(fromAccount.balance, amount)) {
          throw new DomainError('Insufficient funds', 422);
        }

        const updatedFrom = await tx.account.update({
          where: { id: fromAccountId },
          data: { balance: { decrement: amount } },
        });

        return tx.transaction.create({
          data: { fromAccountId, toAccountId, amount, type },
        }).then((created: any) => ({ ...created, fromBalance: updatedFrom.balance }));
      }

      // transfer
      const [fromAccount, toAccount] = await Promise.all([
        tx.account.findUnique({ where: { id: fromAccountId } }),
        tx.account.findUnique({ where: { id: toAccountId } }),
      ]);

      if (!this.isOwned(fromAccount, userId)) {
        throw new DomainError('Source account not found', 404);
      }
      if (!this.isOwned(toAccount, userId)) {
        throw new DomainError('Destination account not found', 404);
      }
      if (!this.hasFunds(fromAccount.balance, amount)) {
        throw new DomainError('Insufficient funds', 422);
      }

      await tx.account.update({
        where: { id: fromAccountId },
        data: { balance: { decrement: amount } },
      });
      await tx.account.update({
        where: { id: toAccountId },
        data: { balance: { increment: amount } },
      });

      return tx.transaction.create({
        data: { fromAccountId, toAccountId, amount, type },
      });
    });
  }

  /**
   * All transactions touching any of the user's accounts
   * (either side of the transfer).
   */
  async getTransactions(userId: string) {
    return db.transaction.findMany({
      where: {
        OR: [
          { fromAccount: { is: { userId } } },
          { toAccount: { is: { userId } } },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
