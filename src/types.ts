export type AgentRole = 'prosecutor' | 'defense' | 'judge';

export interface CaseRecord {
  id: string;
  title: string;
  court: string;
  jurisdiction: string;
  year: number;
  domain: string;
  factsSummary: string;
  chargesOrClaims: string[];
  prosecutionPosition: string;
  defensePosition: string;
  actualOutcome: 'prosecution_wins' | 'defense_wins' | 'mixed';
  outcomeNotes: string;
}

export interface Argument {
  role: 'prosecutor' | 'defense';
  content: string;
  turnNumber: number;
}

export interface Ruling {
  verdict: 'prosecution' | 'defense';
  rationale: string;
}

export interface SimulationState {
  currentCase: CaseRecord | null;
  transcript: Argument[];
  ruling: Ruling | null;
  status: 'idle' | 'debating' | 'judging' | 'finished';
  currentTurn: number;
  activeAgent: AgentRole;
  isAutoPlaying: boolean;
}

export interface TrainingData {
  caseId: string;
  caseTitle: string;
  transcript: Argument[];
  ruling: Ruling;
  historicalOutcome: string;
  rewards: {
    prosecutor: number;
    defense: number;
    judge: number;
  };
  timestamp: string;
}
