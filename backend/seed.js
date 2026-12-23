require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");
const Transaction = require("./models/Transaction");
const Budget = require("./models/Budget");
const Category = require("./models/Category");

const seed = async () => {
  await connectDB();

  const existingDemo = await User.findOne({ email: "demo@finance.local" });
  const existingAdmin = await User.findOne({ email: "admin@finance.local" });

  let demoUser = existingDemo;
  if (!demoUser) {
    const hashedPassword = await bcrypt.hash("Demo1234!", 10);
    demoUser = await User.create({
      name: "Alex Morgan",
      email: "demo@finance.local",
      password: hashedPassword,
      role: "user",
      currency: "USD",
      monthlyBudget: 3500,
    });
  }

  let adminUser = existingAdmin;
  if (!adminUser) {
    const hashedPassword = await bcrypt.hash("Admin1234!", 10);
    adminUser = await User.create({
      name: "System Admin",
      email: "admin@finance.local",
      password: hashedPassword,
      role: "admin",
      currency: "USD",
      monthlyBudget: 4000,
    });
  }

  const demoTxCount = await Transaction.countDocuments({ user: demoUser._id });
  if (demoTxCount === 0) {
    const now = new Date();
    const y = now.getUTCFullYear();
    const m = now.getUTCMonth(); // 0-indexed

    const dateInMonth = (monthOffset, day) =>
      new Date(Date.UTC(y, m + monthOffset, day, 12, 0, 0));

    const sampleTransactions = [
      // Current month
      { title: "Monthly Salary", amount: 5200, type: "income", category: "Salary", date: dateInMonth(0, 1), paymentMethod: "bank_transfer", notes: "Primary paycheck" },
      { title: "Freelance UI Audit", amount: 850, type: "income", category: "Business", date: dateInMonth(0, 10), paymentMethod: "bank_transfer", notes: "Client consulting invoice" },
      { title: "Apartment Rent", amount: 1450, type: "expense", category: "Bills", date: dateInMonth(0, 2), paymentMethod: "bank_transfer", notes: "Monthly housing rent" },
      { title: "Whole Foods Market", amount: 245.6, type: "expense", category: "Food", date: dateInMonth(0, 5), paymentMethod: "card", notes: "Weekly groceries" },
      { title: "City Transit Pass", amount: 85, type: "expense", category: "Transport", date: dateInMonth(0, 6), paymentMethod: "card" },
      { title: "Electric & Fiber Internet", amount: 162.4, type: "expense", category: "Bills", date: dateInMonth(0, 9), paymentMethod: "bank_transfer" },
      { title: "Online Course Subscription", amount: 79, type: "expense", category: "Education", date: dateInMonth(0, 12), paymentMethod: "card" },
      { title: "Gym & Health Check", amount: 110, type: "expense", category: "Health", date: dateInMonth(0, 14), paymentMethod: "card" },
      { title: "Weekend Cinema & Dinner", amount: 94.5, type: "expense", category: "Entertainment", date: dateInMonth(0, 16), paymentMethod: "card" },
      { title: "Running Shoes", amount: 138, type: "expense", category: "Shopping", date: dateInMonth(0, 18), paymentMethod: "card" },

      // 1 month ago
      { title: "Monthly Salary", amount: 5200, type: "income", category: "Salary", date: dateInMonth(-1, 1), paymentMethod: "bank_transfer" },
      { title: "Apartment Rent", amount: 1450, type: "expense", category: "Bills", date: dateInMonth(-1, 2), paymentMethod: "bank_transfer" },
      { title: "Groceries & Coffee", amount: 412.25, type: "expense", category: "Food", date: dateInMonth(-1, 8), paymentMethod: "card" },
      { title: "Fuel & Rideshare", amount: 128.5, type: "expense", category: "Transport", date: dateInMonth(-1, 14), paymentMethod: "card" },
      { title: "Winter Jacket", amount: 215, type: "expense", category: "Shopping", date: dateInMonth(-1, 19), paymentMethod: "card" },
      { title: "Concert Tickets", amount: 140, type: "expense", category: "Entertainment", date: dateInMonth(-1, 22), paymentMethod: "card" },

      // 2 months ago
      { title: "Monthly Salary", amount: 5000, type: "income", category: "Salary", date: dateInMonth(-2, 1), paymentMethod: "bank_transfer" },
      { title: "Side Project Payout", amount: 620, type: "income", category: "Business", date: dateInMonth(-2, 15), paymentMethod: "bank_transfer" },
      { title: "Apartment Rent", amount: 1450, type: "expense", category: "Bills", date: dateInMonth(-2, 2), paymentMethod: "bank_transfer" },
      { title: "Supermarket Run", amount: 365.8, type: "expense", category: "Food", date: dateInMonth(-2, 9), paymentMethod: "card" },
      { title: "Dental Checkup", amount: 190, type: "expense", category: "Health", date: dateInMonth(-2, 17), paymentMethod: "card" },
      { title: "Technical Books", amount: 96, type: "expense", category: "Education", date: dateInMonth(-2, 21), paymentMethod: "card" },

      // 3 months ago
      { title: "Monthly Salary", amount: 5000, type: "income", category: "Salary", date: dateInMonth(-3, 1), paymentMethod: "bank_transfer" },
      { title: "Apartment Rent", amount: 1450, type: "expense", category: "Bills", date: dateInMonth(-3, 2), paymentMethod: "bank_transfer" },
      { title: "Dining & Groceries", amount: 440, type: "expense", category: "Food", date: dateInMonth(-3, 11), paymentMethod: "card" },
      { title: "Train & Metro", amount: 95, type: "expense", category: "Transport", date: dateInMonth(-3, 16), paymentMethod: "cash" },
    ];

    await Transaction.insertMany(
      sampleTransactions.map((tx) => ({ ...tx, user: demoUser._id })),
    );

    const curYear = y;
    const curMonth = m + 1;
    const sampleBudgets = [
      { category: "Food", limit: 450, month: curMonth, year: curYear },
      { category: "Bills", limit: 1700, month: curMonth, year: curYear },
      { category: "Shopping", limit: 250, month: curMonth, year: curYear },
      { category: "Transport", limit: 150, month: curMonth, year: curYear },
      { category: "Entertainment", limit: 150, month: curMonth, year: curYear },
    ];

    for (const b of sampleBudgets) {
      await Budget.findOneAndUpdate(
        { user: demoUser._id, category: b.category, month: b.month, year: b.year },
        { ...b, user: demoUser._id },
        { upsert: true },
      );
    }

    await Category.findOneAndUpdate(
      { user: demoUser._id, name: "Investments" },
      { user: demoUser._id, name: "Investments", type: "income", color: "#0ea5e9" },
      { upsert: true },
    );
  }

  const adminTxCount = await Transaction.countDocuments({ user: adminUser._id });
  if (adminTxCount === 0) {
    const now = new Date();
    await Transaction.insertMany([
      {
        user: adminUser._id,
        title: "Platform Operations Budget",
        amount: 6500,
        type: "income",
        category: "Salary",
        date: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 12)),
        paymentMethod: "bank_transfer",
      },
      {
        user: adminUser._id,
        title: "Cloud Infrastructure",
        amount: 320,
        type: "expense",
        category: "Bills",
        date: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 5, 12)),
        paymentMethod: "card",
      },
    ]);
  }

  console.log("Database seeded successfully!");
  console.log("Demo User: demo@finance.local / Demo1234!");
  console.log("Demo Admin: admin@finance.local / Admin1234!");
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});

