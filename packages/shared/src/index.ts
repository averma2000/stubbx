export const USER_ROLES = ["farmer", "machine_owner", "biogas_buyer"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  farmer: "Farmer",
  machine_owner: "Machine owner",
  biogas_buyer: "Biogas buyer",
};

export type ListingStatus =
  | "draft"
  | "active"
  | "reserved"
  | "sold"
  | "inactive";

export type StrawUnit = "tonne" | "quintal" | "acre";

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  district: string | null;
  state: string | null;
  created_at: string;
}

export interface StrawListing {
  id: string;
  farmer_id: string;
  title: string;
  crop_type: string;
  quantity_tonnes: number;
  price_per_tonne: number;
  district: string;
  state: string;
  status: ListingStatus;
  created_at: string;
}

export interface MachineListing {
  id: string;
  owner_id: string;
  name: string;
  machine_type: string;
  district: string;
  state: string;
  hourly_rate: number | null;
  daily_rate: number | null;
  available: boolean;
  status: ListingStatus;
}

export * from "./database.types";
