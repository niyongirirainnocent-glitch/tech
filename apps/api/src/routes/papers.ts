import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { prisma } from "../prisma";
import { createDownloadUrl } from "../services/storage";

const router = Router();

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const filters = z.object({
      level: z.string().max(80).optional(),
      subject: z.string().max(120).optional(),
      year: z.coerce.number().int().min(1900).max(2200).optional(),
      type: z.string().max(80).optional()
    }).safeParse(req.query);
    if (!filters.success) {
      res.status(400).json({ error: "Invalid filters", details: filters.error.flatten() });
      return;
    }
    const viewer = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { educationLevel: true }
    });
    const level = filters.data.level || viewer?.educationLevel || undefined;
    const papers = await prisma.pastPaper.findMany({
      where: {
        ...(level ? { educationLevel: level } : {}),
        ...(filters.data.subject ? { subject: { contains: filters.data.subject, mode: "insensitive" as const } } : {}),
        ...(filters.data.year ? { year: filters.data.year } : {}),
        ...(filters.data.type ? { type: filters.data.type } : {})
      },
      include: { institution: { select: { name: true } } },
      orderBy: [{ year: "desc" }, { subject: "asc" }],
      take: 100
    });
    res.json({ papers });
  } catch (error) {
    next(error);
  }
});

router.get("/:paperId/download", requireAuth, async (req, res, next) => {
  try {
    const paperId = z.string().parse(req.params.paperId);
    const paper = await prisma.pastPaper.findUnique({ where: { id: paperId } });
    if (!paper) {
      res.status(404).json({ error: "Past paper not found" });
      return;
    }
    const url = await createDownloadUrl(paper.storageKey);
    await prisma.downloadLog.create({
      data: { userId: req.userId as string, pastPaperId: paper.id }
    });
    res.json({ url, expiresInSeconds: 600 });
  } catch (error) {
    next(error);
  }
});

export default router;
