const mongoose = require("mongoose");
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");

const roundMoney = (val) => Math.round((Number(val) || 0) * 100) / 100;

const getBudgets = async (req, res) => {
  try {
    const now = new Date();
    const year = Number(req.query.year) || now.getUTCFullYear();
    const month = Number(req.query.month) || now.getUTCMonth() + 1;

    if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
      return res.status(400).json({ message: "Please provide a valid year and month" });
    }

    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 1));
    const userObjectId = new mongoose.Types.ObjectId(req.user.id);

    const [budgets, monthExpenses] = await Promise.all([
      Budget.find({
        user: req.user.id,
        $or: [
          { year, month },
          { startDate: { $lt: endDate }, endDate: { $gte: startDate } },
        ],
      }).sort({ category: 1 }),
      Transaction.find({
        user: userObjectId,
        type: "expense",
      }).select("category amount date"),
    ]);

    const spentInRange = (category, rangeStart, rangeEnd) => {
      let total = 0;
      for (const tx of monthExpenses) {
        if (
          tx.category === category &&
          tx.date >= rangeStart &&
          tx.date < rangeEnd
        ) {
          total += tx.amount;
        }
      }
      return roundMoney(total);
    };

    const enriched = budgets.map((b) => {
      const rangeStart = b.startDate ? new Date(b.startDate) : startDate;
      const rangeEnd = b.endDate
        ? new Date(
            Date.UTC(
              b.endDate.getUTCFullYear(),
              b.endDate.getUTCMonth(),
              b.endDate.getUTCDate() + 1,
            ),
          )
        : endDate;

      const spent = spentInRange(b.category, rangeStart, rangeEnd);
      const remaining = roundMoney(b.limit - spent);
      const percentUsed = b.limit > 0 ? Math.round((spent / b.limit) * 1000) / 10 : 0;
      let status = "ok";
      if (percentUsed >= 100) status = "exceeded";
      else if (percentUsed >= 80) status = "warning";

      return {
        _id: b._id,
        name: b.name || `${b.category} Budget`,
        category: b.category,
        limit: b.limit,
        month: b.month,
        year: b.year,
        startDate: b.startDate || startDate,
        endDate:
          b.endDate ||
          new Date(Date.UTC(year, month, 0, 23, 59, 59, 999)),
        spent,
        remaining,
        percentUsed,
        status,
      };
    });

    let totalMonthExpenses = 0;
    for (const tx of monthExpenses) {
      if (tx.date >= startDate && tx.date < endDate) {
        totalMonthExpenses += tx.amount;
      }
    }
    totalMonthExpenses = roundMoney(totalMonthExpenses);

    const totalBudgeted = roundMoney(enriched.reduce((acc, b) => acc + b.limit, 0));
    const totalBudgetSpent = roundMoney(enriched.reduce((acc, b) => acc + b.spent, 0));

    res.json({
      year,
      month,
      budgets: enriched,
      summary: {
        totalBudgeted,
        totalBudgetSpent,
        totalMonthExpenses,
        remainingBudget: roundMoney(totalBudgeted - totalBudgetSpent),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const upsertBudget = async (req, res) => {
  try {
    const { category, limit, name, startDate, endDate } = req.body;
    const now = new Date();

    const parsedStart = startDate ? new Date(startDate) : null;
    const parsedEnd = endDate ? new Date(endDate) : null;

    const month =
      req.body.month ||
      (parsedStart ? parsedStart.getUTCMonth() + 1 : now.getUTCMonth() + 1);
    const year =
      req.body.year ||
      (parsedStart ? parsedStart.getUTCFullYear() : now.getUTCFullYear());

    const resolvedStart =
      parsedStart || new Date(Date.UTC(year, month - 1, 1));
    const resolvedEnd =
      parsedEnd || new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
    const resolvedName = (name && name.trim()) || `${category.trim()} Budget`;

    const budget = await Budget.findOneAndUpdate(
      {
        user: req.user.id,
        category: category.trim(),
        month,
        year,
      },
      {
        user: req.user.id,
        name: resolvedName,
        category: category.trim(),
        limit,
        month,
        year,
        startDate: resolvedStart,
        endDate: resolvedEnd,
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      },
    );

    res.status(201).json(budget);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteBudget = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid budget ID" });
    }

    const budget = await Budget.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!budget) {
      return res.status(404).json({ message: "Budget not found" });
    }

    res.json({ message: "Budget deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getBudgets,
  upsertBudget,
  deleteBudget,
};
