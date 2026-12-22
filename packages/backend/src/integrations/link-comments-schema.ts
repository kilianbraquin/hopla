import { z } from "zod";

export function createLinkCommentsSchema<Service extends string>(service: Service) {
  return z.strictObject({
    service: z.literal(service),
    // A comment of someone else is answered once the user comments after it on the same page.
    latestUnansweredCommentAt: z.iso.datetime().nullable(),
  });
}
