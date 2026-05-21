const { processDueReminders, syncScheduledReminders } = require("./reminders");

let jobsStarted = false;
let syncHandle = null;
let processHandle = null;

async function runJob(name, fn) {
  try {
    const result = await fn();
    console.log(`[scheduler] ${name} completed`, result);
  } catch (error) {
    console.error(`[scheduler] ${name} failed:`, error.message);
  }
}

function getIntervalMs(envKey, fallbackMs) {
  const value = Number(process.env[envKey]);
  return Number.isFinite(value) && value > 0 ? value : fallbackMs;
}

function startScheduler() {
  if (jobsStarted || process.env.ENABLE_REMINDER_CRONS === "false" || process.env.NODE_ENV === "test") {
    return;
  }

  jobsStarted = true;
  const syncEveryMs = getIntervalMs("REMINDER_SYNC_INTERVAL_MS", 60 * 60 * 1000);
  const processEveryMs = getIntervalMs("REMINDER_PROCESS_INTERVAL_MS", 5 * 60 * 1000);

  runJob("initial-reminder-sync", syncScheduledReminders);
  runJob("initial-reminder-process", processDueReminders);

  syncHandle = setInterval(() => runJob("reminder-sync", syncScheduledReminders), syncEveryMs);
  processHandle = setInterval(() => runJob("reminder-process", processDueReminders), processEveryMs);

  console.log("[scheduler] reminder crons started");
}

function stopScheduler() {
  if (syncHandle) clearInterval(syncHandle);
  if (processHandle) clearInterval(processHandle);
  syncHandle = null;
  processHandle = null;
  jobsStarted = false;
}

module.exports = { startScheduler, stopScheduler };
