const courtTimeFormat = (timeZone: string) =>
  new Intl.DateTimeFormat("en", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });

/** A time in a Court's time zone, labelled: "Mon, Dec 7, 6:00 PM GMT+8". */
export const formatCourtTime = (at: string, timeZone: string) => courtTimeFormat(timeZone).format(new Date(at));
