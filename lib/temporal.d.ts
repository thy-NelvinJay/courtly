// shortcut: TypeScript 5.9 ships no Temporal types (Node 26 has Temporal); declares only what core uses, delete once TypeScript ships them.
declare namespace Temporal {
  class PlainDateTime {
    static from(item: string, options?: { overflow?: "constrain" | "reject" }): PlainDateTime;
    toZonedDateTime(timeZone: string): ZonedDateTime;
  }
  class ZonedDateTime {
    readonly epochMilliseconds: number;
    toPlainDate(): PlainDate;
  }
  class PlainDate {
    static from(item: string): PlainDate;
    add(duration: { days: number }): PlainDate;
    toString(): string;
  }
  class Instant {
    static fromEpochMilliseconds(epochMilliseconds: number): Instant;
    toZonedDateTimeISO(timeZone: string): ZonedDateTime;
  }
}
