export type Mock = {
  id: string;
  title: string;
  subject: string;
  duration_minutes: number;
  question_count: number;
};

export type Attempt = { id: string; deadline: string };

export type Question = {
  id: string;
  position: number;
  statement: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  selected: string | null;
  correct?: string;
  explanation?: string | null;
};

export type Result = {
  can_reexam: boolean;
  open_attempt_id: string | null;
  latest: null | {
    attempt_id: string;
    total: number;
    answered: number;
    correct: number;
    percentage: number;
  };
};
