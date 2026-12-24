
const jwt = require("jsonwebtoken");

const requireAdminVerification = (req, res, next) => {
  try {
    const token = req.cookies.fighthub_admin_token;

    if (!token) {
      return res.status(403).json({
        success: false,
        message: "Admin verification required."
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (
      decoded.adminAccess !== true ||
      decoded.id !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "Admin verification required."
      });
    }

    next();
  } catch {
    return res.status(403).json({
      success: false,
      message: "Admin verification expired. Verify again."
    });
  }
};

module.exports = { requireAdminVerification };
