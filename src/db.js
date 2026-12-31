const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DATABASE_PATH || path.join(dataDir, 'store.json');

function defaultStore() {
  return {
    users: {},
    domain_stats: {},
    weekly_scores: {},
    studybuddy_queue: {},
    duels: {},
    duel_seq: 1,
  };
}

function load() {
  try {
    if (fs.existsSync(dbPath)) {
      return { ...defaultStore(), ...JSON.parse(fs.readFileSync(dbPath, 'utf8')) };
    }
  } catch (err) {
    console.error('Failed to load store, starting fresh:', err.message);
  }
  return defaultStore();
}

let store = load();

function save() {
  const tmp = `${dbPath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2));
  fs.renameSync(tmp, dbPath);
}

const TIME_ZONE = 'America/Chicago';
const dateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Calendar date (YYYY-MM-DD) in Central time, so evening practice counts for that day. */
function isoDate(d = new Date()) {
  const parts = Object.fromEntries(dateFormat.formatToParts(d).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function weekKey(d = new Date()) {
  const date = new Date(`${isoDate(d)}T00:00:00Z`);
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function ensureUser(userId, username) {
  if (!store.users[userId]) {
    store.users[userId] = {
      user_id: userId,
      username: username || 'unknown',
      total_asked: 0,
      total_correct: 0,
      streak_days: 0,
      last_quiz_date: null,
      created_at: new Date().toISOString(),
    };
  } else if (username) {
    store.users[userId].username = username;
  }
  save();
}

function recordAnswer(userId, username, domain, correct) {
  ensureUser(userId, username);
  const user = store.users[userId];
  const today = isoDate();
  let streak = user.streak_days || 0;

  if (user.last_quiz_date !== today) {
    if (user.last_quiz_date) {
      const last = new Date(`${user.last_quiz_date}T00:00:00Z`);
      const now = new Date(`${today}T00:00:00Z`);
      const diffDays = Math.round((now - last) / 86400000);
      streak = diffDays === 1 ? streak + 1 : 1;
    } else {
      streak = 1;
    }
  }

  user.total_asked += 1;
  user.total_correct += correct ? 1 : 0;
  user.streak_days = streak;
  user.last_quiz_date = today;

  const dKey = `${userId}::${domain}`;
  if (!store.domain_stats[dKey]) {
    store.domain_stats[dKey] = { user_id: userId, domain, asked: 0, correct: 0 };
  }
  store.domain_stats[dKey].asked += 1;
  store.domain_stats[dKey].correct += correct ? 1 : 0;

  const wk = weekKey();
  const wKey = `${userId}::${wk}`;
  if (!store.weekly_scores[wKey]) {
    store.weekly_scores[wKey] = { user_id: userId, week_key: wk, correct: 0, asked: 0 };
  }
  store.weekly_scores[wKey].asked += 1;
  store.weekly_scores[wKey].correct += correct ? 1 : 0;

  save();
  return getUserStats(userId);
}

function getUserStats(userId) {
  const user = store.users[userId];
  if (!user) return null;
  const domains = Object.values(store.domain_stats).filter((d) => d.user_id === userId);
  return { ...user, domains };
}

function getLeaderboard(scope = 'week', limit = 10) {
  if (scope === 'week') {
    const wk = weekKey();
    return Object.values(store.weekly_scores)
      .filter((w) => w.week_key === wk)
      .map((w) => ({
        ...w,
        username: store.users[w.user_id]?.username || 'unknown',
      }))
      .sort((a, b) => b.correct - a.correct || a.asked - b.asked)
      .slice(0, limit);
  }

  return Object.values(store.users)
    .filter((u) => u.total_asked > 0)
    .map((u) => ({
      user_id: u.user_id,
      username: u.username,
      correct: u.total_correct,
      asked: u.total_asked,
    }))
    .sort((a, b) => b.correct - a.correct || a.asked - b.asked)
    .slice(0, limit);
}

function enqueueStudyBuddy(userId, username, channelId) {
  if (store.studybuddy_queue[userId]) {
    return { status: 'already_queued' };
  }

  const waiting = Object.values(store.studybuddy_queue).sort(
    (a, b) => new Date(a.queued_at) - new Date(b.queued_at)
  );
  const partner = waiting.find((p) => p.user_id !== userId);

  if (partner) {
    delete store.studybuddy_queue[partner.user_id];
    save();
    return {
      status: 'matched',
      partner: {
        userId: partner.user_id,
        username: partner.username,
        channelId: partner.channel_id,
      },
    };
  }

  store.studybuddy_queue[userId] = {
    user_id: userId,
    username,
    channel_id: channelId,
    queued_at: new Date().toISOString(),
  };
  save();
  return { status: 'queued' };
}

function leaveStudyBuddyQueue(userId) {
  if (!store.studybuddy_queue[userId]) return false;
  delete store.studybuddy_queue[userId];
  save();
  return true;
}

function createDuel(challengerId, opponentId, channelId, questionIds) {
  const id = store.duel_seq++;
  store.duels[id] = {
    id,
    challenger_id: challengerId,
    opponent_id: opponentId,
    channel_id: channelId,
    question_ids: questionIds,
    challenger_score: 0,
    opponent_score: 0,
    challenger_done: 0,
    opponent_done: 0,
    status: 'active',
    created_at: new Date().toISOString(),
  };
  save();
  return id;
}

function getDuel(duelId) {
  const duel = store.duels[duelId] || store.duels[String(duelId)];
  if (!duel) return null;
  return { ...duel, question_ids: [...duel.question_ids] };
}

function updateDuelScore(duelId, role, score) {
  const duel = store.duels[duelId] || store.duels[String(duelId)];
  if (!duel) return null;
  if (role === 'challenger') {
    duel.challenger_score = score;
    duel.challenger_done = 1;
  } else {
    duel.opponent_score = score;
    duel.opponent_done = 1;
  }
  save();
  return getDuel(duelId);
}

function finishDuelIfComplete(duelId) {
  const duel = getDuel(duelId);
  if (!duel) return null;
  if (duel.challenger_done && duel.opponent_done && duel.status === 'active') {
    const raw = store.duels[duelId] || store.duels[String(duelId)];
    raw.status = 'finished';
    save();
    return getDuel(duelId);
  }
  return duel;
}

/** Aggregate usage metrics for staff (/secplus admin-stats) */
function getAdminStats() {
  const users = Object.values(store.users || {});
  const activeUsers = users.filter((u) => (u.total_asked || 0) > 0);
  const wk = weekKey();
  const weekRows = Object.values(store.weekly_scores || {}).filter((w) => w.week_key === wk);
  const weekAsked = weekRows.reduce((sum, w) => sum + (w.asked || 0), 0);
  const weekCorrect = weekRows.reduce((sum, w) => sum + (w.correct || 0), 0);

  const domainTotals = {};
  for (const d of Object.values(store.domain_stats || {})) {
    if (!domainTotals[d.domain]) domainTotals[d.domain] = { asked: 0, correct: 0 };
    domainTotals[d.domain].asked += d.asked || 0;
    domainTotals[d.domain].correct += d.correct || 0;
  }

  const duels = Object.values(store.duels || {});
  const finishedDuels = duels.filter((d) => d.status === 'finished').length;
  const activeDuels = duels.filter((d) => d.status === 'active').length;
  const queuedBuddies = Object.keys(store.studybuddy_queue || {}).length;

  const activeToday = activeUsers.filter((u) => u.last_quiz_date === isoDate()).length;

  return {
    weekKey: wk,
    totalUsers: users.length,
    usersWithAnswers: activeUsers.length,
    totalAsked: activeUsers.reduce((s, u) => s + (u.total_asked || 0), 0),
    totalCorrect: activeUsers.reduce((s, u) => s + (u.total_correct || 0), 0),
    weeklyUniqueUsers: weekRows.length,
    weekAsked,
    weekCorrect,
    activeToday,
    finishedDuels,
    activeDuels,
    queuedBuddies,
    domainTotals,
  };
}

module.exports = {
  ensureUser,
  recordAnswer,
  getUserStats,
  getLeaderboard,
  getAdminStats,
  enqueueStudyBuddy,
  leaveStudyBuddyQueue,
  createDuel,
  getDuel,
  updateDuelScore,
  finishDuelIfComplete,
  weekKey,
};
