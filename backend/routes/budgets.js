const express = require("express");

const router = express.Router();

const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { budgetSchema } = require("../validations/budgetValidation");
const {
  getBudgets,
  upsertBudget,
  deleteBudget,
} = require("../controllers/budgetController");

router.use(auth);

router.get("/", getBudgets);
router.post("/", validate(budgetSchema), upsertBudget);
router.put("/", validate(budgetSchema), upsertBudget);
router.delete("/:id", deleteBudget);

module.exports = router;

