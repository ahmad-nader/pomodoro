export interface TaskItem {
  id: string;
  title: string;
  expectedPomodoros: number;
  actualPomodoros: number;
  completed: boolean;
  createdAt: string;
}

export interface NewTask {
  title: string;
  expectedPomodoros: number;
}

export type TaskChanges = Partial<Pick<TaskItem, "actualPomodoros" | "completed">>;
