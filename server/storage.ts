import { db } from "./db";
import { 
  sections, subsections, tests, questions, userAttempts, userAnswers,
  type InsertSection, type InsertSubsection, type InsertTest, type InsertQuestion,
  type Section, type Subsection, type Test, type Question, type UserAttempt, type UserAnswer
} from "@shared/schema";
import { eq, asc, desc, sql, and } from "drizzle-orm";

export interface IStorage {
  getSections(): Promise<(Section & { subsections: Subsection[] })[]>;
  getSubsectionsBySection(sectionId: number): Promise<Subsection[]>;
  getTestsBySubsection(subsectionId: number): Promise<Test[]>;
  getTest(id: number): Promise<(Test & { questions: Question[] }) | undefined>;
  
  createTest(test: InsertTest): Promise<Test>;
  createQuestion(question: InsertQuestion): Promise<Question>;
  
  startAttempt(userId: string, testId: number): Promise<UserAttempt>;
  submitAnswer(attemptId: number, questionId: number, selectedOption: number | null, status: string, timeSpentSeconds: number): Promise<UserAnswer>;
  finishAttempt(attemptId: number, timeTakenSeconds: number): Promise<UserAttempt>;
  getAttempt(id: number): Promise<any>;
  getLeaderboard(testId: number): Promise<any[]>;
}

export class DatabaseStorage implements IStorage {
  async getSections() {
    return await db.query.sections.findMany({
      orderBy: [asc(sections.order)],
      with: { subsections: { orderBy: [asc(subsections.order)] } }
    });
  }

  async getSubsectionsBySection(sectionId: number) {
    return await db.select().from(subsections).where(eq(subsections.sectionId, sectionId)).orderBy(asc(subsections.order));
  }

  async getTestsBySubsection(subsectionId: number) {
    return await db.select().from(tests).where(eq(tests.subsectionId, subsectionId)).orderBy(asc(tests.createdAt));
  }

  async getTest(id: number) {
    return await db.query.tests.findFirst({
      where: eq(tests.id, id),
      with: { questions: { orderBy: [asc(questions.questionNumber)] } }
    });
  }

  async createTest(test: InsertTest) {
    const [newTest] = await db.insert(tests).values(test).returning();
    return newTest;
  }

  async createQuestion(question: InsertQuestion) {
    const [newQuestion] = await db.insert(questions).values(question).returning();
    return newQuestion;
  }

  async startAttempt(userId: string, testId: number) {
    const [attempt] = await db.insert(userAttempts).values({ userId, testId }).returning();
    return attempt;
  }

  async submitAnswer(attemptId: number, questionId: number, selectedOption: number | null, status: string, timeSpentSeconds: number) {
    const [existing] = await db.select().from(userAnswers).where(and(eq(userAnswers.attemptId, attemptId), eq(userAnswers.questionId, questionId)));
    if (existing) {
      const [updated] = await db.update(userAnswers)
        .set({ selectedOption, status, timeSpentSeconds })
        .where(eq(userAnswers.id, existing.id))
        .returning();
      return updated;
    }
    const [answer] = await db.insert(userAnswers).values({ attemptId, questionId, selectedOption, status, timeSpentSeconds }).returning();
    return answer;
  }

  async finishAttempt(attemptId: number, timeTakenSeconds: number) {
    const attempt = await db.query.userAttempts.findFirst({ where: eq(userAttempts.id, attemptId), with: { test: true } });
    if (!attempt) throw new Error("Attempt not found");

    const answers = await db.select().from(userAnswers).where(eq(userAnswers.attemptId, attemptId));
    const testQuestions = await db.select().from(questions).where(eq(questions.testId, attempt.testId));

    let score = 0, correct = 0, incorrect = 0, unattempted = 0;
    
    testQuestions.forEach(q => {
      const ans = answers.find(a => a.questionId === q.id);
      if (!ans || !ans.selectedOption) {
        unattempted++;
      } else if (ans.selectedOption === q.correctOption) {
        correct++;
        score += 4;
      } else {
        incorrect++;
        score -= 1;
      }
    });

    const [updated] = await db.update(userAttempts)
      .set({ score, correctCount: correct, incorrectCount: incorrect, unattemptedCount: unattempted, timeTakenSeconds, completedAt: new Date() })
      .where(eq(userAttempts.id, attemptId))
      .returning();
    return updated;
  }

  async getAttempt(id: number) {
    const attempt = await db.query.userAttempts.findFirst({
      where: eq(userAttempts.id, id),
      with: { test: true, answers: true }
    });
    if (!attempt) return undefined;
    
    const testQuestions = await db.select().from(questions).where(eq(questions.testId, attempt.testId)).orderBy(asc(questions.questionNumber));
    const analysis = testQuestions.map(q => {
      const ans = attempt.answers.find(a => a.questionId === q.id);
      return { ...q, userSelected: ans?.selectedOption || null, status: ans?.status || 'skipped' };
    });
    
    return { ...attempt, questions: analysis };
  }

  async getLeaderboard(testId: number) {
    const results = await db.query.userAttempts.findMany({
      where: and(eq(userAttempts.testId, testId), sql`completed_at IS NOT NULL`),
      orderBy: [desc(userAttempts.score), asc(userAttempts.timeTakenSeconds)],
      limit: 10,
      with: { user: true }
    });
    return results.map((r, i) => ({
      rank: i + 1,
      username: r.user.firstName || r.user.email?.split('@')[0] || "Student",
      score: r.score || 0,
      timeTakenSeconds: r.timeTakenSeconds || 0
    }));
  }
}

export const storage = new DatabaseStorage();
