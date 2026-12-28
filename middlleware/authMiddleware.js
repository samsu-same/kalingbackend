const jwt = require('jsonwebtoken');
const User = require('../model/UserSchema');

// Check login token from cookie
exports.authenticateToken = async (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        message: 'Unauthorized. Please login.'
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET_KEY
    );

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired token'
    });
  }
};

// Only admin can access
exports.authorizeAdmin = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: 'Invalid token payload'
      });
    }

    const admin = await User.findById(userId).select('role isBlocked');

    if (!admin || admin.role !== 'admin') {
      return res.status(403).json({
        message: 'Access denied. Admin only.'
      });
    }

    if (admin.isBlocked) {
      return res.status(403).json({
        message: 'Your account is blocked'
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
};