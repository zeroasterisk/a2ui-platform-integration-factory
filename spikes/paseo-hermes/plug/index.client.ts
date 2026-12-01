import { probe } from "./client/probe";
(globalThis as { __probe?: unknown }).__probe = probe;
