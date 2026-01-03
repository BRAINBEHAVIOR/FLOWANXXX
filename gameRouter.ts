import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { gameSessions, userSettings, leaderboard } from "../drizzle/schema";
import { eq, desc, sql } from "drizzle-orm";

// Input schemas
const saveSessionSchema = z.object({
  score: z.number(),
  level: z.number(),
  duration: z.number(),
  dropsCollected: z.number(),
  dropsMissed: z.number(),
  isZenMode: z.boolean(),
  backgroundTheme: z.string().optional(),
});

const updateSettingsSchema = z.object({
  preferredTheme: z.string().optional(),
  soundEnabled: z.boolean().optional(),
  binauralEnabled: z.boolean().optional(),
  binauralFrequency: z.string().optional(),
});

export const gameRouter = router({
  // Save a game session
  saveSession: protectedProcedure
    .input(saveSessionSchema)
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // Insert game session
      await db.insert(gameSessions).values({
        userId: ctx.user.id,
        score: input.score,
        level: input.level,
        duration: input.duration,
        dropsCollected: input.dropsCollected,
        dropsMissed: input.dropsMissed,
        isZenMode: input.isZenMode,
        backgroundTheme: input.backgroundTheme,
      });

      // Update user settings (high score, total play time, etc.)
      const existingSettings = await db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, ctx.user.id))
        .limit(1);

      if (existingSettings.length === 0) {
        // Create new settings
        await db.insert(userSettings).values({
          userId: ctx.user.id,
          highScore: input.score,
          totalPlayTime: input.duration,
          totalDropsCollected: input.dropsCollected,
          lastPlayedAt: new Date(),
          currentStreak: 1,
          longestStreak: 1,
        });
      } else {
        const current = existingSettings[0];
        const newHighScore = Math.max(current.highScore, input.score);
        
        // Calculate streak
        const lastPlayed = current.lastPlayedAt ? new Date(current.lastPlayedAt) : null;
        const now = new Date();
        const daysDiff = lastPlayed 
          ? Math.floor((now.getTime() - lastPlayed.getTime()) / (1000 * 60 * 60 * 24))
          : 999;
        
        let newStreak = current.currentStreak;
        if (daysDiff === 1) {
          newStreak = current.currentStreak + 1;
        } else if (daysDiff > 1) {
          newStreak = 1;
        }
        
        const newLongestStreak = Math.max(current.longestStreak, newStreak);

        await db
          .update(userSettings)
          .set({
            highScore: newHighScore,
            totalPlayTime: current.totalPlayTime + input.duration,
            totalDropsCollected: current.totalDropsCollected + input.dropsCollected,
            lastPlayedAt: now,
            currentStreak: newStreak,
            longestStreak: newLongestStreak,
          })
          .where(eq(userSettings.userId, ctx.user.id));
      }

      // Update leaderboard if it's a high score
      if (!input.isZenMode && input.score > 0) {
        const existingEntry = await db
          .select()
          .from(leaderboard)
          .where(eq(leaderboard.userId, ctx.user.id))
          .limit(1);

        if (existingEntry.length === 0) {
          await db.insert(leaderboard).values({
            userId: ctx.user.id,
            userName: ctx.user.name || "Anonymous",
            score: input.score,
            level: input.level,
          });
        } else if (input.score > existingEntry[0].score) {
          await db
            .update(leaderboard)
            .set({
              score: input.score,
              level: input.level,
              userName: ctx.user.name || "Anonymous",
            })
            .where(eq(leaderboard.userId, ctx.user.id));
        }
      }

      return { success: true };
    }),

  // Get user's game stats
  getStats: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const settings = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, ctx.user.id))
      .limit(1);

    if (settings.length === 0) {
      return {
        highScore: 0,
        totalPlayTime: 0,
        totalDropsCollected: 0,
        currentStreak: 0,
        longestStreak: 0,
        totalSessions: 0,
      };
    }

    const sessionCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(gameSessions)
      .where(eq(gameSessions.userId, ctx.user.id));

    return {
      ...settings[0],
      totalSessions: sessionCount[0]?.count || 0,
    };
  }),

  // Get user settings
  getSettings: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const settings = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, ctx.user.id))
      .limit(1);

    if (settings.length === 0) {
      return {
        preferredTheme: "/images/background_abyss.jpg",
        soundEnabled: true,
        binauralEnabled: false,
        binauralFrequency: "alpha",
      };
    }

    return settings[0];
  }),

  // Update user settings
  updateSettings: protectedProcedure
    .input(updateSettingsSchema)
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const existingSettings = await db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, ctx.user.id))
        .limit(1);

      if (existingSettings.length === 0) {
        await db.insert(userSettings).values({
          userId: ctx.user.id,
          ...input,
        });
      } else {
        await db
          .update(userSettings)
          .set(input)
          .where(eq(userSettings.userId, ctx.user.id));
      }

      return { success: true };
    }),

  // Get global leaderboard
  getLeaderboard: publicProcedure
    .input(z.object({ limit: z.number().min(1).max(100).default(10) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const entries = await db
        .select()
        .from(leaderboard)
        .orderBy(desc(leaderboard.score))
        .limit(input.limit);

      return entries;
    }),

  // Get user's recent sessions
  getRecentSessions: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(10) }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const sessions = await db
        .select()
        .from(gameSessions)
        .where(eq(gameSessions.userId, ctx.user.id))
        .orderBy(desc(gameSessions.createdAt))
        .limit(input.limit);

      return sessions;
    }),
});
