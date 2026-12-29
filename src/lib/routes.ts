/** App-relative route paths. next/link adds the base path. Every path ends with a slash to match trailingSlash. */
export const EXAM_QUIZ_ID = "exam";

export const homePath = (): string => "/";
export const modulePath = (moduleId: string): string => `/modules/${moduleId}/`;
export const lessonPath = (moduleId: string, lessonId: string): string => `/modules/${moduleId}/lessons/${lessonId}/`;
export const examPath = (moduleId: string): string => `/modules/${moduleId}/quizzes/${EXAM_QUIZ_ID}/`;
export const progressPath = (): string => "/progress/";
