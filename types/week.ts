export interface WeekDocument {
  weekNumber: number;
  opensAt: Date;
  locksAt: Date;
  revealAt: Date;
  isActive: boolean;
  createdAt: Date;
}

export interface WeekRecord extends WeekDocument {
  id: string;
}
