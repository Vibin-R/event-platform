import bcrypt from "bcryptjs";
import { Router } from "express";
import { endSession, requireOrganization, startSession } from "../middleware/auth.js";
import { saveImage, singleImage } from "../middleware/upload.js";
import { Organization } from "../models/Organization.js";
import { AppError } from "../utils/errors.js";
import { loginSchema, parse, signupSchema } from "../utils/schemas.js";

export const authRouter = Router();

authRouter.post("/signup", singleImage("logo"), async (req, res) => {
  const { password, ...data } = parse(signupSchema, req.body);
  const taken = () => new AppError(409, "An account with this email already exists", { email: "Already registered" });
  if (await Organization.exists({ email: data.email })) throw taken();

  const logoUrl = req.file ? await saveImage(req.file) : "";
  const organization = await Organization.create({
    ...data,
    logoUrl,
    passwordHash: await bcrypt.hash(password, 12),
  }).catch((error) => {
    throw error.code === 11000 ? taken() : error;
  });

  startSession(res, organization._id, "organization");
  res.status(201).json({ organization: organization.toProfile() });
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = parse(loginSchema, req.body);
  const organization = await Organization.findOne({ email }).select("+passwordHash");

  // Same message either way, so nobody can discover which emails have accounts.
  if (!organization || !(await bcrypt.compare(password, organization.passwordHash))) {
    throw new AppError(401, "Incorrect email or password");
  }
  if (!organization.isActive) throw new AppError(403, "This account has been deactivated");

  startSession(res, organization._id, "organization");
  res.json({ organization: organization.toProfile() });
});

authRouter.post("/logout", (req, res) => {
  endSession(res, "organization");
  res.status(204).end();
});

authRouter.get("/me", requireOrganization, (req, res) => {
  res.json({ organization: req.organization.toProfile() });
});
