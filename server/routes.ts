import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { isAuthenticated } from "./replit_integrations/auth/replitAuth";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { db } from "./db";
import { sections, subsections } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication first
  await setupAuth(app);
  registerAuthRoutes(app);
  
  app.get(api.sections.list.path, async (req, res) => {
    try {
      const data = await storage.getSections();
      res.json(data);
    } catch (e) {
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get(api.tests.list.path, async (req, res) => {
    try {
      const data = await storage.getTestsBySubsection(Number(req.params.subsectionId));
      res.json(data);
    } catch (e) {
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get(api.tests.get.path, async (req, res) => {
    try {
      const data = await storage.getTest(Number(req.params.id));
      if (!data) return res.status(404).json({ message: "Test not found" });
      res.json(data);
    } catch (e) {
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post(api.tests.create.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.tests.create.input.parse(req.body);
      const data = await storage.createTest(input);
      res.status(201).json(data);
    } catch (e) {
      if (e instanceof z.ZodError) {
        return res.status(400).json({ message: e.errors[0].message, field: e.errors[0].path.join('.') });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post(api.attempts.start.path, isAuthenticated, async (req: any, res) => {
    try {
      const attempt = await storage.startAttempt(req.user.claims.sub, Number(req.params.id));
      res.status(201).json({ attemptId: attempt.id });
    } catch (e) {
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get(api.attempts.get.path, isAuthenticated, async (req, res) => {
    try {
      const attempt = await storage.getAttempt(Number(req.params.id));
      if (!attempt) return res.status(404).json({ message: "Attempt not found" });
      res.json(attempt);
    } catch (e) {
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post(api.attempts.submitAnswer.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.attempts.submitAnswer.input.parse(req.body);
      await storage.submitAnswer(Number(req.params.id), input.questionId, input.selectedOption, input.status, input.timeSpentSeconds);
      res.json({ success: true });
    } catch (e) {
      if (e instanceof z.ZodError) {
        return res.status(400).json({ message: e.errors[0].message });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post(api.attempts.finish.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.attempts.finish.input.parse(req.body);
      const attempt = await storage.finishAttempt(Number(req.params.id), input.timeTakenSeconds);
      res.json(attempt);
    } catch (e) {
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get(api.leaderboard.get.path, async (req, res) => {
    try {
      const leaderboard = await storage.getLeaderboard(Number(req.params.id));
      res.json(leaderboard);
    } catch (e) {
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  // Seed data function
  async function seedDatabase() {
    try {
      const existing = await storage.getSections();
      if (existing.length === 0) {
        const [neet] = await db.insert(sections).values({ name: "TEST SERIES For Neet 2026", order: 1 }).returning();
        const [jee] = await db.insert(sections).values({ name: "TEST SERIES For Jee 2026", order: 2 }).returning();
        
        const neetSubs = [
          "Year Wise Test (Last 10 year PYQs)",
          "PW Neet Test Series 2026",
          "Allen Neet Test Series 2026",
          "Akash Neet Test Series 2026",
          "Other Neet Test Series 2026"
        ];
        
        for (let i = 0; i < neetSubs.length; i++) {
          await db.insert(subsections).values({ sectionId: neet.id, name: neetSubs[i], order: i + 1 });
        }
        
        const jeeSubs = [
          "Year Wise Test",
          "PW Jee Test Series 2026",
          "Allen Jee Test Series 2026",
          "Other Jee Test Series"
        ];
        
        for (let i = 0; i < jeeSubs.length; i++) {
          await db.insert(subsections).values({ sectionId: jee.id, name: jeeSubs[i], order: i + 1 });
        }
      }
    } catch (e) {
      console.error("Error seeding database", e);
    }
  }

  // Run seed
  seedDatabase().catch(console.error);

  return httpServer;
}
