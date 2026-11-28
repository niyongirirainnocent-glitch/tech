import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { config } from "./config";
import { auditRequests } from "./middleware/audit";
import { enforceSameOrigin } from "./middleware/csrf";
import { errorHandler, notFound } from "./middleware/errors";
import authRoutes from "./routes/auth";
import institutionRoutes from "./routes/institutions";
import paperRoutes from "./routes/papers";
import peerRoutes from "./routes/peers";
import privacyRoutes from "./routes/privacy";

const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: config.WEB_ORIGIN, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(enforceSameOrigin);
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false
}));
app.use(auditRequests);

app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/institutions", institutionRoutes);
app.use("/api/privacy", privacyRoutes);
app.use("/api/papers", paperRoutes);
app.use("/api/peers", peerRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
