const express = require("express");

const router = express.Router();

const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { categorySchema } = require("../validations/categoryValidation");
const {
  getCategories,
  getCategoryDetails,
  createCategory,
  deleteCategory,
} = require("../controllers/categoryController");

router.get("/", getCategories);
router.get("/details", auth, getCategoryDetails);
router.post("/", auth, validate(categorySchema), createCategory);
router.delete("/:id", auth, deleteCategory);

module.exports = router;
