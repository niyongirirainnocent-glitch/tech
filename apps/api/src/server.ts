import app from "./app";
import { config } from "./config";
import { prisma } from "./prisma";
import { ensureBucket } from "./services/storage";

async function start(): Promise<void> {
  await prisma.$connect();
  await ensureBucket();
  app.listen(config.PORT, () => {
    console.log(`Ireme Study API listening on port ${config.PORT}`);
  });
}

start().catch(async (error: unknown) => {
  console.error("API startup failed", error);
  await prisma.$disconnect();
  process.exitCode = 1;
});
