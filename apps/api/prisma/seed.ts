import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const institutions = [
    { name: "Lycée de Kigali", type: "secondary", district: "Nyarugenge" },
    { name: "Petit Séminaire Saint Léon de Kabgayi", type: "secondary", district: "Muhanga" },
    { name: "University of Rwanda", type: "university", district: "Huye" },
    { name: "African Leadership University", type: "university", district: "Gasabo" }
  ];

  for (const institution of institutions) {
    await prisma.institution.upsert({
      where: { name: institution.name },
      update: institution,
      create: institution
    });
  }
}

main()
  .catch((error: unknown) => {
    console.error("Database seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
