import { db } from '../config/database';
import { createAccountSchema, CreateAccountInput } from '../schemas/account';
import { DomainError } from './errors';

const DEFAULT_ACCOUNT_TYPE = 'checking';

export class AccountService {
  async createAccount(userId: string, input: CreateAccountInput) {
    const validated = createAccountSchema.safeParse(input);
    if (!validated.success) {
      throw new DomainError('Invalid account data', 422);
    }

    return db.account.create({
      data: {
        userId,
        type: validated.data.type ?? DEFAULT_ACCOUNT_TYPE,
        balance: 0,
      },
    });
  }

  async getAccounts(userId: string) {
    return db.account.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAccountById(userId: string, id: string) {
    const account = await db.account.findUnique({ where: { id } });

    // Treat foreign accounts the same as missing ones (no existence leak).
    if (!account || account.userId !== userId) {
      throw new DomainError('Account not found', 404);
    }

    return account;
  }
}
