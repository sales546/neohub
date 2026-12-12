export const ROLES = [
  ["owner", "Owner"], ["admin", "Owner (legacy admin)"], ["city_manager", "City manager"], ["centre_manager", "Centre manager"],
  ["finance", "Finance"], ["sales", "Sales"], ["front_desk", "Front desk"], ["facility", "Facility"], ["hr", "HR"], ["editor", "Content editor"],
];
export const roleLabel = (r) => ROLES.find(([k]) => k === r)?.[1] || r;
