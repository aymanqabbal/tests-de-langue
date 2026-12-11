import { z } from "zod";
import { emailField, nameField } from "@/features/auth/schemas";

export const profileSchema = z.object({
  name: nameField,
  email: emailField,
});
