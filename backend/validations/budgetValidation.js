const { z } = require("zod");

const budgetSchema = z
  .object({
    name: z.string().trim().min(1, "Budget name is required").max(80).optional(),
    category: z.string().trim().min(1, "Category is required").max(60),
    limit: z.coerce.number().min(1, "Budget limit must be at least 1"),
    month: z.coerce.number().int().min(1).max(12).optional(),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.endDate >= data.startDate;
      }
      return true;
    },
    {
      message: "End date must be on or after start date",
      path: ["endDate"],
    },
  );

module.exports = { budgetSchema };
