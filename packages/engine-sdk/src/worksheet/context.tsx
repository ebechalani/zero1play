import { createContext, useContext, type ReactNode } from 'react';

export interface WorksheetFacts {
  /** Title of the activity. */
  title: string;
  /** What to do, below the title. */
  instruction: string;
  /** This is the copy with the solutions. */
  answers: boolean;
}

const WorksheetContext = createContext<WorksheetFacts>({ title: '', instruction: '', answers: false });
export const useWorksheet = (): WorksheetFacts => useContext(WorksheetContext);

/** Whoever prints an activity knows its title and instruction. Pages below take them from here. */
export function WorksheetProvider({ title, instruction = '', answers = false, children }: Partial<WorksheetFacts> & { title: string; children: ReactNode }) {
  return <WorksheetContext value={{ title, instruction, answers }}>{children}</WorksheetContext>;
}
