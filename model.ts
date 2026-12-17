export type Task = {id: string, text: string, star: boolean, rank: number}
export type Topic = {id: string, name: string, rows: Task[], order?: string[]}
export const loose = "__no_topic__"
const key = "yansol.tasks.v1"

export function read(): Topic[] {
  const v = Storage.get<string>(key)
  return v == null ? [{id: loose, name: "주제 없음", rows: [], order: []}] : JSON.parse(v)
}
export function write(data: Topic[]) {
  if (!data.length || data[0].id !== loose || !Storage.set(key, JSON.stringify(data))) {
    throw new Error("목록을 저장할 수 없어요.")
  }
}

export function sorted(data: Topic[]) {
  const byID = new Map<string, {row: Task, topic: string}>()
  for (const t of data) {
    for (const row of t.rows) byID.set(row.id, {row, topic: t.id === loose ? "" : t.name})
  }
  const ordered: {row: Task, topic: string}[] = []
  for (const id of data[0].order || []) {
    const entry = byID.get(id)
    if (entry) { ordered.push(entry); byID.delete(id) }
  }
  byID.forEach(entry => ordered.push(entry))
  const active = ordered.filter(x => !x.row.rank)
  const complete = ordered.filter(x => x.row.rank).sort((a,b) => b.row.rank - a.row.rank)
  return active.concat(complete)
}

export type Change = { id: string, field: "star" | "done", value: boolean }
export function update(p: Change) {
  const data = read()
  const rows = data.flatMap(t => t.rows)
  const r = rows.find(x => x.id === p.id)
  if (!r) return
  if (p.field === "star") r.star = p.value
  else if (p.field === "done" && Boolean(r.rank) !== p.value) {
    r.rank = p.value ? 1 + rows.reduce((n,x) => Math.max(n,x.rank),0) : 0
  }
  write(data)
}

// Preserve changes made from the widget while an edit sheet was open.
export function reconcile(base: Topic[], next: Topic[], latest: Topic[]) {
  const prior = new Map(base.flatMap(t => t.rows).map(r => [r.id, r] as const))
  const incoming = new Map(latest.flatMap(t => t.rows).map(r => [r.id, r] as const))
  for (const group of next) {
    for (const r of group.rows) {
      const b = prior.get(r.id), w = incoming.get(r.id)
      if (b && w) {
        if (b.star === r.star) r.star = w.star
        if (b.rank === r.rank) r.rank = w.rank
      }
    }
  }
  for (const [id, old] of prior) {
    const updated = incoming.get(id)
    if (old.rank && updated && !updated.rank && !next.some(t => t.rows.some(r => r.id === id))) {
      const parent = latest.find(t => t.rows.some(r => r.id === id))
      const group = next.find(t => t.id === parent?.id) || next[0]
      group.rows.push(updated)
      next[0].order?.push(id)
    }
  }
  return next
}
