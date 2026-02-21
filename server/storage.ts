import { db } from "./db";
import { 
  sections, subsections, tests, questions, userAttempts, userAnswers,
  type InsertSection, type InsertSubsection, type InsertTest, type InsertQuestion,
  type Section, type Subsection, type Test, type Question, type UserAttempt, type UserAnswer
} from "@shared/schema";
import { eq, asc } from "drizzle-orm";

export interface IStorage {
  getSections(): Promise<(Section & { subsections: Subsection[] })[]>;
  getSubsectionsBySection(sectionId: number): Promise<Subsection[]>;
  getTestsBySubsection(subsectionId: number): Promise<Test[]>;
  getTest(id: number): Promise<(Test & { questions: Question[] }) | undefined>;
  
  createTest(test: InsertTest): Promise<Test>;
  createQuestion(question: InsertQuestion): Promise<Question>;
  
  startAttempt(userId: string, testId: number): Promise<UserAttempt>;
  submitAnswer(attemptId: number, questionId: number, selectedOption: number): Promise<UserAnswer>;
  finishAttempt(attemptId: number): Promise<UserAttempt>;
}

export class DatabaseStorage implements IStorage {
  async getSections() {
    const allSections = await db.query.sections.findMany({
      orderBy: [asc(sections.order)],
      with: {
        subsections: {
          orderBy: [asc(subsections.order)],
        }
      }
    });
    return allSections;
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
      with: {
        questions: {
          orderBy: [asc(questions.questionNumber)]
        }
      }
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

  async submitAnswer(attemptId: number, questionId: number, selectedOption: number) {
    const [answer] = await db.insert(userAnswers)
      .values({ attemptId, questionId, selectedOption })
      .returning();
    return answer;
  }

  async finishAttempt(attemptId: number) {
    const attempt = await db.query.userAttempts.findFirst({
      where: eq(userAttempts.id, attemptId)
    });
    if (!attempt) throw new Error("Attempt not found");

    const answers = await db.select().from(userAnswers).where(eq(userAnswers.attemptId, attemptId));
    
    // Calculate score (mock logic for now, +4 for correct, -1 for incorrect)
    let score = 0;
    for (const ans of answers) {
      const [q] = await db.select().from(questions).where(eq(questions.id, ans.questionId));
      if (q && q.correctOption === ans.selectedOption) {
        score += 4;
      } else if (q && ans.selectedOption) {
        score -= 1;
      }
    }

    const [updatedAttempt] = await db.update(userAttempts)
      .set({ score, completedAt: new Date() })
      .where(eq(userAttempts.id, attemptId))
      .returning();

    return updatedAttempt;
  }
}

export const storage = new DatabaseStorage();
