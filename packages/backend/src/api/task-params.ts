import { z } from "zod";
import { idSchema } from "../actions/schemas.ts";

export const taskParams = z.strictObject({ id: z.coerce.number().pipe(idSchema) });
