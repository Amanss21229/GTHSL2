import { z } from 'zod';
import { insertSectionSchema, insertSubsectionSchema, insertTestSchema, sections, subsections, tests, questions, userAttempts } from './schema';
import { users } from './models/auth';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  })
};

export const api = {
  sections: {
    list: {
      method: 'GET' as const,
      path: '/api/sections' as const,
      responses: {
        200: z.array(z.custom<typeof sections.$inferSelect & { subsections: typeof subsections.$inferSelect[] }>()),
      },
    },
  },
  tests: {
    list: {
      method: 'GET' as const,
      path: '/api/subsections/:subsectionId/tests' as const,
      responses: {
        200: z.array(z.custom<typeof tests.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/tests/:id' as const,
      responses: {
        200: z.custom<typeof tests.$inferSelect & { questions: typeof questions.$inferSelect[] }>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tests' as const,
      input: insertTestSchema,
      responses: {
        201: z.custom<typeof tests.$inferSelect>(),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/tests/:id' as const,
      input: insertTestSchema.partial(),
      responses: {
        200: z.custom<typeof tests.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
        401: errorSchemas.unauthorized,
      },
    }
  },
  attempts: {
    start: {
      method: 'POST' as const,
      path: '/api/tests/:id/attempts' as const,
      responses: {
        201: z.object({ attemptId: z.number() }),
        401: errorSchemas.unauthorized,
      },
    },
    submitAnswer: {
      method: 'POST' as const,
      path: '/api/attempts/:id/answers' as const,
      input: z.object({
        questionId: z.number(),
        selectedOption: z.number().nullable(),
        status: z.enum(['saved', 'review', 'skipped']),
        timeSpentSeconds: z.number(),
      }),
      responses: {
        200: z.object({ success: z.boolean() }),
        401: errorSchemas.unauthorized,
      }
    },
    finish: {
      method: 'POST' as const,
      path: '/api/attempts/:id/finish' as const,
      input: z.object({
        timeTakenSeconds: z.number(),
      }),
      responses: {
        200: z.custom<typeof userAttempts.$inferSelect>(),
        401: errorSchemas.unauthorized,
      }
    },
    get: {
      method: 'GET' as const,
      path: '/api/attempts/:id' as const,
      responses: {
        200: z.custom<typeof userAttempts.$inferSelect & { 
          test: typeof tests.$inferSelect,
          answers: (typeof questions.$inferSelect & { userSelected: number | null })[]
        }>(),
        404: errorSchemas.notFound,
      }
    }
  },
  leaderboard: {
    get: {
      method: 'GET' as const,
      path: '/api/tests/:id/leaderboard' as const,
      responses: {
        200: z.array(z.object({
          rank: z.number(),
          username: z.string(),
          score: z.number(),
          timeTakenSeconds: z.number(),
        })),
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
