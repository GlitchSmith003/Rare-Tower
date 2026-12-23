export const JOB_COOKIE = "mav_job";
export const SESSION_COOKIE = "mav_session";
export const UNIVERSAL_JOB = "all";

export const DOCUMENT_FOLDERS = [
  { name: "Plans & Drawings", slug: "plans-drawings", sortOrder: 1 },
  { name: "Permits", slug: "permits", sortOrder: 2 },
  { name: "Contracts & Change Orders", slug: "contracts-change-orders", sortOrder: 3 },
  { name: "Invoices & Receipts", slug: "invoices-receipts", sortOrder: 4 },
  { name: "Site Photos", slug: "site-photos", sortOrder: 5 },
  { name: "Specs", slug: "specs", sortOrder: 6 },
] as const;

export const EVENT_CATEGORIES = [
  { value: "INSPECTION", label: "Inspection" },
  { value: "CONCRETE_POUR", label: "Concrete pour" },
  { value: "DELIVERY", label: "Delivery" },
  { value: "SUB_SCHEDULE", label: "Sub schedule" },
  { value: "WALKTHROUGH", label: "Walkthrough" },
  { value: "MILESTONE", label: "Milestone" },
] as const;

export const EVENT_STATUSES = [
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETE", label: "Complete" },
  { value: "CANCELLED", label: "Cancelled" },
] as const;

export const CONTACT_CATEGORIES = [
  { value: "SUBCONTRACTOR", label: "Subcontractor" },
  { value: "SUPPLIER", label: "Supplier" },
  { value: "INSPECTOR", label: "Inspector" },
  { value: "ARCHITECT", label: "Architect" },
  { value: "CLIENT", label: "Client" },
  { value: "INTERNAL_CREW", label: "Internal crew" },
] as const;

export const JOB_STATUSES = [
  { value: "PLANNING", label: "Planning" },
  { value: "ACTIVE", label: "Active" },
  { value: "ON_HOLD", label: "On hold" },
  { value: "COMPLETE", label: "Complete" },
  { value: "ARCHIVED", label: "Archived" },
] as const;

export const ROLES = [
  { value: "ADMIN", label: "Admin" },
  { value: "MANAGER", label: "Manager" },
  { value: "FIELD", label: "Field / Team" },
] as const;

export const JOB_COLORS = [
  "oklch(53% 0.22 27.5)",
  "oklch(38% 0.11 258)",
  "oklch(45% 0.12 155)",
  "oklch(55% 0.14 70)",
  "oklch(48% 0.14 310)",
];

export const ALLOWED_UPLOADS: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
};

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

export const AUDIT_ACTIONS = [
  "SIGN_IN_SUCCESS",
  "SIGN_IN_FAILURE",
  "ACCOUNT_CREATED",
  "PASSWORD_RESET",
  "ROLE_CHANGED",
  "USER_UPDATED",
  "USER_DEACTIVATED",
  "USER_REACTIVATED",
  "JOB_CREATED",
  "JOB_UPDATED",
  "JOB_ARCHIVED",
  "CALENDAR_CREATED",
  "CALENDAR_UPDATED",
  "CALENDAR_DELETED",
  "DOCUMENT_UPLOADED",
  "DOCUMENT_DELETED",
] as const;
