import { PrismaClientKnownRequestError } from '@prisma/client/runtime';
import { createUserSchema, loginUserSchema } from '../schemas/user';
import { hashPassword, comparePasswords } from '../utils/bcrypt';
import { db } from '../config/database';

interface User {
  id: string;
  email: string;
  password: string;
  role: string;
}

export class UserService {
  async create(data: { email: string; password: string; role?: string }): Promise<User> {
    const validated = createUserSchema.safeParse(data);
    if (!validated.success) {
      throw new Error('Invalid input data');
    }

    const { email, password, role } = validated.data;

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new Error('Email already exists');
    }

    const hashedPassword = await hashPassword(password);

    const user = await db.user.create({
      data: {
        email,
        password: hashedPassword,
        role: role || 'user',
      },
    });

    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }

  async login(email: string, password: string): Promise<User | null> {
    const user = await db.user.findUnique({
      where: { email },
    });

    if (!user) {
      return null;
    }

    const passwordsMatch = await comparePasswords(password, user.password);

    if (!passwordsMatch) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
    } as User;
  }
}
