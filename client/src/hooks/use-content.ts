import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type SectionResponse, type TestResponse, type CreateTestRequest } from "@shared/routes";

// SECTIONS & SUBSECTIONS
export function useSections() {
  return useQuery({
    queryKey: [api.sections.list.path],
    queryFn: async () => {
      const res = await fetch(api.sections.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch sections");
      return api.sections.list.responses[200].parse(await res.json());
    },
  });
}

// TESTS
export function useTests(subsectionId: number) {
  return useQuery({
    queryKey: [api.tests.list.path, subsectionId],
    queryFn: async () => {
      const url = buildUrl(api.tests.list.path, { subsectionId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch tests");
      return api.tests.list.responses[200].parse(await res.json());
    },
    enabled: !!subsectionId,
  });
}

export function useTest(id: number) {
  return useQuery({
    queryKey: [api.tests.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.tests.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) throw new Error("Test not found");
      if (!res.ok) throw new Error("Failed to fetch test");
      return api.tests.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useCreateTest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateTestRequest) => {
      const validated = api.tests.create.input.parse(data);
      const res = await fetch(api.tests.create.path, {
        method: api.tests.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create test");
      return api.tests.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      // Invalidate all test lists since we don't know exactly which subsection it was added to easily here
      // Ideally we'd pass subsectionId to invalidate specifically
      queryClient.invalidateQueries({ queryKey: [api.tests.list.path] });
    },
  });
}

// ATTEMPTS
export function useStartAttempt() {
  return useMutation({
    mutationFn: async (testId: number) => {
      const url = buildUrl(api.attempts.start.path, { id: testId });
      const res = await fetch(url, { 
        method: api.attempts.start.method,
        credentials: "include" 
      });
      if (!res.ok) throw new Error("Failed to start attempt");
      return api.attempts.start.responses[201].parse(await res.json());
    },
  });
}

export function useSubmitAnswer() {
  return useMutation({
    mutationFn: async ({ attemptId, questionId, selectedOption }: { attemptId: number, questionId: number, selectedOption: number }) => {
      const url = buildUrl(api.attempts.submitAnswer.path, { id: attemptId });
      const res = await fetch(url, {
        method: api.attempts.submitAnswer.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, selectedOption }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to submit answer");
      return api.attempts.submitAnswer.responses[200].parse(await res.json());
    },
  });
}

export function useFinishAttempt() {
  return useMutation({
    mutationFn: async (attemptId: number) => {
      const url = buildUrl(api.attempts.finish.path, { id: attemptId });
      const res = await fetch(url, {
        method: api.attempts.finish.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to finish attempt");
      return api.attempts.finish.responses[200].parse(await res.json());
    },
  });
}
