const bcrypt = require("bcryptjs");
const express = require("express");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const { authenticate, getJwtSecret } = require("../middleware/auth");
const User = require("../models/User");

const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1).max(100),
});

router.post("/register", async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const existingUser = await User.findOne({ email: input.email });

    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await User.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });

    return res.status(201).json(toAuthResponse(user));
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ message: "Please check the registration fields." });
    }

    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const user = await User.findOne({ email: input.email }).select("+passwordHash");

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);

    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    return res.json(toAuthResponse(user));
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ message: "Please check the login fields." });
    }

    return next(error);
  }
});

router.get("/me", authenticate, (req, res) => {
  res.json({ user: serializeUser(req.user) });
});

function toAuthResponse(user) {
  return {
    user: serializeUser(user),
    token: jwt.sign({ sub: user._id.toString() }, getJwtSecret(), {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }),
  };
}

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
  };
}

module.exports = router;

