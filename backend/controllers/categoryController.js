const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Category = require("../models/Category");

const DEFAULT_CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Education",
  "Health",
  "Entertainment",
  "Bills",
  "Salary",
  "Business",
  "Other",
];

const DEFAULT_CATEGORY_METADATA = [
  { name: "Food", type: "expense", color: "#f97316", icon: "Utensils", isDefault: true },
  { name: "Transport", type: "expense", color: "#3b82f6", icon: "Car", isDefault: true },
  { name: "Shopping", type: "expense", color: "#ec4899", icon: "ShoppingBag", isDefault: true },
  { name: "Education", type: "expense", color: "#8b5cf6", icon: "GraduationCap", isDefault: true },
  { name: "Health", type: "expense", color: "#ef4444", icon: "HeartPulse", isDefault: true },
  { name: "Entertainment", type: "expense", color: "#eab308", icon: "Film", isDefault: true },
  { name: "Bills", type: "expense", color: "#64748b", icon: "Receipt", isDefault: true },
  { name: "Salary", type: "income", color: "#10b981", icon: "Briefcase", isDefault: true },
  { name: "Business", type: "income", color: "#14b8a6", icon: "TrendingUp", isDefault: true },
  { name: "Other", type: "both", color: "#6366f1", icon: "Tag", isDefault: true },
];

const extractOptionalUserId = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  try {
    const decoded = jwt.verify(authHeader.split(" ")[1], process.env.JWT_SECRET);
    return decoded.id || null;
  } catch {
    return null;
  }
};

const getCategories = async (req, res) => {
  try {
    const userId = extractOptionalUserId(req);
    if (!userId) {
      return res.json(DEFAULT_CATEGORIES);
    }

    const custom = await Category.find({ user: userId }).sort({ name: 1 });
    const names = Array.from(
      new Set([...DEFAULT_CATEGORIES, ...custom.map((c) => c.name)]),
    );
    res.json(names);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getCategoryDetails = async (req, res) => {
  try {
    const custom = await Category.find({ user: req.user.id }).sort({ name: 1 });
    res.json({
      defaultCategories: DEFAULT_CATEGORY_METADATA,
      customCategories: custom.map((c) => ({
        _id: c._id,
        name: c.name,
        type: c.type,
        icon: c.icon || "Tag",
        color: c.color,
        description: c.description || "",
        isDefault: false,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createCategory = async (req, res) => {
  try {
    const {
      name,
      type = "expense",
      icon = "Tag",
      color = "#283113",
      description = "",
    } = req.body;
    const trimmed = name.trim();

    if (
      DEFAULT_CATEGORIES.some((c) => c.toLowerCase() === trimmed.toLowerCase())
    ) {
      return res.status(400).json({ message: "Category already exists in defaults" });
    }

    const existing = await Category.findOne({
      user: req.user.id,
      name: {
        $regex: new RegExp(
          `^${trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          "i",
        ),
      },
    });
    if (existing) {
      return res.status(400).json({ message: "Custom category already exists" });
    }

    const category = await Category.create({
      user: req.user.id,
      name: trimmed,
      type,
      icon,
      color,
      description: description.trim(),
    });

    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid category ID" });
    }

    const deleted = await Category.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Custom category not found" });
    }

    res.json({ message: "Category deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = getCategories;
module.exports.getCategories = getCategories;
module.exports.getCategoryDetails = getCategoryDetails;
module.exports.createCategory = createCategory;
module.exports.deleteCategory = deleteCategory;
