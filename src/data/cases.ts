import { CaseRecord } from '../types';

export const HISTORICAL_CASES: CaseRecord[] = [
  {
    id: '1',
    title: 'Brown v. Board of Education',
    court: 'US Supreme Court',
    jurisdiction: 'Federal',
    year: 1954,
    domain: 'Constitutional',
    factsSummary: 'The case originated when Oliver Brown, an African American parent, was denied enrollment for his daughter at a white-only school in Topeka, Kansas. It challenged the "separate but equal" doctrine established in Plessy v. Ferguson.',
    chargesOrClaims: ['Violation of the Equal Protection Clause of the 14th Amendment'],
    prosecutionPosition: 'Segregation in public education based on race is inherently unequal and psychologically damaging to minority children.',
    defensePosition: 'States have the right to manage their own educational systems, and separate facilities can be equal in quality.',
    actualOutcome: 'prosecution_wins',
    outcomeNotes: 'Unanimous 9-0 decision. The Court ruled that "separate educational facilities are inherently unequal."'
  },
  {
    id: '2',
    title: 'Miranda v. Arizona',
    court: 'US Supreme Court',
    jurisdiction: 'Federal',
    year: 1966,
    domain: 'Criminal',
    factsSummary: 'Ernesto Miranda was arrested and interrogated by police without being informed of his right to remain silent or his right to an attorney. He eventually signed a confession.',
    chargesOrClaims: ['Violation of the 5th Amendment right against self-incrimination', 'Violation of the 6th Amendment right to counsel'],
    prosecutionPosition: 'The confession was voluntary and the defendant was aware of his rights even if not explicitly read to him at that moment.',
    defensePosition: 'Statements made during custodial interrogation are inadmissible unless the defendant is informed of their rights and waives them.',
    actualOutcome: 'defense_wins',
    outcomeNotes: '5-4 decision. The Court established the "Miranda rights" that must be read to suspects.'
  },
  {
    id: '3',
    title: 'Roe v. Wade',
    court: 'US Supreme Court',
    jurisdiction: 'Federal',
    year: 1973,
    domain: 'Constitutional',
    factsSummary: 'Jane Roe (pseudonym) challenged a Texas law that made abortion illegal except by a doctor\'s orders to save a woman\'s life.',
    chargesOrClaims: ['Violation of the right to privacy under the Due Process Clause of the 14th Amendment'],
    prosecutionPosition: 'The state has a compelling interest in protecting prenatal life from the moment of conception.',
    defensePosition: 'A woman\'s right to choose an abortion is protected by the right to privacy, which is broad enough to encompass a woman\'s decision whether or not to terminate her pregnancy.',
    actualOutcome: 'prosecution_wins', // In the context of the plaintiff winning the case
    outcomeNotes: '7-2 decision. The Court ruled that the Constitution protects a pregnant woman\'s liberty to choose to have an abortion without excessive government restriction.'
  }
];
