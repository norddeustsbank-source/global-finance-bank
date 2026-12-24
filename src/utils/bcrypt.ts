export async function hashPassword(password: string): Promise<string> {
  const saltRounds = process.env.BCRYPT_SALT_ROUNDS ? parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) : 12;
  return await new Promise((resolve, reject) => {
    require('bcrypt').hash(password, saltRounds, (err: Error | null, hash: string) => {
      if (err) {
        reject(err);
      } else {
        resolve(hash);
      }
    });
  });
}

export async function comparePasswords(
  password: string,
  hashedPassword: string,
): Promise<boolean> {
  return await new Promise((resolve, reject) => {
    require('bcrypt').compare(password, hashedPassword, (err: Error | null, match: boolean) => {
      if (err) {
        reject(err);
      } else {
        resolve(match);
      }
    });
  });
}
