export type ActivityType =
  | "weekly_reveal"
  | "property_sold"
  | "property_added"
  | "property_withdrawn";

export interface ActivityDocument {
  type: ActivityType;
  propertyId: string | null;
  weekId: string | null;
  title: string;
  body: string;
  createdAt: Date;
}

export interface ActivityRecord extends ActivityDocument {
  id: string;
}
