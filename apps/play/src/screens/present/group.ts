// Who plays in a presentation. Everything here is temporary: nothing is written into
// anybody's progress, and nobody is ranked. Points can be switched off.

export interface Member {
  id: string;
  name: string;
  /** One of the colours of `GROUP_COLORS`. */
  color: string;
  points: number;
}

export interface Group {
  members: Member[];
  /** Whose turn it is. */
  turn: number;
  /** Moves the turn on by itself after every round. */
  autoTurn: boolean;
  scoring: boolean;
}

export const GROUP_COLORS = ['#2563EB', '#FF6B6B', '#14B8A6', '#FBBF24', '#8B5CF6', '#FF9640', '#5CC45A', '#FF8FBC'] as const;
export const MAX_MEMBERS = 40;
export const NOBODY: Group = { members: [], turn: 0, autoTurn: true, scoring: true };

export function groupOf(names: readonly string[]): Member[] {
  return names
    .map((name) => name.trim().slice(0, 24))
    .filter(Boolean)
    .slice(0, MAX_MEMBERS)
    .map((name, index) => ({ id: `m${index}`, name, color: GROUP_COLORS[index % GROUP_COLORS.length], points: 0 }));
}

/** Names separated by commas, semicolons or lines, in all three languages. */
export const splitNames = (text: string) => text.split(/[,;،؛\n\t]+/).map((name) => name.trim()).filter(Boolean);

export const activeMember = (group: Group): Member | undefined => group.members[group.turn];

export function passTurn(group: Group, by = 1): Group {
  const count = group.members.length;
  return count === 0 ? group : { ...group, turn: (group.turn + by + count) % count };
}

/** Gives the turn to somebody by chance, but not to the same one twice in a row. */
export function drawTurn(group: Group, random: () => number = Math.random): Group {
  const count = group.members.length;
  if (count < 2) return group;
  const step = 1 + Math.floor(random() * (count - 1));
  return passTurn(group, step);
}

export function addPoints(group: Group, memberId: string, points: number): Group {
  return { ...group, members: group.members.map((member) => (member.id === memberId ? { ...member, points: Math.max(0, member.points + points) } : member)) };
}

/** After a round: a point for whoever solved it, then the next one's turn. */
export function afterRound(group: Group, solved: boolean): Group {
  const active = activeMember(group);
  const scored = active && solved && group.scoring ? addPoints(group, active.id, 1) : group;
  return group.autoTurn ? passTurn(scored) : scored;
}

/** For a game that begins again: everybody has the points of that moment, and the first one plays. */
export const backTo = (earlier: Group, group: Group): Group => ({
  ...group,
  turn: 0,
  members: group.members.map((member) => ({ ...member, points: earlier.members.find(({ id }) => id === member.id)?.points ?? 0 })),
});
