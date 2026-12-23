const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },

    type: {
      type: String,
      enum: ["income", "expense", "both"],
      default: "expense",
    },

    icon: {
      type: String,
      default: "Tag",
      trim: true,
      maxlength: 40,
    },

    color: {
      type: String,
      default: "#283113",
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 240,
    },
  },
  { timestamps: true },
);

categorySchema.index({ user: 1, name: 1 }, { unique: true });

module.exports = mongoose.model("Category", categorySchema);
