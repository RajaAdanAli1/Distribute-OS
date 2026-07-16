export const UserRole = {
  PURCHASE_MGR: "PURCHASE_MGR",
  WH_MGR: "WH_MGR",
  FINANCE: "FINANCE",
  ADMIN: "ADMIN",
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const ALL_ROLES = Object.values(UserRole);
