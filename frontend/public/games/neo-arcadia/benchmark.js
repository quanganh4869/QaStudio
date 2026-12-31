// Shared 90-second repeatable flight path. Units are metres, seconds and radians.
export function startBenchmark(game) {
  const { combat: b, f, renderer: r, input, cam, env, cfg, city, audio } = game
  const raw = b.tick,
    states = [],
    base = f.pos.clone(),
    look = f.q.clone()
  let elapsed = 0,
    burst = 0,
    old = 0,
    previous = 0,
    frames = [],
    start = performance.now(),
    calls = 0,
    tris = 0,
    particles = 0,
    meshCount = 0
  let gpu = [],
    queue = [],
    gl = r.getContext(),
    ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'),
    query
  const name = gl.getParameter(
    gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || gl.RENDERER,
  )
  b.reset()
  input.reset()
  cam.mode = 0
  env.weather.mode = 0
  game.benchmark = true
  function path(t) {
    const k = Math.PI / 10,
      phi = (t - 55) * k
    if (t < 15) return [540 * Math.cos(t * 0.13), 1720, 8500 - 182 * t, -0.21, -0.12, 0, 182]
    if (t < 30)
      return [
        (540 * Math.cos(1.95) * (30 - t)) / 15,
        1720 - 76 * (t - 15),
        5770 - 220 * (t - 15),
        -0.33,
        -0.055,
        0.07,
        234,
      ]
    if (t < 45)
      return [
        54 * Math.sin((t - 30) * 0.47),
        580 - 22 * (t - 30),
        2470 - 170 * (t - 30),
        -0.13,
        -0.148 * Math.cos((t - 30) * 0.47),
        -0.29 * Math.sin((t - 30) * 0.47),
        173,
      ]
    if (t < 55) {
      let s = t - 45
      return [38 * (1 - s / 10), 250, -80 - 185 * s - 15 * s * s, 0, 0, 0, 185 + 30 * s]
    }
    if (t < 65)
      return [
        630 * (1 - Math.cos(phi)),
        250 + (930 * (t - 55)) / 10,
        -3430 - 630 * Math.sin(phi),
        0.435,
        -phi,
        -2 * phi,
        218,
      ]
    if (t < 75)
      return [
        1260 - 126 * (t - 65),
        1180 + 300 * Math.sin((t - 65) * 0.35),
        -3430 + 193 * (t - 65),
        0.33 * Math.cos((t - 65) * 0.35),
        Math.PI - 0.58,
        0.22,
        241,
      ]
    return [0, 1075 - 28 * (t - 75), -1500 + 152 * (t - 75), -0.18, Math.PI, 0, 155]
  }
  b.tick = function (dt, t, input) {
    elapsed += dt
    const [x, y, z, pitch, yaw, roll, speed] = path(elapsed)
    f.old.copy(f.pos)
    f.prev.copy(f.q)
    f.pos.set(x, y, z)
    const axis = base.set(0, 1, 0)
    f.q
      .setFromAxisAngle(axis, yaw)
      .multiply(look.setFromAxisAngle(axis.set(1, 0, 0), pitch))
      .multiply(look.setFromAxisAngle(axis.set(0, 0, 1), roll))
    f.axes()
    f.v.copy(f.f).multiplyScalar(speed)
    f.speed = speed
    f.boost = elapsed > 45 && elapsed < 55 ? Math.min(1, (elapsed - 45) * 3) : 0
    f.throttle = 0.41 + f.boost * 0.59
    if (elapsed > 75) {
      if (previous <= 75) b.spawn()
      input.keys.add('KeyY')
      input.keys.add('Mouse2')
      if (b.lock >= 1) b.action('KeyF')
      if (elapsed > burst) {
        burst = elapsed + 1.4
        const p = base
          .copy(f.pos)
          .addScaledVector(f.f, 165)
          .addScaledVector(f.r, Math.sin(elapsed) * 53)
        b.fx.explode(p)
        audio.fx('boom', p)
      }
    }
    previous = elapsed
    raw.call(b, dt, t, input, true)
  }
  const read = () => {
    const timer = performance.now(),
      info = r.info
    if (query) {
      gl.endQuery(ext.TIME_ELAPSED_EXT)
      queue.push(query)
      query = null
    }
    while (queue.length && gl.getQueryParameter(queue[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q = queue.shift()
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT))
        gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6)
      gl.deleteQuery(q)
    }
    if (old) {
      frames.push(timer - old)
      calls += info.render.calls
      tris += info.render.triangles
      particles = Math.max(particles, b.fx.count)
    }
    old = timer
    if (states.length <= elapsed) {
      meshCount = 0
      game.scene.traverseVisible((o) => {
        if (o.isMesh) meshCount++
      })
      states.push({
        s: elapsed,
        geometry: info.memory.geometries,
        textures: info.memory.textures,
        sectors: city.active,
        voices: audio.sources + audio.voices.length,
        heap: performance.memory?.usedJSHeapSize,
        visibleMeshes: meshCount,
        width: r.domElement.width,
        height: r.domElement.height,
      })
    }
    if (elapsed < 90) {
      if (ext && queue.length < 5) {
        query = gl.createQuery()
        gl.beginQuery(ext.TIME_ELAPSED_EXT, query)
      }
      requestAnimationFrame(read)
      return
    }
    b.tick = raw
    input.reset()
    b.reset()
    game.benchmark = false
    const n = frames.length,
      avg = (a) => a.reduce((s, x) => s + x, 0) / a.length,
      ms = avg(frames)
    frames.sort((a, b) => a - b)
    game.results = {
      gpu: name,
      wallSeconds: (timer - start) / 1000,
      loadMs: game.loadMs,
      n,
      fps: 1000 / ms,
      minimum: 1000 / frames.at(-1),
      low: 1000 / avg(frames.slice(-Math.ceil(0.01 * n))),
      ms,
      p95: frames[Math.floor(n * 0.95)],
      p99: frames[Math.floor(n * 0.99)],
      spikes33: frames.filter((v) => v > 33.34).length,
      drawCalls: calls / n,
      triangles: tris / n,
      peakParticles: particles,
      gpuMs: gpu.length ? avg(gpu) : null,
      states,
    }
    console.table({ ...game.results, states: undefined })
    b.say('BENCHMARK   ' + Math.round(game.results.fps) + ' FPS')
  }
  requestAnimationFrame(read)
}
