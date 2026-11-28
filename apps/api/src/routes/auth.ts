import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { config } from "../config";
import { clearAuthCookie, requireAuth, setAuthCookie } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { prisma } from "../prisma";

const router = Router();
const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many authentication attempts; try again later" }
});
const signupSchema = z.object({
  email: z.string().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(10).max(128),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(32).optional(),
  dateOfBirth: z.string().date().refine((value) => value <= new Date().toISOString().slice(0, 10), "Date of birth cannot be in the future"),
  institutionId: z.string().optional(),
  educationLevel: z.string().trim().max(80).optional(),
  fieldOfStudy: z.string().trim().max(120).optional(),
  sharePhone: z.boolean().default(false),
  privacyConsent: z.literal(true),
  termsConsent: z.literal(true),
  parentGuardianConsent: z.boolean().default(false),
  parentGuardianEmail: z.string().email().max(254).optional()
});

const loginSchema = z.object({
  email: z.string().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128)
});

function isUnderSixteen(birthDate: Date, now = new Date()): boolean {
  const sixteenthBirthday = new Date(birthDate);
  sixteenthBirthday.setFullYear(sixteenthBirthday.getFullYear() + 16);
  return now < sixteenthBirthday;
}

router.post("/signup", loginRateLimit, validateBody(signupSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof signupSchema>;
    const dateOfBirth = new Date(`${body.dateOfBirth}T00:00:00.000Z`);
    const underSixteen = isUnderSixteen(dateOfBirth);
    if (underSixteen && (!body.parentGuardianConsent || !body.parentGuardianEmail)) {
      res.status(400).json({ error: "Parent or guardian consent and contact email are required for users under 16" });
      return;
    }
    if (body.sharePhone && !body.phone) {
      res.status(400).json({ error: "A phone number is required to opt in to phone sharing" });
      return;
    }

    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: body.email,
          passwordHash,
          fullName: body.fullName,
          phone: body.phone,
          dateOfBirth,
          institutionId: body.institutionId,
          educationLevel: body.educationLevel,
          fieldOfStudy: body.fieldOfStudy,
          sharePhone: body.sharePhone,
          privacyPolicyVersion: config.PRIVACY_POLICY_VERSION,
          termsVersion: config.TERMS_VERSION,
          parentConsentAttestedAt: underSixteen ? new Date() : null,
          parentGuardianEmail: underSixteen ? body.parentGuardianEmail : null
        },
        select: { id: true, email: true, fullName: true }
      });

      await tx.consentRecord.createMany({
        data: [
          {
            userId: created.id,
            category: "PRIVACY_POLICY",
            policyVersion: config.PRIVACY_POLICY_VERSION,
            granted: true
          },
          {
            userId: created.id,
            category: "TERMS",
            policyVersion: config.TERMS_VERSION,
            granted: true
          },
          {
            userId: created.id,
            category: "PHONE_SHARING",
            policyVersion: config.PRIVACY_POLICY_VERSION,
            granted: body.sharePhone
          },
          ...(underSixteen ? [{
            userId: created.id,
            category: "PARENTAL_CONSENT_ATTESTATION",
            policyVersion: config.PRIVACY_POLICY_VERSION,
            granted: true
          }] : [])
        ]
      });
      return created;
    });

    setAuthCookie(res, user.id);
    res.status(201).json({ user });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      res.status(409).json({ error: "An account with this email already exists" });
      return;
    }
    next(error);
  }
});

router.post("/login", loginRateLimit, validateBody(loginSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof loginSchema>;
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    const validPassword = user ? await bcrypt.compare(body.password, user.passwordHash) : false;
    if (!user || !validPassword) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }
    setAuthCookie(res, user.id);
    res.json({
      user: { id: user.id, email: user.email, fullName: user.fullName }
    });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.status(204).end();
});

router.get("/me", requireAuth, async (req, res, next) => {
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
        parentConsentAttestedAt: true,
        institution: { select: { id: true, name: true } }
      }
    });
    if (!user) {
      clearAuthCookie(res);
      res.status(401).json({ error: "Account no longer exists" });
      return;
    }
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(32).nullable().optional(),
  institutionId: z.string().nullable().optional(),
  educationLevel: z.string().trim().max(80).nullable().optional(),
  fieldOfStudy: z.string().trim().max(120).nullable().optional(),
  sharePhone: z.boolean().optional()
}).refine((value) => Object.keys(value).length > 0, "Provide at least one profile field");

router.patch("/profile", requireAuth, validateBody(profileSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof profileSchema>;
    if (body.sharePhone === true) {
      const current = await prisma.user.findUnique({ where: { id: req.userId }, select: { phone: true } });
      const resultingPhone = body.phone === undefined ? current?.phone : body.phone;
      if (!resultingPhone) {
        res.status(400).json({ error: "A phone number is required to opt in to phone sharing" });
        return;
      }
    }
    const { sharePhone, ...profile } = body;
    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: req.userId },
        data: {
          ...profile,
          ...(sharePhone === undefined ? {} : { sharePhone })
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          institutionId: true,
          educationLevel: true,
          fieldOfStudy: true,
          sharePhone: true
        }
      });
      if (sharePhone !== undefined) {
        await tx.consentRecord.create({
          data: {
            userId: updated.id,
            category: "PHONE_SHARING",
            policyVersion: config.PRIVACY_POLICY_VERSION,
            granted: sharePhone,
            withdrawnAt: sharePhone ? null : new Date()
          }
        });
      }
      return updated;
    });
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

export default router;
