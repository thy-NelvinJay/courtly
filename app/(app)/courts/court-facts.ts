import type { Court } from "@/lib/core";

/** "2 hoops · Indoor", shown on Court rows and the Court page. */
export const courtFacts = ({ hoops, indoor }: Pick<Court, "hoops" | "indoor">) =>
  `${hoops} ${hoops === 1 ? "hoop" : "hoops"} · ${indoor ? "Indoor" : "Outdoor"}`;
