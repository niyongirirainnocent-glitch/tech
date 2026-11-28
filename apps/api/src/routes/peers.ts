import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { prisma } from "../prisma";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const viewer = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, isVerified: true, institutionId: true, fieldOfStudy: true }
    });
    if (!viewer) {
      res.status(404).json({ error: "Account not found" });
      return;
    }
    if (!viewer.institutionId && !viewer.fieldOfStudy) {
      res.json({ peers: [] });
      return;
    }
    const peers = await prisma.user.findMany({
      where: {
        id: { not: viewer.id },
        ...(viewer.institutionId ? { institutionId: viewer.institutionId } : {}),
        ...(viewer.fieldOfStudy ? { fieldOfStudy: viewer.fieldOfStudy } : {})
      },
      select: {
        id: true,
        fullName: true,
        institution: { select: { name: true } },
        fieldOfStudy: true,
        educationLevel: true,
        sharePhone: true,
        phone: true
      },
      take: 50
    });

    const visiblePeers = peers.map((peer) => ({
      id: peer.id,
      fullName: peer.fullName,
      institution: peer.institution?.name ?? null,
      fieldOfStudy: peer.fieldOfStudy,
      educationLevel: peer.educationLevel,
      phone: viewer.isVerified && peer.sharePhone ? peer.phone : null
    }));
    const phoneVisibleIds = visiblePeers.filter((peer) => peer.phone !== null).map((peer) => peer.id);
    if (phoneVisibleIds.length > 0) {
      await prisma.auditLog.createMany({
        data: phoneVisibleIds.map((targetUserId) => ({
          actorId: viewer.id,
          targetUserId,
          action: "PHONE_NUMBER_VIEWED",
          metadata: { source: "peer_discovery" },
          ipAddress: req.ip
        }))
      });
    }
    res.json({ peers: visiblePeers });
  } catch (error) {
    next(error);
  }
});

const connectionSchema = z.object({ recipientId: z.string().min(1) });
router.post("/connections", validateBody(connectionSchema), async (req, res, next) => {
  try {
    if (req.body.recipientId === req.userId) {
      res.status(400).json({ error: "You cannot connect with yourself" });
      return;
    }
    const connection = await prisma.connection.create({
      data: { requesterId: req.userId as string, recipientId: req.body.recipientId }
    });
    res.status(201).json({ connection });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      res.status(409).json({ error: "A connection request already exists" });
      return;
    }
    next(error);
  }
});

const connectionStatusSchema = z.object({ status: z.enum(["ACCEPTED", "DECLINED"]) });
router.patch("/connections/:connectionId", validateBody(connectionStatusSchema), async (req, res, next) => {
  try {
    const connectionId = z.string().parse(req.params.connectionId);
    const connection = await prisma.connection.findFirst({
      where: { id: connectionId, recipientId: req.userId, status: "PENDING" }
    });
    if (!connection) {
      res.status(404).json({ error: "Pending connection request not found" });
      return;
    }
    const updated = await prisma.connection.update({
      where: { id: connection.id },
      data: { status: req.body.status }
    });
    res.json({ connection: updated });
  } catch (error) {
    next(error);
  }
});

const reportSchema = z.object({
  reason: z.string().trim().min(3).max(80),
  details: z.string().trim().max(2000).optional()
});
router.post("/:userId/report", validateBody(reportSchema), async (req, res, next) => {
  try {
    const targetUserId = z.string().parse(req.params.userId);
    if (targetUserId === req.userId) {
      res.status(400).json({ error: "You cannot report your own account" });
      return;
    }
    const report = await prisma.report.create({
      data: {
        reporterId: req.userId as string,
        targetUserId,
        reason: req.body.reason,
        details: req.body.details
      },
      select: { id: true, status: true, createdAt: true }
    });
    res.status(201).json({ report });
  } catch (error) {
    next(error);
  }
});

export default router;
