import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.daily(
  "purge expired trash items",
  { hourUTC: 3, minuteUTC: 0 },
  internal.items.purgeExpiredTrash,
);

export default crons;
