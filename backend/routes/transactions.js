const express = require("express");

const router = express.Router();

const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  transactionSchema,
  updateTransactionSchema,
} = require("../validations/transactionValidation");

const {
  addTransaction,
  getTransactions,
  getTransactionById,
  monthlySummary,
  getAnalytics,
  exportTransactionsCsv,
  updateTransaction,
  deleteTransaction,
} = require("../controllers/transactionController");

router.use(auth);

/**
 * @swagger
 * tags:
 *   name: Transactions
 *   description: Income and Expense management
 */

/**
 * @swagger
 * /transactions:
 *   post:
 *     summary: Create a transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Transaction created
 */
router.post("/", validate(transactionSchema), addTransaction);

/**
 * @swagger
 * /transactions:
 *   get:
 *     summary: List user transactions (supports search, filters, sorting, and pagination)
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Transactions list
 */
router.get("/", getTransactions);

/**
 * @swagger
 * /transactions/monthly-summary:
 *   get:
 *     summary: Get income, expense, and category summary for a month
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: month
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Monthly summary
 */
router.get("/monthly-summary", monthlySummary);

/**
 * @swagger
 * /transactions/analytics:
 *   get:
 *     summary: Get all-time totals, multi-month cashflow trend, and category breakdowns
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Analytics summary
 */
router.get("/analytics", getAnalytics);

/**
 * @swagger
 * /transactions/export:
 *   get:
 *     summary: Export filtered transactions as CSV
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: CSV file download
 */
router.get("/export", exportTransactionsCsv);

router.get("/:id", getTransactionById);

router.put("/:id", validate(updateTransactionSchema), updateTransaction);

router.delete("/:id", deleteTransaction);

module.exports = router;
