export interface WeeklyResultEntryDocument {
  userId: string;
  avgPctToMedian: number;
  submittedCount: number;
  qualified: boolean;
  rank: number;
  computedAt: Date;
}

export interface WeeklyResultEntryRecord extends WeeklyResultEntryDocument {
  id: string;
}

export interface ActualSeasonResultEntryDocument {
  userId: string;
  avgPctToActual: number;
  resolvedCount: number;
  propertyWins: number;
  qualified: boolean;
  rank: number;
  computedAt: Date;
}

export interface ActualSeasonResultEntryRecord extends ActualSeasonResultEntryDocument {
  id: string;
}

export interface SeasonCrowdResultEntryDocument {
  userId: string;
  avgPctToMedian: number;
  totalValidSubmissions: number;
  qualified: boolean;
  rank: number;
  computedAt: Date;
}

export interface SeasonCrowdResultEntryRecord extends SeasonCrowdResultEntryDocument {
  id: string;
}
