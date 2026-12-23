const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");

const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildTransactionFilter = (userId, query) => {
  const filter = { user: new mongoose.Types.ObjectId(userId) };

  if (query.type && ["income", "expense"].includes(query.type)) {
    filter.type = query.type;
  }

  if (query.category && query.category !== "all") {
    filter.category = query.category;
  }

  if (query.paymentMethod && query.paymentMethod !== "all") {
    filter.paymentMethod = query.paymentMethod;
  }

  if (query.search && query.search.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), "i");
    filter.$or = [{ title: regex }, { notes: regex }, { category: regex }];
  }

  if (query.month && query.year) {
    const year = Number(query.year);
    const month = Number(query.month);
    if (Number.isInteger(year) && Number.isInteger(month) && month >= 1 && month <= 12) {
      filter.date = {
        $gte: new Date(Date.UTC(year, month - 1, 1)),
        $lt: new Date(Date.UTC(year, month, 1)),
      };
    }
  } else if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) {
      const start = new Date(query.startDate);
      if (!Number.isNaN(start.getTime())) filter.date.$gte = start;
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      if (!Number.isNaN(end.getTime())) {
        end.setUTCHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }
    if (Object.keys(filter.date).length === 0) {
      delete filter.date;
    }
  }

  return filter;
};

// ADD TRANSACTION
const addTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.create({
      ...req.body,
      user: req.user.id,
    });

    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET ALL TRANSACTIONS (supports filters + optional pagination)
const getTransactions = async (req, res) => {
  try {
    const filter = buildTransactionFilter(req.user.id, req.query);
    const allowedSortFields = new Set(["date", "amount", "title", "createdAt"]);
    const sortBy = allowedSortFields.has(req.query.sortBy) ? req.query.sortBy : "date";
    const order = req.query.order === "asc" ? 1 : -1;
    const sort = { [sortBy]: order, createdAt: -1 };

    if (req.query.page !== undefined) {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
      const skip = (page - 1) * limit;

      const [transactions, total] = await Promise.all([
        Transaction.find(filter).sort(sort).skip(skip).limit(limit),
        Transaction.countDocuments(filter),
      ]);

      return res.json({
        transactions,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      });
    }

    const transactions = await Transaction.find(filter).sort(sort);
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET SINGLE TRANSACTION
const getTransactionById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid transaction ID" });
    }

    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!transaction) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    res.json(transaction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// MONTHLY SUMMARY
const monthlySummary = async (req, res) => {
  try {
    const year = Number(req.query.year);
    const month = Number(req.query.month);

    if (
      !Number.isInteger(year) ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      return res.status(400).json({
        message: "Please provide a valid year and month",
      });
    }

    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 1));

    const transactions = await Transaction.find({
      user: req.user.id,
      date: {
        $gte: startDate,
        $lt: endDate,
      },
    });

    let income = 0;
    let expenses = 0;
    const categories = {};

    transactions.forEach((transaction) => {
      if (!categories[transaction.category]) {
        categories[transaction.category] = {
          income: 0,
          expenses: 0,
        };
      }

      if (transaction.type === "income") {
        income += transaction.amount;
        categories[transaction.category].income = roundMoney(
          categories[transaction.category].income + transaction.amount,
        );
      } else {
        expenses += transaction.amount;
        categories[transaction.category].expenses = roundMoney(
          categories[transaction.category].expenses + transaction.amount,
        );
      }
    });

    const totalIncome = roundMoney(income);
    const totalExpenses = roundMoney(expenses);

    res.json({
      year,
      month,
      totalIncome,
      totalExpenses,
      balance: roundMoney(totalIncome - totalExpenses),
      transactionCount: transactions.length,
      categories,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ANALYTICS OVERVIEW (All-time totals, multi-month cashflow trend, category breakdown)
const getAnalytics = async (req, res) => {
  try {
    const monthsCount = Math.min(24, Math.max(1, parseInt(req.query.months, 10) || 6));
    const now = new Date();
    const refYear = parseInt(req.query.year, 10) || now.getUTCFullYear();
    const refMonth = parseInt(req.query.month, 10) || now.getUTCMonth() + 1;

    const userObjectId = new mongoose.Types.ObjectId(req.user.id);

    const [allTimeAgg, categoryAgg, trendAgg, recentTransactions] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: userObjectId } },
        {
          $group: {
            _id: "$type",
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ]),
      Transaction.aggregate([
        { $match: { user: userObjectId } },
        {
          $group: {
            _id: { category: "$category", type: "$type" },
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
      (() => {
        const startAnchor = new Date(Date.UTC(refYear, refMonth - monthsCount, 1));
        const endAnchor = new Date(Date.UTC(refYear, refMonth, 1));
        return Transaction.aggregate([
          {
            $match: {
              user: userObjectId,
              date: { $gte: startAnchor, $lt: endAnchor },
            },
          },
          {
            $group: {
              _id: {
                year: { $year: "$date" },
                month: { $month: "$date" },
                type: "$type",
              },
              total: { $sum: "$amount" },
            },
          },
        ]);
      })(),
      Transaction.find({ user: userObjectId }).sort({ date: -1, createdAt: -1 }).limit(6),
    ]);

    let totalIncome = 0;
    let totalExpenses = 0;
    let transactionCount = 0;
    allTimeAgg.forEach((row) => {
      transactionCount += row.count;
      if (row._id === "income") totalIncome = roundMoney(row.total);
      if (row._id === "expense") totalExpenses = roundMoney(row.total);
    });

    const monthLabels = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    const trendMap = new Map();
    for (let i = monthsCount - 1; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(refYear, refMonth - 1 - i, 1));
      const y = d.getUTCFullYear();
      const m = d.getUTCMonth() + 1;
      const key = `${y}-${m}`;
      trendMap.set(key, {
        year: y,
        month: m,
        label: `${monthLabels[m - 1]} ${String(y).slice(-2)}`,
        income: 0,
        expenses: 0,
        balance: 0,
      });
    }

    trendAgg.forEach((row) => {
      const key = `${row._id.year}-${row._id.month}`;
      const entry = trendMap.get(key);
      if (entry) {
        if (row._id.type === "income") entry.income = roundMoney(row.total);
        if (row._id.type === "expense") entry.expenses = roundMoney(row.total);
        entry.balance = roundMoney(entry.income - entry.expenses);
      }
    });

    const expenseByCategory = [];
    const incomeByCategory = [];
    categoryAgg.forEach((row) => {
      const item = {
        category: row._id.category,
        total: roundMoney(row.total),
        count: row.count,
      };
      if (row._id.type === "expense") expenseByCategory.push(item);
      if (row._id.type === "income") incomeByCategory.push(item);
    });

    res.json({
      allTime: {
        totalIncome,
        totalExpenses,
        balance: roundMoney(totalIncome - totalExpenses),
        transactionCount,
      },
      monthlyTrend: Array.from(trendMap.values()),
      expenseByCategory,
      incomeByCategory,
      recentTransactions,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// EXPORT CSV
const exportTransactionsCsv = async (req, res) => {
  try {
    const filter = buildTransactionFilter(req.user.id, req.query);
    const transactions = await Transaction.find(filter).sort({ date: -1, createdAt: -1 });

    const sanitizeCsvCell = (value) => {
      const str = String(value ?? "");
      const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };

    const header = ["Date", "Title", "Type", "Category", "Amount", "Payment Method", "Notes"];
    const rows = transactions.map((tx) => [
      new Date(tx.date).toISOString().split("T")[0],
      tx.title,
      tx.type,
      tx.category,
      tx.amount.toFixed(2),
      tx.paymentMethod || "card",
      tx.notes || "",
    ]);

    const csv = [header, ...rows]
      .map((row) => row.map(sanitizeCsvCell).join(","))
      .join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="transactions.csv"');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE TRANSACTION
const updateTransaction = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid transaction ID" });
    }

    const transaction = await Transaction.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id,
      },
      req.body,
      {
        new: true,
        runValidators: true,
      },
    );

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    res.json(transaction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE TRANSACTION
const deleteTransaction = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid transaction ID" });
    }

    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    res.json({
      message: "Transaction deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addTransaction,
  getTransactions,
  getTransactionById,
  monthlySummary,
  getAnalytics,
  exportTransactionsCsv,
  updateTransaction,
  deleteTransaction,
};
