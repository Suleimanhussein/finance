const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const mongoose = require("mongoose");
const request = require("supertest");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_12345";
process.env.MONGO_URI = "mongodb://127.0.0.1:27017/financeDB_test";

const app = require("../app");
const User = require("../models/User");

let userToken = "";
let adminToken = "";
let userId = "";
let adminId = "";
let createdTxId = "";
let createdBudgetId = "";
let createdCategoryId = "";

test.before(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("Health & 404 endpoints", async () => {
  const health = await request(app).get("/");
  assert.equal(health.status, 200);
  assert.match(health.body.message, /running/i);

  const missing = await request(app).get("/non-existent-route");
  assert.equal(missing.status, 404);
});

test("Auth lifecycle: register, duplicate check, login, profile update, password change", async () => {
  const badReg = await request(app).post("/auth/register").send({
    name: "A",
    email: "not-an-email",
    password: "123",
  });
  assert.equal(badReg.status, 400);

  const regRes = await request(app).post("/auth/register").send({
    name: "Test User",
    email: "User@Example.com",
    password: "Password123",
    currency: "EUR",
  });
  assert.equal(regRes.status, 201);
  assert.ok(regRes.body.token);
  assert.equal(regRes.body.user.email, "user@example.com");
  assert.equal(regRes.body.user.currency, "EUR");
  userToken = regRes.body.token;
  userId = regRes.body.user.id;

  const dupRes = await request(app).post("/auth/register").send({
    name: "Duplicate",
    email: "user@example.com",
    password: "Password123",
  });
  assert.equal(dupRes.status, 400);

  const loginRes = await request(app).post("/auth/login").send({
    email: "user@example.com",
    password: "Password123",
  });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.body.token);

  const profileRes = await request(app)
    .get("/auth/profile")
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(profileRes.status, 200);
  assert.equal(profileRes.body.email, "user@example.com");

  const updateRes = await request(app)
    .put("/auth/profile")
    .set("Authorization", `Bearer ${userToken}`)
    .send({ name: "Updated User", monthlyBudget: 2500 });
  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.body.user.name, "Updated User");
  assert.equal(updateRes.body.user.monthlyBudget, 2500);

  const pwRes = await request(app)
    .put("/auth/password")
    .set("Authorization", `Bearer ${userToken}`)
    .send({ currentPassword: "Password123", newPassword: "NewPassword123" });
  assert.equal(pwRes.status, 200);

  const reloginRes = await request(app).post("/auth/login").send({
    email: "user@example.com",
    password: "NewPassword123",
  });
  assert.equal(reloginRes.status, 200);
});

test("Categories: public defaults + authenticated custom CRUD", async () => {
  const pubRes = await request(app).get("/categories");
  assert.equal(pubRes.status, 200);
  assert.ok(Array.isArray(pubRes.body));
  assert.ok(pubRes.body.includes("Food"));

  const createRes = await request(app)
    .post("/categories")
    .set("Authorization", `Bearer ${userToken}`)
    .send({
      name: "Crypto",
      type: "income",
      icon: "TrendingUp",
      color: "#0ea5e9",
      description: "Digital asset gains",
    });
  assert.equal(createRes.status, 201);
  assert.equal(createRes.body.icon, "TrendingUp");
  assert.equal(createRes.body.description, "Digital asset gains");
  createdCategoryId = createRes.body._id;

  const authedList = await request(app)
    .get("/categories")
    .set("Authorization", `Bearer ${userToken}`);
  assert.ok(authedList.body.includes("Crypto"));

  const detailsRes = await request(app)
    .get("/categories/details")
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(detailsRes.status, 200);
  assert.equal(detailsRes.body.customCategories.length, 1);
});

test("Transactions: CRUD, UTC monthly summary, analytics, CSV export", async () => {
  const incomeRes = await request(app)
    .post("/transactions")
    .set("Authorization", `Bearer ${userToken}`)
    .send({
      title: "Salary",
      amount: 4000,
      type: "income",
      category: "Salary",
      date: "2026-12-01T00:00:00.000Z",
      paymentMethod: "bank_transfer",
    });
  assert.equal(incomeRes.status, 201);

  const expenseRes = await request(app)
    .post("/transactions")
    .set("Authorization", `Bearer ${userToken}`)
    .send({
      title: "=FormulaTest",
      amount: 420.5,
      type: "expense",
      category: "Food",
      date: "2026-12-10T12:00:00.000Z",
      paymentMethod: "card",
      notes: "Groceries",
    });
  assert.equal(expenseRes.status, 201);
  createdTxId = expenseRes.body._id;

  const listRes = await request(app)
    .get("/transactions?page=1&limit=10&type=expense")
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.transactions.length, 1);
  assert.equal(listRes.body.pagination.total, 1);

  const summaryRes = await request(app)
    .get("/transactions/monthly-summary?year=2026&month=12")
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(summaryRes.status, 200);
  assert.equal(summaryRes.body.totalIncome, 4000);
  assert.equal(summaryRes.body.totalExpenses, 420.5);
  assert.equal(summaryRes.body.balance, 3579.5);

  const analyticsRes = await request(app)
    .get("/transactions/analytics?months=6&year=2026&month=12")
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(analyticsRes.status, 200);
  assert.equal(analyticsRes.body.allTime.balance, 3579.5);
  assert.equal(analyticsRes.body.monthlyTrend.length, 6);

  const csvRes = await request(app)
    .get("/transactions/export")
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(csvRes.status, 200);
  assert.match(csvRes.text, /"'=FormulaTest"/);

  const updateRes = await request(app)
    .put(`/transactions/${createdTxId}`)
    .set("Authorization", `Bearer ${userToken}`)
    .send({ title: "Organic Groceries", amount: 450 });
  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.body.title, "Organic Groceries");

  const badIdRes = await request(app)
    .delete("/transactions/not-a-valid-id")
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(badIdRes.status, 400);
});

test("Budgets: upsert, spend progress tracking, and delete", async () => {
  const invalidDates = await request(app)
    .post("/budgets")
    .set("Authorization", `Bearer ${userToken}`)
    .send({
      name: "Invalid Range",
      category: "Food",
      limit: 500,
      startDate: "2026-12-20",
      endDate: "2026-12-01",
    });
  assert.equal(invalidDates.status, 400);

  const upsertRes = await request(app)
    .post("/budgets")
    .set("Authorization", `Bearer ${userToken}`)
    .send({
      name: "December Groceries",
      category: "Food",
      limit: 500,
      month: 12,
      year: 2026,
      startDate: "2026-12-01",
      endDate: "2026-12-31",
    });
  assert.equal(upsertRes.status, 201);
  assert.equal(upsertRes.body.name, "December Groceries");
  createdBudgetId = upsertRes.body._id;

  const listRes = await request(app)
    .get("/budgets?year=2026&month=12")
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.budgets.length, 1);
  assert.equal(listRes.body.budgets[0].name, "December Groceries");
  assert.equal(listRes.body.budgets[0].spent, 450);
  assert.equal(listRes.body.budgets[0].percentUsed, 90);
  assert.equal(listRes.body.budgets[0].status, "warning");

  const delBudgetRes = await request(app)
    .delete(`/budgets/${createdBudgetId}`)
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(delBudgetRes.status, 200);
});

test("Upload: local fallback image upload & removal", async () => {
  const pngBuffer = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );

  const upRes = await request(app)
    .post("/upload/profile-picture")
    .set("Authorization", `Bearer ${userToken}`)
    .attach("image", pngBuffer, { filename: "avatar.png", contentType: "image/png" });
  assert.equal(upRes.status, 200);
  assert.match(upRes.body.profilePicture, /^\/uploads\/profiles\//);

  const uploadedPath = path.join(__dirname, "..", upRes.body.profilePicture);
  assert.equal(fs.existsSync(uploadedPath), true);

  const delRes = await request(app)
    .delete("/upload/profile-picture")
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(delRes.status, 200);
  assert.equal(fs.existsSync(uploadedPath), false);
});

test("Admin RBAC: forbids regular user, allows admin overview and user management", async () => {
  const forbiddenRes = await request(app)
    .get("/admin/overview")
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(forbiddenRes.status, 403);

  const adminReg = await request(app).post("/auth/register").send({
    name: "Admin User",
    email: "admin@example.com",
    password: "AdminPassword123",
  });
  adminId = adminReg.body.user.id;
  await User.findByIdAndUpdate(adminId, { role: "admin" });

  const adminLogin = await request(app).post("/auth/login").send({
    email: "admin@example.com",
    password: "AdminPassword123",
  });
  adminToken = adminLogin.body.token;

  const overviewRes = await request(app)
    .get("/admin/overview")
    .set("Authorization", `Bearer ${adminToken}`);
  assert.equal(overviewRes.status, 200);
  assert.equal(overviewRes.body.totalUsers, 2);
  assert.equal(overviewRes.body.totalTransactions, 2);

  const usersRes = await request(app)
    .get("/admin/users")
    .set("Authorization", `Bearer ${adminToken}`);
  assert.equal(usersRes.status, 200);
  assert.equal(usersRes.body.length, 2);

  const delSelfRes = await request(app)
    .delete(`/admin/users/${adminId}`)
    .set("Authorization", `Bearer ${adminToken}`);
  assert.equal(delSelfRes.status, 400);

  const delCategoryRes = await request(app)
    .delete(`/categories/${createdCategoryId}`)
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(delCategoryRes.status, 200);

  const delTxRes = await request(app)
    .delete(`/transactions/${createdTxId}`)
    .set("Authorization", `Bearer ${userToken}`);
  assert.equal(delTxRes.status, 200);

  const delUserRes = await request(app)
    .delete(`/admin/users/${userId}`)
    .set("Authorization", `Bearer ${adminToken}`);
  assert.equal(delUserRes.status, 200);
});

