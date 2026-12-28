
const jwt = require('jsonwebtoken');
const User = require('../model/UserSchema');

// Verify login token from cookie
exports.authenticateToken = async (req, res, next) => {
  try {
   const token = req.cookies?.token || req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        message: 'Unauthorized. Please login.'
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET_KEY
    );

    if (!decoded.userId) {
      return res.status(401).json({
        message: 'Invalid token payload'
      });
    }

    const user = await User.findById(decoded.userId)
      .select('role isBlocked');

    if (!user) {
      return res.status(401).json({
        message: 'User not found'
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        message: 'Your account has been blocked'
      });
    }

    req.user = decoded;
    req.currentUser = user;

    next();
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired token'
    });
  }
};

// Allow only admin
exports.authorizeAdmin = (req, res, next) => {
  if (!req.currentUser || req.currentUser.role !== 'admin') {
    return res.status(403).json({
      message: 'Access denied. Admin only.'
    });
  }

  next();
};
