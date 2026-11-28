import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { prisma } from "../prisma";

const router = Router();

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const search = z.string().trim().max(100).optional().parse(req.query.search);
    const institutions = await prisma.institution.findMany({
      where: search ? { name: { contains: search, mode: "insensitive" } } : undefined,
      select: { id: true, name: true, type: true, district: true },
      orderBy: { name: "asc" },
      take: 30
    });
    res.json({ institutions });
  } catch (error) {
    next(error);
  }
});

const createSchema = z.object({
  name: z.string().trim().min(3).max(160),
  type: z.enum(["secondary", "university", "other"]).default("other"),
  district: z.string().trim().max(100).optional()
});

router.post("/", requireAuth, validateBody(createSchema), async (req, res, next) => {
  try {
    const institution = await prisma.institution.create({ data: req.body });
    res.status(201).json({ institution });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      res.status(409).json({ error: "This institution already exists" });
      return;
    }
    next(error);
  }
});

export default router;
