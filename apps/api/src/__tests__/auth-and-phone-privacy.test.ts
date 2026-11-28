import request from "supertest";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import app from "../app";
import { prisma } from "../prisma";
import { config } from "../config";

jest.mock("../prisma", () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn()
    },
    auditLog: {
      create: jest.fn().mockResolvedValue({}),
      createMany: jest.fn().mockResolvedValue({ count: 1 })
    }
  }
}));

const sessionCookie = (userId: string): string => {
  const token = jwt.sign({ sub: userId }, config.JWT_SECRET);
  return `ireme_session=${token}`;
};

describe("authentication", () => {
  it("authenticates with a valid password and issues an httpOnly session cookie", async () => {
    jest.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: "student-1",
      email: "student@example.rw",
      fullName: "Student One",
      passwordHash: "hashed-password"
    } as never);
    jest.spyOn(bcrypt, "compare").mockResolvedValueOnce(true as never);

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "STUDENT@example.rw", password: "correct-password" });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe("student@example.rw");
    expect(response.headers["set-cookie"][0]).toContain("HttpOnly");
    expect(response.headers["set-cookie"][0]).toContain("ireme_session=");
  });

  it("rejects malformed login input before database access", async () => {
    const response = await request(app).post("/api/auth/login").send({ email: "not-an-email", password: "" });
    expect(response.status).toBe(400);
  });

  it("requires parent or guardian consent for an under-16 signup", async () => {
    const response = await request(app).post("/api/auth/signup").send({
      email: "young-student@example.rw",
      password: "a-secure-password",
      fullName: "Young Student",
      dateOfBirth: "2015-05-01",
      privacyConsent: true,
      termsConsent: true
    });
    expect(response.status).toBe(400);
    expect(response.body.error).toContain("Parent or guardian consent");
  });
});

describe("peer phone privacy", () => {
  beforeEach(() => {
    jest.mocked(prisma.auditLog.createMany).mockClear();
  });

  it("reveals and audits an opted-in peer phone only to a verified viewer", async () => {
    jest.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: "verified-viewer",
      isVerified: true,
      institutionId: "school-1",
      fieldOfStudy: "Sciences"
    } as never);
    jest.mocked(prisma.user.findMany).mockResolvedValueOnce([{
      id: "peer-1",
      fullName: "Peer One",
      institution: { name: "Lycée de Kigali" },
      fieldOfStudy: "Sciences",
      educationLevel: "S6",
      sharePhone: true,
      phone: "+250788000000"
    }] as never);

    const response = await request(app)
      .get("/api/peers")
      .set("Cookie", sessionCookie("verified-viewer"));

    expect(response.status).toBe(200);
    expect(response.body.peers[0].phone).toBe("+250788000000");
    expect(prisma.auditLog.createMany).toHaveBeenCalledWith(expect.objectContaining({
      data: [expect.objectContaining({ action: "PHONE_NUMBER_VIEWED", targetUserId: "peer-1" })]
    }));
  });

  it("never reveals an opted-in phone to an unverified viewer", async () => {
    jest.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: "unverified-viewer",
      isVerified: false,
      institutionId: "school-1",
      fieldOfStudy: "Sciences"
    } as never);
    jest.mocked(prisma.user.findMany).mockResolvedValueOnce([{
      id: "peer-2",
      fullName: "Peer Two",
      institution: { name: "UR" },
      fieldOfStudy: "Sciences",
      educationLevel: "S6",
      sharePhone: true,
      phone: "+250788000001"
    }] as never);

    const response = await request(app)
      .get("/api/peers")
      .set("Cookie", sessionCookie("unverified-viewer"));

    expect(response.status).toBe(200);
    expect(response.body.peers[0].phone).toBeNull();
    expect(prisma.auditLog.createMany).not.toHaveBeenCalled();
  });

  it("does not reveal or audit a peer phone when that peer has not opted in", async () => {
    jest.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: "verified-viewer",
      isVerified: true,
      institutionId: "school-1",
      fieldOfStudy: "Sciences"
    } as never);
    jest.mocked(prisma.user.findMany).mockResolvedValueOnce([{
      id: "peer-3",
      fullName: "Peer Three",
      institution: { name: "UR" },
      fieldOfStudy: "Sciences",
      educationLevel: "S6",
      sharePhone: false,
      phone: "+250788000002"
    }] as never);

    const response = await request(app)
      .get("/api/peers")
      .set("Cookie", sessionCookie("verified-viewer"));

    expect(response.status).toBe(200);
    expect(response.body.peers[0].phone).toBeNull();
    expect(prisma.auditLog.createMany).not.toHaveBeenCalled();
  });
});
