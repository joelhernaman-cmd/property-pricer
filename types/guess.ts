export interface GuessDocument {
  userId: string;
  propertyId: string;
  weekId: string;
  bestGuess: number;
  lowGuess: number;
  highGuess: number;
  note: string | null;
  submittedAt: Date;
  updatedAt: Date;
  finalLockedAt: Date | null;
}

export interface GuessRecord extends GuessDocument {
  id: string;
}
