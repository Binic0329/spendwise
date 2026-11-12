import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Client generation and the current static build do not need a database.
  datasource: { url: process.env.DATABASE_URL },
});
