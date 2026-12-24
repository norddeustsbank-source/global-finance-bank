import 'dotenv/config';
import { db } from '../src/config/database';

async function main() {
  // 1. connectivity
  const users = await db.user.count();
  console.log('DB reachable, users:', users);

  // 2. exercise the exact queries the services use
  const email = `smoke-${Date.now()}@example.com`;
  const user = await db.user.create({ data: { email, password: 'x', role: 'user' } });

  const account = await db.account.create({
    data: { userId: user.id, type: 'checking', balance: 0 },
  });
  console.log('account created:', account.id, account.balance, account.type);

  const list = await db.account.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } });
  console.log('findMany accounts:', list.length);

  const found = await db.account.findUnique({ where: { id: account.id } });
  console.log('findUnique account userId match:', found?.userId === user.id);

  // 3. transaction flow inside $transaction (same shape as TransactionService)
  const result = await db.$transaction(async (tx: any) => {
    const updated = await tx.account.update({
      where: { id: account.id },
      data: { balance: { increment: 100 } },
    });
    const created = await tx.transaction.create({
      data: { fromAccountId: account.id, toAccountId: account.id, amount: 100, type: 'deposit' },
    });
    return { balance: updated.balance, txId: created.id, status: created.status };
  });
  console.log('transaction result:', result);

  // 4. getTransactions relation filter
  const txs = await db.transaction.findMany({
    where: {
      OR: [
        { fromAccount: { is: { userId: user.id } } },
        { toAccount: { is: { userId: user.id } } },
      ],
    },
    orderBy: { createdAt: 'desc' },
  });
  console.log('getTransactions relation filter:', txs.length);

  // cleanup
  await db.transaction.deleteMany({ where: { fromAccountId: account.id } });
  await db.account.delete({ where: { id: account.id } });
  await db.user.delete({ where: { id: user.id } });
  console.log('cleanup done');
}

main()
  .catch(e => {
    console.error('SMOKE FAILED:', e.message);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
