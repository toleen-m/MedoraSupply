// Configuration de Prisma 7 (migrations, seed, adresse de la base).
// Le nom « prisma.config.ts » est obligatoire : c'est le seul fichier que Prisma trouve tout seul,
// donc « npx prisma migrate deploy » et « npx prisma db seed » fonctionnent sans option --config.
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Neon : les migrations passent par la connexion directe (DATABASE_URL_UNPOOLED).
    // Une autre base PostgreSQL n'a qu'une adresse : on prend alors DATABASE_URL.
    // Si aucune des deux n'existe, env() arrête Prisma avec un message qui nomme la variable manquante.
    url: process.env.DATABASE_URL_UNPOOLED || env("DATABASE_URL"),
  },
});
