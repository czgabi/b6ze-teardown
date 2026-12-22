// How long the graphics chip works on our own picture, in milliseconds, averaged. null where the browser does not tell (Firefox, Safari).
export function gpuTime(gl) {
  const x = gl.getExtension('EXT_disjoint_timer_query_webgl2'); if (!x) return null; let open = null, ms = 0, n = 0; const wait = [];
  return { get ms() { return n > 5 ? ms : null; }, forget() { n = 0; },
    begin() { if (open || wait.length > 3) return; open = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, open); },
    end() { if (open) { gl.endQuery(x.TIME_ELAPSED_EXT); wait.push(open); open = null; }
      while (wait.length && gl.getQueryParameter(wait[0], gl.QUERY_RESULT_AVAILABLE)) { const q = wait.shift(), t = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); if (!gl.getParameter(x.GPU_DISJOINT_EXT) && t > 0 && t < 500) ms = n++ ? ms + (t - ms) * .08 : t; } } };
}
