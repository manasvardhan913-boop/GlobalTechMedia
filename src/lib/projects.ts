export const projectTypes = [
  { value: "ai", label: "AI project" },
  { value: "website", label: "Website" },
  { value: "mobile", label: "Mobile app" },
  { value: "software", label: "Software product" },
  { value: "robotics", label: "Robotics project" },
  { value: "research", label: "Research project" },
  { value: "hardware", label: "Hardware prototype" },
  { value: "opensource", label: "Open-source project" },
];

export const projectStatuses = [
  { value: "idea", label: "Idea" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
];

export function labelFor(list: { value: string; label: string }[], value: string) {
  return list.find((x) => x.value === value)?.label ?? value;
}

export function isValidUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}