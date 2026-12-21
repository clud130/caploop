// Small read helpers over the state, so pages stay short.
export const userName = (s, id) => s.users.find((u) => u.id === id)?.fullName ?? 'Unknown';
export const groupName = (s, id) => (s.groups.find((g) => g.id === id)?.title ?? 'Unknown group').split(':')[0];
export const myGroupId = (s, uid) => s.members.find((m) => m.userId === uid)?.groupId ?? null;
export const advisorOf = (s, groupId) => s.agreements.find((a) => a.groupId === groupId)?.advisorId ?? null;
export const fileName = (s, id) => (id ? s.files.find((f) => f.id === id) : null);
export const roleOf = (user) => user.roles[0];

export function visibleGroups(s, user) {
  const role = roleOf(user);
  if (role === 'Student') return s.groups.filter((g) => g.id === myGroupId(s, user.id));
  if (role === 'Advisor') return s.groups.filter((g) => advisorOf(s, g.id) === user.id);
  if (role === 'Panel Member') {
    const ids = new Set(s.panel.filter((p) => p.userId === user.id).map((p) => s.defenses.find((d) => d.id === p.defenseId)?.groupId));
    return s.groups.filter((g) => ids.has(g.id));
  }
  return s.groups;
}

export function visibleDefenses(s, user) {
  const role = roleOf(user);
  if (role === 'Student') return s.defenses.filter((d) => d.groupId === myGroupId(s, user.id));
  if (role === 'Advisor') return s.defenses.filter((d) => advisorOf(s, d.groupId) === user.id);
  if (role === 'Panel Member') return s.defenses.filter((d) => s.panel.some((p) => p.defenseId === d.id && p.userId === user.id));
  return s.defenses;
}

export function visibleItems(s, user) {
  const role = roleOf(user);
  if (role === 'Student') return s.items.filter((i) => i.groupId === myGroupId(s, user.id));
  if (role === 'Advisor') return s.items.filter((i) => advisorOf(s, i.groupId) === user.id);
  if (role === 'Panel Member') return s.items.filter((i) => i.raisedBy === user.id);
  return s.items;
}
