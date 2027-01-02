// Solve once before instancing. Each radius includes the full wind excursion,
// so the garden can keep swaying on the GPU without per-frame collision work.
export function settleFlowers(flowers, columns) {
  const ordered = flowers.slice()
  const largest = flowers.reduce((r, f) => Math.max(r, f.radius), 0)
  for (const f of flowers) {
    f.contacts = []
    f.nearby = columns.filter((c) => Math.abs(c.z - f.z) < 1.4 && Math.abs(c.x - f.x) < 1.4)
  }
  for (let pass = 0; pass < 120; pass++) {
    // Start with elastic stems, then relax the spring to let contacts settle.
    const spring = 0.16 * Math.max(0, 1 - pass / 12)
    for (const f of flowers) {
      f.x += (f.base.x - f.x) * spring
      f.y += (f.base.y - f.y) * spring
      f.z += (f.base.z - f.z) * spring
    }
    // Refresh the candidate list frequently while the stems are moving.
    const refresh = pass < 12 || pass % 12 === 0
    if (refresh) ordered.sort((a, b) => a.z - b.z)
    let error = 0
    for (let i = 0; i < ordered.length; i++) {
      const a = ordered[i]
      if (refresh) {
        a.contacts.length = 0
        for (let j = i + 1; j < ordered.length; j++) {
          const b = ordered[j]
          if (b.z - a.z > a.radius + largest + 0.1) break
          const range = a.radius + b.radius + 0.1
          if (Math.abs(a.x - b.x) < range && Math.abs(a.y - b.y) < range) a.contacts.push(b)
        }
      }
      for (const b of a.contacts) {
        const gap = a.radius + b.radius
        let dx = b.x - a.x
        const dy = b.y - a.y,
          dz = b.z - a.z
        if (!dx && !dy && !dz) dx = 0.00001
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz)
        if (distance >= gap) continue
        error = Math.max(error, gap - distance)
        // Smaller blooms on slender stems yield more readily.
        const push = ((pass < 12 ? 1 : 1.3) * (gap - distance)) / distance
        const left = (push * b.radius) / gap,
          right = push - left
        a.x -= dx * left
        a.y -= dy * left
        a.z -= dz * left
        b.x += dx * right
        b.y += dy * right
        b.z += dz * right
      }
    }
    for (const f of flowers) {
      const floor = Math.hypot(f.x, f.z + 38) < 3.72 ? 0.27 : 0
      error = Math.max(error, floor + f.radius - f.y)
      f.y = Math.max(f.y, floor + f.radius)
      for (const c of f.nearby) {
        const dx = f.x - c.x,
          dz = f.z - c.z
        const distance = Math.sqrt(dx * dx + dz * dz)
        const radial = c.radius + f.radius - distance
        const lift = c.top + f.radius - f.y
        if (lift <= 0 || radial <= 0) continue
        error = Math.max(error, Math.min(radial, lift))
        if (lift < radial) f.y += lift
        else if (!distance) f.x += radial
        else {
          f.x += (dx * radial) / distance
          f.z += (dz * radial) / distance
        }
      }
    }
    if (pass >= 12 && refresh && error < 0.00005) break
  }
}
