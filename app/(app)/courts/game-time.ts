const startFormat = (timeZone: string) =>
  new Intl.DateTimeFormat("en", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });

/** A game's start in its Court's time zone, labelled: "Mon, Dec 7, 6:00 PM GMT+8". */
export const formatGameStart = (startsAt: string, timeZone: string) => startFormat(timeZone).format(new Date(startsAt));

/** The "YYYY-MM-DD" date at a moment in a time zone, for date input bounds. */
export const localDate = (at: Date, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(at);
