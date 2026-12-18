import { z } from "zod";
import { idSchema } from "../actions/schemas.ts";

export const booleanQueryParam = z.enum(["true", "false"]).transform((value) => value === "true");

export const idQueryParam = z.coerce.number().pipe(idSchema);

// A query holds a param given once as a text, and one given several times as a list.
export function repeatedQueryParam<Value extends z.ZodType>(value: Value) {
  return z
    .union([value, z.array(value)])
    .transform((valueOrValues): z.output<Value>[] =>
      Array.isArray(valueOrValues) ? valueOrValues : [valueOrValues],
    );
}
