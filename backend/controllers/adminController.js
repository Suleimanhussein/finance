const mongoose = require("mongoose");
const User = require("../models/User");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const Category = require("../models/Category");

const roundMoney = (val) => Math.round((Number(val) || 0) * 100) / 100;

const adminOverview = async (req, res) => {
  try {
    const [totalUsers, totalTransactions, topCategories, volumeAgg, recentUsers] =
      await Promise.all([
        User.countDocuments(),
        Transaction.countDocuments(),
        Transaction.aggregate([
          { $match: { type: "expense" } },
          {
            $group: {
              _id: "$category",
              totalSpent: { $sum: "$amount" },
              count: { $sum: 1 },
            },
          },
          { $sort: { totalSpent: -1 } },
          { $limit: 5 },
        ]),
        Transaction.aggregate([
          {
            $group: {
              _id: "$type",
              total: { $sum: "$amount" },
            },
          },
        ]),
        User.find().select("-password").sort({ createdAt: -1 }).limit(5),
      ]);

    let totalIncome = 0;
    let totalExpenses = 0;
    volumeAgg.forEach((row) => {
      if (row._id === "income") totalIncome = roundMoney(row.total);
      if (row._id === "expense") totalExpenses = roundMoney(row.total);
    });

    res.json({
      totalUsers,
      totalTransactions,
      totalIncome,
      totalExpenses,
      netVolume: roundMoney(totalIncome - totalExpenses),
      topCategories: topCategories.map((c) => ({
        _id: c._id,
        totalSpent: roundMoney(c.totalSpent),
        count: c.count,
      })),
      recentUsers,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getUsers = async (req, res) => {
  try {
    const [users, txStats] = await Promise.all([
      User.find().select("-password").sort({ createdAt: -1 }),
      Transaction.aggregate([
        {
          $group: {
            _id: "$user",
            transactionCount: { $sum: 1 },
            totalVolume: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    const statsMap = new Map(
      txStats.map((s) => [
        String(s._id),
        {
          transactionCount: s.transactionCount,
          totalVolume: roundMoney(s.totalVolume),
        },
      ]),
    );

    const enrichedUsers = users.map((u) => {
      const stats = statsMap.get(String(u._id)) || {
        transactionCount: 0,
        totalVolume: 0,
      };
      return {
        _id: u._id,
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        currency: u.currency || "USD",
        profilePicture: u.profilePicture || "",
        createdAt: u.createdAt,
        transactionCount: stats.transactionCount,
        totalVolume: stats.totalVolume,
      };
    });

    res.json(enrichedUsers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({ message: "Role must be 'user' or 'admin'" });
    }

    if (id === req.user.id && role !== "admin") {
      return res.status(400).json({ message: "You cannot demote your own admin account" });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true, runValidators: true },
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ message: "User role updated", user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (id === req.user.id) {
      return res.status(400).json({ message: "You cannot delete your own account from admin panel" });
    }

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "User not found" });
    }

    await Promise.all([
      Transaction.deleteMany({ user: id }),
      Budget.deleteMany({ user: id }),
      Category.deleteMany({ user: id }),
    ]);

    res.json({ message: "User and associated records deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = adminOverview;
module.exports.adminOverview = adminOverview;
module.exports.getUsers = getUsers;
module.exports.updateUserRole = updateUserRole;
module.exports.deleteUser = deleteUser;
