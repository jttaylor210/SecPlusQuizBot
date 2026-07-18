/** CompTIA Security+ SY0-701 domain metadata and weighted sampling */

const DOMAINS = {
  '1.0': {
    id: '1.0',
    name: 'General Security Concepts',
    short: 'Concepts',
    weight: 12,
    reviewTip:
      'Review CIA triad, AAA, Zero Trust, and control types (preventive / detective / corrective).',
  },
  '2.0': {
    id: '2.0',
    name: 'Threats, Vulnerabilities, and Mitigations',
    short: 'Threats',
    weight: 22,
    reviewTip:
      'Focus on threat actors, attack vectors, vulnerability types, and common mitigations (patching, isolation, hardening).',
  },
  '3.0': {
    id: '3.0',
    name: 'Security Architecture',
    short: 'Architecture',
    weight: 18,
    reviewTip:
      'Study architecture models, network segmentation, data protection, and resilience/recovery strategies.',
  },
  '4.0': {
    id: '4.0',
    name: 'Security Operations',
    short: 'Operations',
    weight: 28,
    reviewTip:
      'Drill IAM, monitoring/alerting, vulnerability management, incident response, and secure hardening techniques.',
  },
  '5.0': {
    id: '5.0',
    name: 'Security Program Management and Oversight',
    short: 'Governance',
    weight: 20,
    reviewTip:
      'Review governance, risk management, third-party risk, compliance frameworks, and security awareness.',
  },
};

const DOMAIN_KEYS = Object.keys(DOMAINS);

/** Weighted pick matching exam domain percentages */
function pickWeightedDomain() {
  const total = DOMAIN_KEYS.reduce((sum, k) => sum + DOMAINS[k].weight, 0);
  let r = Math.random() * total;
  for (const key of DOMAIN_KEYS) {
    r -= DOMAINS[key].weight;
    if (r <= 0) return key;
  }
  return DOMAIN_KEYS[DOMAIN_KEYS.length - 1];
}

function domainLabel(domainId) {
  const d = DOMAINS[domainId];
  return d ? `${d.id} ${d.name}` : domainId;
}

module.exports = {
  DOMAINS,
  DOMAIN_KEYS,
  pickWeightedDomain,
  domainLabel,
};
