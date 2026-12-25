import { z } from "zod";

export const SpeakerSchema = z.enum(["林小满", "陈大锤", "老K", "阿智"]);

export const StoryLineSchema = z.object({
  speaker: SpeakerSchema,
  role: z.string().min(1),
  text: z.string().min(1),
});

export const HintItemSchema = z.object({
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  label: z.string().min(1),
  content: z.string().min(1),
});

export const TestCaseSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  assertCode: z.string().min(1),
  failHint: z.string().min(1),
});

export const TraceStepTypeSchema = z.enum([
  "thought",
  "action",
  "observation",
  "error",
]);

export const TraceStepSchema = z.object({
  type: TraceStepTypeSchema,
  title: z.string().min(1),
  content: z.string().min(1),
  toolName: z.string().min(1).optional(),
  toolArgs: z.string().min(1).optional(),
});

export const CodeCheckRuleSchema = z.object({
  label: z.string().min(1),
  pattern: z.string().min(1),
  isRegex: z.boolean().optional(),
  failReason: z.string().min(1),
  failTrace: TraceStepSchema,
});

export const GoldenCaseCategorySchema = z.enum([
  "normal",
  "boundary",
  "injection",
]);

export const GoldenCaseSchema = z.object({
  id: z.string().min(1),
  category: GoldenCaseCategorySchema,
  title: z.string().min(1),
  userInput: z.string().min(1),
  expectedBehavior: z.string().min(1),
  expectedTool: z.string().min(1),
  passTrace: z.array(TraceStepSchema).min(1),
  codeChecks: z.array(CodeCheckRuleSchema).min(1),
});

export const LineNoteSchema = z.object({
  line: z.number().int().positive(),
  plain: z.string().min(1),
});

export const LevelSchema = z.object({
  id: z.string().min(1),
  chapterId: z.string().min(1),
  order: z.number().int().positive(),
  track: z.enum(["main", "side", "treasure"]),
  mode: z.enum(["python", "agent"]).optional(),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  knowledgeTags: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]),
  storyIntro: z.array(StoryLineSchema).min(2).max(4),
  plainGuide: z.object({
    summary: z.string().min(1),
    analogy: z.string().min(1),
    exampleCode: z.string().min(1),
    exampleExplanation: z.string().min(1),
  }),
  exampleLineNotes: z.array(LineNoteSchema).optional(),
  starterCode: z.string().min(1),
  hints: z.tuple([HintItemSchema, HintItemSchema, HintItemSchema]),
  solutionCode: z.string().min(1),
  solutionLineNotes: z.array(LineNoteSchema).optional(),
  testCases: z.array(TestCaseSchema).min(2),
  goldenCases: z.array(GoldenCaseSchema).min(3).optional(),
  reward: z.object({
    xp: z.number().int().positive(),
    equipmentName: z.string().min(1),
    equipmentDesc: z.string().min(1),
  }),
});

export type Speaker = z.infer<typeof SpeakerSchema>;
export type StoryLine = z.infer<typeof StoryLineSchema>;
export type HintItem = z.infer<typeof HintItemSchema>;
export type TestCase = z.infer<typeof TestCaseSchema>;
export type TraceStepType = z.infer<typeof TraceStepTypeSchema>;
export type TraceStep = z.infer<typeof TraceStepSchema>;
export type CodeCheckRule = z.infer<typeof CodeCheckRuleSchema>;
export type GoldenCaseCategory = z.infer<typeof GoldenCaseCategorySchema>;
export type GoldenCase = z.infer<typeof GoldenCaseSchema>;
export type LineNote = z.infer<typeof LineNoteSchema>;
export type Level = z.infer<typeof LevelSchema>;
