export enum OwnershipStatus {
  IN_CUSTODY = "In My Custody",
  LEASED_OUT = "Leased Out to Someone",
  BORROWED_OR_RENTED = "Borrowed/Rented from Someone",
  TEMPORARY_HOLD = "Temporary Custody / Amanah",
}

export enum PropertyCategory {
  REAL_ESTATE = "Real Estate",
  CASH_AND_SAVINGS = "Cash & Savings",
  GOLD_AND_JEWELRY = "Gold & Jewelry",
  VEHICLES = "Vehicles",
  DIGITAL_ASSETS = "Digital Assets",
  BUSINESS_INTERESTS = "Business Interests",
  TRUSTS_AND_AMANAH = "Trusts & Amanah",
  DEBTS_AND_LIABILITIES = "Debts & Liabilities",
  OTHER = "Other",
}

export interface HistoryLog {
  id: string;
  field: string;
  oldValue: string | number;
  newValue: string | number;
  timestamp: string;
}

export enum Priority {
  HIGH = "High",
  MEDIUM = "Medium",
  LOW = "Low",
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  location?: string;
  createdAt: string;
  trustee?: Trustee;
  isTrusteeLocked?: boolean;
  missedCheckins?: number;
  lastCheckinAt?: string;
  isAccountEscalated?: boolean;
  subscriptionStatus?: "free" | "premium";
  stripeCustomerId?: string;
}

export interface Trustee {
  name: string;
  email: string;
  phoneNumber?: string;
  contactDetail?: string;
}

export interface Beneficiary {
  id: string;
  name: string;
  relationship: string;
  allocation: string; // e.g. "1/3", "20%", or "Object X"
  contact?: string;
  email?: string;
  phoneNumber?: string;
}

export interface PropertyEntry {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: PropertyCategory;
  status: OwnershipStatus;
  priority?: Priority;
  value?: number;
  currency: string;
  dateAdded: string;
  updatedAt: string;
  notes?: string;
  dueDate?: string;
  history: HistoryLog[];
}
