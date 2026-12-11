// Client Prisma unique : lit DATABASE_URL, donc côté serveur seulement.
import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";
import { envBase } from "@/lib/env";

const globalPourPrisma = globalThis as unknown as { prisma: PrismaClient};

function creerClient(){
    const adapter = new PrismaPg({
        connectionString : envBase().DATABASE_URL
    });
    return new PrismaClient({ adapter });
}

export const prisma = globalPourPrisma.prisma ?? creerClient();

if (process.env.NODE_ENV !== "production"){
    globalPourPrisma.prisma = prisma;
}
