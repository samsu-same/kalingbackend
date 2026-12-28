
const express = require('express');
const router = express.Router();

const {
  fetchUserById,
  updateUser,
  fetchAllUsers,
  getUserDetails,
  toggleBlockUser,
  deleteUser,
  fetchUserOrders
} = require('../controller/User');

const {
  authenticateToken,
  authorizeAdmin
} = require('../middlleware/authenticateToken');

// Existing user's own profile
router.get('/user', authenticateToken, fetchUserById);

// Admin-only user management APIs
router.get('/all', authenticateToken, authorizeAdmin, fetchAllUsers);

router.get('/:id/orders', authenticateToken, authorizeAdmin, fetchUserOrders);

router.get('/:id', authenticateToken, authorizeAdmin, getUserDetails);

router.patch('/:id', authenticateToken, authorizeAdmin, updateUser);

router.patch('/:id/block', authenticateToken, authorizeAdmin, toggleBlockUser);

router.delete('/:id', authenticateToken, authorizeAdmin, deleteUser);

exports.router = router;
