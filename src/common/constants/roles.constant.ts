export const SSO_ROLES = {
  LE: "LICENSING_EXECUTIVE",
  SOE: "SALES_OPERATIONS_EXECUTIVE",
  RM: "REGIONAL_MANAGER",
  SSE: "SALES_SUPPORT_EXECUTIVE",
} as const;

export const SSO_VIEWER_ROLES: string[] = [
  SSO_ROLES.LE,
  SSO_ROLES.RM,
  SSO_ROLES.SOE,
  SSO_ROLES.SSE,
];

export const SSO_EDITOR_ROLES: string[] = [
  SSO_ROLES.SOE,
  SSO_ROLES.RM,
];

export const SSO_URN_BATCH_ID_ROLES: string[] = [
  SSO_ROLES.SSE,
];

export const SSO_LICENSING_ROLES: string[] = [
  SSO_ROLES.LE,
];