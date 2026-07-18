const { DOMAINS } = require('./quiz/domains');

const ROLE_ENV = {
  starter: process.env.ROLE_STARTER || 'Sec+ Starter',
  grinder: process.env.ROLE_GRINDER || 'Sec+ Grinder',
  domainAce: process.env.ROLE_DOMAIN_ACE || 'Sec+ Domain Ace',
};

async function findRoleByName(guild, name) {
  if (!guild || !name) return null;
  return guild.roles.cache.find((r) => r.name === name) || null;
}

async function assignIfMissing(member, role) {
  if (!member || !role) return false;
  if (member.roles.cache.has(role.id)) return false;
  try {
    await member.roles.add(role, 'BITA Sec+ milestone');
    return true;
  } catch {
    return false;
  }
}

/**
 * Assign milestone roles based on stats.
 * - Sec+ Starter: 10+ questions answered
 * - Sec+ Grinder: 7-day streak
 * - Sec+ Domain Ace: ≥80% in a domain with ≥10 asked
 */
async function maybeAssignMilestoneRoles(guild, memberOrUser, stats) {
  if (!guild || !stats) return [];

  let member = memberOrUser;
  if (memberOrUser && !memberOrUser.roles) {
    member = await guild.members.fetch(memberOrUser.id).catch(() => null);
  }
  if (!member || !member.roles) return [];

  const awarded = [];

  if (stats.total_asked >= 10) {
    const role = await findRoleByName(guild, ROLE_ENV.starter);
    if (await assignIfMissing(member, role)) awarded.push(ROLE_ENV.starter);
  }

  if (stats.streak_days >= 7) {
    const role = await findRoleByName(guild, ROLE_ENV.grinder);
    if (await assignIfMissing(member, role)) awarded.push(ROLE_ENV.grinder);
  }

  const domains = stats.domains || [];
  const hasAce = domains.some((d) => d.asked >= 10 && d.correct / d.asked >= 0.8);
  if (hasAce) {
    const role = await findRoleByName(guild, ROLE_ENV.domainAce);
    if (await assignIfMissing(member, role)) awarded.push(ROLE_ENV.domainAce);
  }

  return awarded;
}

function weakestDomain(stats) {
  if (!stats || !stats.domains || stats.domains.length === 0) return null;
  let worst = null;
  for (const d of stats.domains) {
    if (d.asked < 3) continue;
    const pct = d.correct / d.asked;
    if (!worst || pct < worst.pct) {
      worst = { domain: d.domain, pct, asked: d.asked, correct: d.correct };
    }
  }
  return worst;
}

function weakspotAdvice(domainId) {
  const d = DOMAINS[domainId];
  if (!d) return 'Keep practicing mixed sessions with `/secplus start`.';
  const study = process.env.STUDY_CHANNEL || '#secplus-study';
  return `${d.reviewTip}\n\nDiscuss this domain in ${study} or start a focused quiz: \`/secplus start domain:${domainId}\``;
}

module.exports = {
  ROLE_ENV,
  maybeAssignMilestoneRoles,
  weakestDomain,
  weakspotAdvice,
};
