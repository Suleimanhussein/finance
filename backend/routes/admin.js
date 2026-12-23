const express = require("express");

const router = express.Router();

const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");

const {
  adminOverview,
  getUsers,
  updateUserRole,
  deleteUser,
} = require("../controllers/adminController");

router.use(auth, authorize);

router.get("/overview", adminOverview);
router.get("/users", getUsers);
router.patch("/users/:id/role", updateUserRole);
router.delete("/users/:id", deleteUser);

module.exports = router;
