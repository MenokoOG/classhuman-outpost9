/** App-relative route paths. next/link adds the base path. Every path ends with a slash to match trailingSlash. */
export const EXAM_QUIZ_ID = "exam";

export const homePath = (): string => "/";
export const modulePath = (moduleId: string): string => `/modules/${moduleId}/`;
export const lessonPath = (moduleId: string, lessonId: string): string => `/modules/${moduleId}/lessons/${lessonId}/`;
export const examPath = (moduleId: string): string => `/modules/${moduleId}/quizzes/${EXAM_QUIZ_ID}/`;
export const progressPath = (): string => "/progress/";
export const howItWorksPath = (): string => "/how-it-works/";

/** The ID of the explainer section that documents the progress file. */
export const FILE_FORMAT_ANCHOR = "file-format";
export const fileFormatPath = (): string => `${howItWorksPath()}#${FILE_FORMAT_ANCHOR}`;
