import { NextFunction, Request, Response } from "express";
import { prisma } from "../prisma";

export function auditRequests(req: Request, res: Response, next: NextFunction): void {
  res.on("finish", () => {
    if (req.path === "/health") return;
    prisma.auditLog.create({
      data: {
        actorId: req.path === "/api/privacy/delete" ? undefined : req.userId,
        action: "HTTP_REQUEST",
        metadata: { method: req.method, path: req.path, statusCode: res.statusCode },
        ipAddress: req.path === "/api/privacy/delete" ? undefined : req.ip
      }
    }).catch((error: unknown) => console.error("Request audit logging failed", error));
  });
  next();
}
