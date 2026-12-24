export type Offering = {
  id: string;
  grades: { number: number };
  subjects: { name: string };
  streams: { name: string } | null;
};

export type Mock = {
  id: string;
  title: string;
  duration_minutes: number;
  is_published: boolean;
  question_count: number;
};
