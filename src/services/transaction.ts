import { db } from '../config/database';

export type TransactionType = 'transfer' | 'deposit' | 'withdrawal';

export interface CreateTransactionInput {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  type: TransactionType;
}

export class TransactionService {
  async createTransaction(input: CreateTransactionInput) {
    const { fromAccountId, toAccountId, amount, type } = input;

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Amount must be greater than zero');
    }

    if (!fromAccountId || !toAccountId) {
      throw new Error('Account IDs are required');
    }

    return db.$transaction(async (tx: any) => {
      if (type === 'deposit') {
        const toAccount = await tx.account.findUnique({ where: { id: toAccountId } });
        if (!toAccount) {
          throw new Error('Destination account not found');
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
        if (!fromAccount) {
          throw new Error('Source account not found');
        }
        if (fromAccount.balance < amount) {
          throw new Error('Insufficient funds');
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

      if (!fromAccount) {
        throw new Error('Source account not found');
      }
      if (!toAccount) {
        throw new Error('Destination account not found');
      }
      if (fromAccount.balance < amount) {
        throw new Error('Insufficient funds');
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
}
