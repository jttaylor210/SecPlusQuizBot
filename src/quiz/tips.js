/** Rotating job-ready tips shown after quiz sessions */

const CAREER_TIPS = [
  'Job-ready tip: Put “CompTIA Security+ (in progress)” on your LinkedIn headline so recruiters can find you.',
  'Job-ready tip: SOC analyst resumes love keywords — SIEM, incident response, threat hunting, ticketing, and IAM.',
  'Job-ready tip: Build a tiny home lab (Windows VM + Ubuntu + pfSense or Security Onion) and write about what you learned.',
  'Job-ready tip: After each study session, post one missed concept in the study channel — teaching it locks it in.',
  'Job-ready tip: Practice explaining CIA triad and Zero Trust out loud — interviewers ask these constantly.',
  'Job-ready tip: Track applications: 5 tailored apps/week beats 50 generic sprays. Quality + follow-up.',
  'Job-ready tip: Contribute to BITA workshops — mentoring juniors is evidence of leadership on a resume.',
  'Job-ready tip: Pair Security+ study with a free TryHackMe or Hack The Box beginner path for hands-on proof.',
  'Job-ready tip: Ask a peer for a 15-min mock behavioral interview this week — use /secplus studybuddy to find one.',
  'Job-ready tip: Document one incident-response tabletop scenario in your GitHub README as a portfolio piece.',
];

const SESSION_CTAS = [
  'Share your score in #wins — celebrate the grind!',
  'Missed a question? Drop it in #secplus-study and ask the community.',
  'Challenge a friend with /secplus duel — friendly competition sticks better.',
  'On a streak? Keep it going tomorrow — consistency beats cramming.',
];

function randomTip() {
  return CAREER_TIPS[Math.floor(Math.random() * CAREER_TIPS.length)];
}

function randomCta(studyChannel = '#secplus-study', winsChannel = '#wins') {
  const raw = SESSION_CTAS[Math.floor(Math.random() * SESSION_CTAS.length)];
  return raw.replace(/#secplus-study/g, studyChannel).replace(/#wins/g, winsChannel);
}

module.exports = {
  CAREER_TIPS,
  randomTip,
  randomCta,
};
