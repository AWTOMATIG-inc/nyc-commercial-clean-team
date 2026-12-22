// Business time zone for anything shown or emailed. (GetTime is the date-only version.)
export const formatNewYorkTime = (date = new Date()) =>
  new Date(date).toLocaleString("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
