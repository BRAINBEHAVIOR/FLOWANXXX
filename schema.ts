import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Game Sessions - Tracks each play session for analytics and progress
 */
export const gameSessions = mysqlTable("game_sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  score: int("score").default(0).notNull(),
  level: int("level").default(1).notNull(),
  duration: int("duration").default(0).notNull(), // Duration in seconds
  dropsCollected: int("dropsCollected").default(0).notNull(),
  dropsMissed: int("dropsMissed").default(0).notNull(),
  isZenMode: boolean("isZenMode").default(false).notNull(),
  backgroundTheme: varchar("backgroundTheme", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GameSession = typeof gameSessions.$inferSelect;
export type InsertGameSession = typeof gameSessions.$inferInsert;

/**
 * User Settings - Stores user preferences and progress
 */
export const userSettings = mysqlTable("user_settings", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  preferredTheme: varchar("preferredTheme", { length: 255 }).default("/images/background_abyss.jpg"),
  soundEnabled: boolean("soundEnabled").default(true).notNull(),
  binauralEnabled: boolean("binauralEnabled").default(false).notNull(),
  binauralFrequency: varchar("binauralFrequency", { length: 32 }).default("alpha"), // alpha, theta, beta
  highScore: int("highScore").default(0).notNull(),
  totalPlayTime: int("totalPlayTime").default(0).notNull(), // Total seconds played
  totalDropsCollected: int("totalDropsCollected").default(0).notNull(),
  currentStreak: int("currentStreak").default(0).notNull(), // Days in a row
  longestStreak: int("longestStreak").default(0).notNull(),
  lastPlayedAt: timestamp("lastPlayedAt"),
  achievements: text("achievements"), // JSON stored as text for TiDB compatibility
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserSettings = typeof userSettings.$inferSelect;
export type InsertUserSettings = typeof userSettings.$inferInsert;

/**
 * Leaderboard - Global rankings
 */
export const leaderboard = mysqlTable("leaderboard", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  userName: varchar("userName", { length: 255 }),
  score: int("score").notNull(),
  level: int("level").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type LeaderboardEntry = typeof leaderboard.$inferSelect;
export type InsertLeaderboardEntry = typeof leaderboard.$inferInsert;
