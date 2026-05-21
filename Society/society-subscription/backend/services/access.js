const ROLE_HIERARCHY = ["resident", "accountant", "manager", "admin", "super_admin"];
const ADMIN_ROLES = ["accountant", "manager", "admin", "super_admin"];

function normalizeRole(role) {
  return String(role || "").trim().toLowerCase();
}

function isAdminRole(role) {
  return ADMIN_ROLES.includes(normalizeRole(role));
}

function hasRoleAccess(actualRole, requiredRole) {
  const actual = normalizeRole(actualRole);

  if (Array.isArray(requiredRole)) {
    return requiredRole.some((role) => hasRoleAccess(actual, role));
  }

  const required = normalizeRole(requiredRole);
  if (!required) {
    return true;
  }
  if (required === "admin") {
    return isAdminRole(actual);
  }
  if (required === "resident") {
    return actual === "resident";
  }

  const actualLevel = ROLE_HIERARCHY.indexOf(actual);
  const requiredLevel = ROLE_HIERARCHY.indexOf(required);
  if (actualLevel === -1 || requiredLevel === -1) {
    return actual === required;
  }
  return actualLevel >= requiredLevel;
}

module.exports = {
  ADMIN_ROLES,
  ROLE_HIERARCHY,
  hasRoleAccess,
  isAdminRole,
  normalizeRole
};
