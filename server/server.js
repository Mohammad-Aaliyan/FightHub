
require("dotenv").config();

const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const teamRoutes = require("./routes/teamRoutes");
const adminRoutes = require("./routes/adminRoutes");
const crosswordRoutes = require("./routes/crosswordRoutes");
const adminCrosswordRoutes = require("./routes/adminCrosswordRoutes");
const adminCompetitionRoutes = require("./routes/adminCompetitionRoutes");
const adminTrickQuestionRoutes = require("./routes/adminTrickQuestionRoutes");

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;

const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);

app.use(helmet());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later."
  },
  skip: (req) => req.method === "OPTIONS"
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later."
  },
  skip: (req) =>
    req.method === "OPTIONS" ||
    (req.method === "GET" && req.path === "/me")
});

app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true
  }
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "FightHub Christmas API is running",
    database:
      mongoose.connection.readyState === 1
        ? "connected"
        : "disconnected"
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/admin", adminRoutes);

app.use("/api/crossword", crosswordRoutes);
app.use("/api/admin/crossword", adminCrosswordRoutes);

app.use("/api/admin/competitions", adminCompetitionRoutes);
app.use("/api/admin/trick-questions", adminTrickQuestionRoutes);

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from environment variables");
  }

  await connectDB();

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`FightHub server running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Server startup failed:", error);
  process.exit(1);
});

module.exports = { app, server, io };
