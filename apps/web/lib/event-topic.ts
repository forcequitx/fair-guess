import type { EventSource } from "@fair-guess/kit/market";

/** The parts of the Events section, in the order of their buttons. */
export const EVENT_TOPICS = [
  "weather",
  "economy",
  "social",
  "films",
  "chips",
  "companies",
  "space",
  "other",
] as const;
export type EventTopic = (typeof EVENT_TOPICS)[number];

export const TOPIC_NAMES: Record<EventTopic, string> = {
  weather: "Weather",
  economy: "Economy",
  social: "Social media",
  films: "Films",
  chips: "AI chips",
  companies: "Companies",
  space: "Space",
  other: "Other",
};

/** The keeper gives every subject its own unit, so the unit tells what a question is about. */
const TOPIC_BY_UNIT: Record<string, EventTopic> = {
  "degrees Celsius": "weather",
  "degrees Fahrenheit": "weather",
  percent: "economy",
  jobs: "economy",
  "job openings": "economy",
  points: "economy",
  posts: "social",
  dollars: "films",
  "dollars per hour": "chips",
  "dollars of company value": "companies",
  launches: "space",
};

export function topicOf({ unit }: Pick<EventSource, "unit">): EventTopic {
  return TOPIC_BY_UNIT[unit] ?? "other";
}
