import { z } from 'zod';
import { insertSectionSchema, insertSubsectionSchema, insertTestSchema, sections, subsections, tests, questions } from './schema';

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
        selectedOption: z.number().min(1).max(4),
      }),
      responses: {
        200: z.object({ success: z.boolean() }),
        401: errorSchemas.unauthorized,
      }
    },
    finish: {
      method: 'POST' as const,
      path: '/api/attempts/:id/finish' as const,
      responses: {
        200: z.object({ score: z.number(), total: z.number() }),
        401: errorSchemas.unauthorized,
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

export type SectionResponse = z.infer<typeof api.sections.list.responses[200]>;
export type TestResponse = z.infer<typeof api.tests.get.responses[200]>;
