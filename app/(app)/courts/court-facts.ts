import type { Court } from "@/lib/core";

/** ["2 hoops", "Indoor"]: chips on the Court page. */
export const courtFactList = ({ hoops, indoor }: Pick<Court, "hoops" | "indoor">) => [
  `${hoops} ${hoops === 1 ? "hoop" : "hoops"}`,
  indoor ? "Indoor" : "Outdoor",
];

/** "2 hoops · Indoor", shown on Court rows. */
export const courtFacts = (court: Pick<Court, "hoops" | "indoor">) => courtFactList(court).join(" · ");
