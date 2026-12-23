const { z } = require("zod");

const categorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(40),
  type: z.enum(["income", "expense", "both"]).optional(),
  icon: z.string().trim().min(1).max(40).optional(),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a valid hex code")
    .optional(),
  description: z.string().trim().max(240).optional(),
});

module.exports = { categorySchema };
