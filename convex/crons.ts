import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.daily(
  "purge expired trash items",
  { hourUTC: 3, minuteUTC: 0 },
  internal.items.purgeExpiredTrash,
);

crons.daily(
  "purge expired vault trash items",
  { hourUTC: 3, minuteUTC: 15 },
  internal.vault.purgeExpiredTrash,
);

export default crons;
