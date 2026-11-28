import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { config } from "../config";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { prisma } from "../prisma";

const router = Router();

router.get("/export", requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        dateOfBirth: true,
        isVerified: true,
        institutionId: true,
        educationLevel: true,
        fieldOfStudy: true,
        sharePhone: true,
        privacyPolicyVersion: true,
        termsVersion: true,
        parentConsentAttestedAt: true,
        parentGuardianEmail: true,
        createdAt: true,
        updatedAt: true,
        institution: true,
        consents: true,
        downloads: { include: { pastPaper: true } },
        sentConnections: true,
        receivedConnections: true,
        reportsFiled: true,
        reportsAgainst: true
      }
    });
    if (!user) {
      res.status(404).json({ error: "Account not found" });
      return;
    }
    const auditLogs = await prisma.auditLog.findMany({
      where: { OR: [{ actorId: user.id }, { targetUserId: user.id }] },
      orderBy: { createdAt: "asc" }
    });
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Disposition", 'attachment; filename="ireme-study-data-export.json"');
    res.json({ exportedAt: new Date().toISOString(), data: { ...user, auditLogs } });
  } catch (error) {
    next(error);
  }
});

const withdrawSchema = z.object({ confirm: z.literal(true) });
router.post("/consents/phone/withdraw", requireAuth, validateBody(withdrawSchema), async (req, res, next) => {
  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: req.userId }, data: { sharePhone: false } });
      await tx.consentRecord.create({
        data: {
          userId: req.userId as string,
          category: "PHONE_SHARING",
          policyVersion: config.PRIVACY_POLICY_VERSION,
          granted: false,
          withdrawnAt: new Date()
        }
      });
    });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

const deleteSchema = z.object({
  confirmEmail: z.string().email().transform((value) => value.toLowerCase())
});
router.delete("/delete", requireAuth, validateBody(deleteSchema), async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, email: true }
    });
    if (!user) {
      res.status(404).json({ error: "Account not found" });
      return;
    }
    if (user.email !== req.body.confirmEmail) {
      res.status(400).json({ error: "Confirmation email does not match the account" });
      return;
    }
    await prisma.$transaction(async (tx) => {
      await tx.auditLog.updateMany({
        where: { OR: [{ actorId: user.id }, { targetUserId: user.id }] },
        data: { actorId: null, targetUserId: null, ipAddress: null, metadata: Prisma.DbNull }
      });
      await tx.report.updateMany({
        where: { targetUserId: user.id },
        data: { targetUserId: null, details: null }
      });
      await tx.user.delete({ where: { id: user.id } });
    });
    res.clearCookie("ireme_session", {
      httpOnly: true,
      secure: config.COOKIE_SECURE,
      sameSite: "strict",
      path: "/"
    });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
