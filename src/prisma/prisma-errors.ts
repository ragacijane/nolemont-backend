import { Prisma } from '@prisma/client';

export const PRISMA_UNIQUE_CONSTRAINT_FAILED = 'P2002';
export const PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED = 'P2003';
export const PRISMA_RECORD_NOT_FOUND = 'P2025';

export function isPrismaError(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}
