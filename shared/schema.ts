import { pgTable, text, serial, integer, boolean, timestamp, varchar } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";
import { users } from "./models/auth";

export const sections = pgTable("sections", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  order: integer("order").notNull().default(0),
});

export const subsections = pgTable("subsections", {
  id: serial("id").primaryKey(),
  sectionId: integer("section_id").notNull(),
  name: text("name").notNull(),
  order: integer("order").notNull().default(0),
});

export const tests = pgTable("tests", {
  id: serial("id").primaryKey(),
  subsectionId: integer("subsection_id").notNull(),
  name: text("name").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(180),
  totalQuestions: integer("total_questions").notNull().default(180),
  questionPdfUrl: text("question_pdf_url"),
  answerKeyImageUrl: text("answer_key_image_url"),
  isPublished: boolean("is_published").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  testId: integer("test_id").notNull(),
  questionNumber: integer("question_number").notNull(),
  imageUrl: text("image_url").notNull(),
  correctOption: integer("correct_option"), // 1, 2, 3, or 4
});

export const userAttempts = pgTable("user_attempts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  testId: integer("test_id").notNull(),
  score: integer("score").default(0),
  correctCount: integer("correct_count").default(0),
  incorrectCount: integer("incorrect_count").default(0),
  unattemptedCount: integer("unattempted_count").default(0),
  timeTakenSeconds: integer("time_taken_seconds").default(0),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const userAnswers = pgTable("user_answers", {
  id: serial("id").primaryKey(),
  attemptId: integer("attempt_id").notNull(),
  questionId: integer("question_id").notNull(),
  selectedOption: integer("selected_option"), // 1, 2, 3, 4
  status: text("status").notNull().default("saved"), // 'saved', 'review', 'skipped'
  timeSpentSeconds: integer("time_spent_seconds").default(0),
});

// Relations
export const sectionRelations = relations(sections, ({ many }) => ({
  subsections: many(subsections),
}));

export const subsectionRelations = relations(subsections, ({ one, many }) => ({
  section: one(sections, {
    fields: [subsections.sectionId],
    references: [sections.id],
  }),
  tests: many(tests),
}));

export const testRelations = relations(tests, ({ one, many }) => ({
  subsection: one(subsections, {
    fields: [tests.subsectionId],
    references: [subsections.id],
  }),
  questions: many(questions),
}));

export const questionRelations = relations(questions, ({ one }) => ({
  test: one(tests, {
    fields: [questions.testId],
    references: [tests.id],
  }),
}));

export const attemptRelations = relations(userAttempts, ({ one, many }) => ({
  user: one(users, {
    fields: [userAttempts.userId],
    references: [users.id],
  }),
  test: one(tests, {
    fields: [userAttempts.testId],
    references: [tests.id],
  }),
  answers: many(userAnswers),
}));

// Base Schemas
export const insertSectionSchema = createInsertSchema(sections).omit({ id: true });
export const insertSubsectionSchema = createInsertSchema(subsections).omit({ id: true });
export const insertTestSchema = createInsertSchema(tests).omit({ id: true, createdAt: true });
export const insertQuestionSchema = createInsertSchema(questions).omit({ id: true });
export const insertAttemptSchema = createInsertSchema(userAttempts).omit({ id: true, startedAt: true, completedAt: true, score: true });
export const insertAnswerSchema = createInsertSchema(userAnswers).omit({ id: true });

// Types
export type Section = typeof sections.$inferSelect;
export type Subsection = typeof subsections.$inferSelect;
export type Test = typeof tests.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type UserAttempt = typeof userAttempts.$inferSelect;
export type UserAnswer = typeof userAnswers.$inferSelect;

export type InsertSection = z.infer<typeof insertSectionSchema>;
export type InsertSubsection = z.infer<typeof insertSubsectionSchema>;
export type InsertTest = z.infer<typeof insertTestSchema>;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;

// API Contract Types
export type CreateTestRequest = z.infer<typeof insertTestSchema>;
export type UpdateTestRequest = Partial<CreateTestRequest>;

export type SubmitAnswerRequest = {
  questionId: number;
  selectedOption: number | null;
  status: 'saved' | 'review' | 'skipped';
  timeSpentSeconds: number;
};
