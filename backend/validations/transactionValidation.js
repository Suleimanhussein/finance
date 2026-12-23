const { z } = require("zod");

const transactionSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  type: z.enum(["income", "expense"]),
  category: z.string().trim().min(1, "Category is required").max(60),
  date: z.coerce.date().optional(),
  notes: z.string().trim().max(500).optional(),
  paymentMethod: z.enum(["cash", "card", "bank_transfer", "other"]).optional(),
});

const updateTransactionSchema = transactionSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update",
  });

module.exports = transactionSchema;
module.exports.transactionSchema = transactionSchema;
module.exports.updateTransactionSchema = updateTransactionSchema;
