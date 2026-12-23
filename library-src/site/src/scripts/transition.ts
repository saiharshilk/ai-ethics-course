// Home -> Safety. The 3D scene supplies a still of its last frame (inside the marble); that still
// covers the page while it changes, then breaks apart to reveal Safety. Runs after the scene's
// WebGL context is gone, so there is never more than one.
let pending: HTMLImageElement | null = null;

export function cover(shot: string) {
  pending = new Image();
  pending.src = shot;
  pending.alt = '';
  pending.className = 'dissolve';
  document.documentElement.append(pending);
}

export function dissolve() {
  const image = pending;
  if (!image) return;
  pending = null;
  document.documentElement.classList.remove('leaving');
  const finish = (...els: Element[]) => els.forEach((el) => el.remove());

  image.decode().then(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'dissolve';
    canvas.width = Math.min(innerWidth, 1600);
    canvas.height = Math.round((canvas.width * innerHeight) / innerWidth);
    const gl = canvas.getContext('webgl', { premultipliedAlpha: false });
    if (!gl) return finish(image);

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }'));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform sampler2D map; uniform float t; varying vec2 v;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){
        float noise = n(v * 7.) * .7 + n(v * 23.) * .3;
        vec2 push = vec2(n(v * 5. + 3.) - .5, n(v * 5. + 9.) - .5) * t * .22;
        vec2 split = (v - .5) * t * .05;
        vec3 c = vec3(texture2D(map, v + push + split).r, texture2D(map, v + push).g, texture2D(map, v + push - split).b);
        float edge = noise - (t * 1.35 - .2);
        float alpha = smoothstep(-.04, .04, edge);
        c += vec3(.36, .83, .55) * (1. - smoothstep(0., .13, abs(edge))) * step(.01, t) * .8;
        gl_FragColor = vec4(c, alpha);
      }`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return finish(image);
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    const time = gl.getUniformLocation(program, 't');

    const started = performance.now();
    const frame = (now: number) => {
      const fixed = (window as unknown as { __cwDissolveT?: number }).__cwDissolveT;
      const t = fixed ?? Math.min(1, (now - started) / 820);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(time, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (fixed !== undefined) return; // capture mode: hold this frame
      if (t < 1) requestAnimationFrame(frame);
      else {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        finish(canvas);
      }
    };
    requestAnimationFrame((now) => {
      document.documentElement.append(canvas);
      frame(now);
      image.remove();
    });
    if ((window as unknown as { __cwDissolveT?: number }).__cwDissolveT === undefined) setTimeout(() => finish(canvas, image), 1600);
  }).catch(() => finish(image));
}

// Capture mode only (set by the screenshot tooling): lets a test drive the transition frame by frame.
if ((window as unknown as { __cwStill?: boolean }).__cwStill) (window as unknown as { __cwTransition: unknown }).__cwTransition = { cover, dissolve };
