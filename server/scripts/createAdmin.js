
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/User");

const createAdmins = async () => {
  try {
    const usernames = process.env.ADMIN_DISCORD_USERNAMES
      ?.split(",")
      .map((username) =>
        username.trim().replace(/^@/, "").toLowerCase()
      )
      .filter(Boolean);

    if (!usernames || usernames.length === 0) {
      throw new Error("ADMIN_DISCORD_USERNAMES is missing from .env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    for (const username of usernames) {
      const admin = await User.findOneAndUpdate(
        { discordUsername: username },
        {
          $set: {
            discordUsername: username,
            role: "admin",
            isActive: true
          }
        },
        {
          new: true,
          upsert: true,
          runValidators: true
        }
      );

      console.log(`Admin account ready: @${admin.discordUsername}`);
    }
  } catch (error) {
    console.error("Admin setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmins();
