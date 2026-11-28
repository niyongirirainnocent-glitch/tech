import { NextFunction, Request, Response } from "express";
import { config } from "../config";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function enforceSameOrigin(req: Request, res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }
  const origin = req.get("origin");
  if (origin && origin !== config.WEB_ORIGIN) {
    res.status(403).json({ error: "Cross-origin request rejected" });
    return;
  }
  next();
}
