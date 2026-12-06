import { defineConfig } from 'prisma/config';
import { buildDatabaseUrl } from './src/prisma/database-url';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    seed: 'ts-node prisma/seed/seed.ts',
  },
  datasource: {
    url: buildDatabaseUrl(),
  },
});
