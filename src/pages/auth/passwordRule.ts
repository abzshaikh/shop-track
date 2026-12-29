import { z } from "zod";

const MESSAGE = "Use at least 6 characters, with a letter and a number.";

/** The one password rule, shared by register, reset and profile. */
export const passwordRule = z.string().min(6, MESSAGE).regex(/[A-Za-z]/, MESSAGE).regex(/[0-9]/, MESSAGE);
