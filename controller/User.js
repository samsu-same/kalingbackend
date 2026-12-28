
const mongoose = require('mongoose');
const User = require('../model/UserSchema');
const { Order } = require('../model/OrderSchema');


const User = require('../model/UserSchema');

exports.fetchAllUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const { search = '', status = 'all' } = req.query;

    const filter = {};

    if (search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');

      filter.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { phone: searchRegex }
      ];
    }

    // Is filter ke liye User schema mein isBlocked field honi chahiye.
    if (status === 'active') filter.isBlocked = false;
    if (status === 'blocked') filter.isBlocked = true;

    const [users, totalUsers] = await Promise.all([
      User.find(filter)
        .select('-password -resetPasswordToken')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      User.countDocuments(filter)
    ]);

    res.status(200).json({
      users,
      totalUsers,
      totalPages: Math.ceil(totalUsers / limit),
      currentPage: page
    });

  } catch (error) {
    console.error('Fetch all users error:', error);
    res.status(500).json({
      message: 'Failed to fetch users',
      error: error.message
    });
  }
};
// GET: Logged-in user's own profile
exports.fetchUserById = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .select('-password -resetPasswordToken');

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    res.status(200).json({
      user,
      message: 'User fetched successfully'
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// GET: All customers with pagination and search
exports.fetchAllUsers = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
    const search = req.query.search?.trim() || '';
    const status = req.query.status || 'all';

    const query = { role: 'user' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    if (status === 'active') {
      query.isBlocked = false;
    } else if (status === 'blocked') {
      query.isBlocked = true;
    }

    const totalUsers = await User.countDocuments(query);

    const users = await User.find(query)
      .select('-password -resetPasswordToken')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const userIds = users.map(user => user._id);

    const orderCounts = await Order.aggregate([
      { $match: { user: { $in: userIds } } },
      {
        $group: {
          _id: '$user',
          totalOrders: { $sum: 1 }
        }
      }
    ]);

    const countMap = new Map(
      orderCounts.map(item => [
        String(item._id),
        item.totalOrders
      ])
    );

    const usersWithOrders = users.map(user => ({
      ...user,
      totalOrders: countMap.get(String(user._id)) || 0
    }));

    res.status(200).json({
      users: usersWithOrders,
      totalUsers,
      totalPages: Math.ceil(totalUsers / limit),
      currentPage: page
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// GET: Single customer details
exports.getUserDetails = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const user = await User.findOne({
      _id: id,
      role: 'user'
    }).select('-password -resetPasswordToken');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH: Update customer details
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const allowedFields = ['name', 'email', 'phone', 'addresses'];
    const updateData = {};

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: 'No valid fields to update'
      });
    }

    const user = await User.findOneAndUpdate(
      { _id: id, role: 'user' },
      { $set: updateData },
      { new: true, runValidators: true }
    ).select('-password -resetPasswordToken');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      user,
      message: 'User updated successfully'
    });
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 400).json({
      message: error.code === 11000
        ? 'Email already exists'
        : error.message
    });
  }
};

// PATCH: Block or unblock customer
exports.toggleBlockUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { isBlocked } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    if (typeof isBlocked !== 'boolean') {
      return res.status(400).json({
        message: 'isBlocked must be true or false'
      });
    }

    const user = await User.findOneAndUpdate(
      { _id: id, role: 'user' },
      { $set: { isBlocked } },
      { new: true }
    ).select('-password -resetPasswordToken');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      user,
      message: isBlocked ? 'User blocked successfully' : 'User unblocked successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE: Delete customer account
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const user = await User.findOneAndDelete({
      _id: id,
      role: 'user'
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      message: 'User deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET: Particular customer's order history
exports.fetchUserOrders = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const user = await User.findOne({
      _id: id,
      role: 'user'
    }).select('_id');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const orders = await Order.find({ user: id })
      .sort({ createdAt: -1 });

    res.status(200).json({
      orders,
      totalOrders: orders.length,
      message: 'User orders fetched successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
