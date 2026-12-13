// The animated WebGL water from the design, unchanged. Only wrapped in a function
// so the page can pause it while the game screen covers it.
export function initWater(c) {
  const gl = c.getContext('webgl', { preserveDrawingBuffer: true });
  if (!gl) return { pause() {}, resume() {} };
  const fs = `precision highp float;uniform vec2 r;uniform float t;
float caustic(vec2 uv,float time){
  vec2 p=mod(uv*6.2831,6.2831)-250.,i=p;float s=1.;
  for(int n=0;n<5;n++){float k=time*(1.-3.5/float(n+1));
    i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));
    s+=1./length(vec2(p.x/(sin(i.x+k)/.005),p.y/(cos(i.y+k)/.005)));}
  return pow(abs(1.17-pow(s/5.,1.4)),8.);
}
void main(){
  vec2 uv=gl_FragCoord.xy/r, q=gl_FragCoord.xy/min(r.x,r.y);
  q+=.015*vec2(sin(q.y*9.+t),cos(q.x*8.+t*.8));           // wave ripple
  vec3 col=mix(vec3(0.,.36,.70),vec3(.05,.72,.82),uv.y);   // deep to shallow
  col+=vec3(.75,.95,1.)*caustic(q*.9,t*.5)*.75;            // bright light net
  col+=vec3(.3,.7,.8)*caustic(q*1.7+.3,t*.35+7.)*.22;      // depth layer
  vec2 d=uv-vec2(.5,1.25);float a=atan(d.x,-d.y);
  float ray=pow(.5+.5*sin(a*22.+t*.6)*sin(a*13.-t*.4),3.);
  col+=vec3(.6,.9,1.)*ray*uv.y*uv.y*.3;                    // sun rays
  gl_FragColor=vec4(col,1.);
}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const R = gl.getUniformLocation(pr, 'r'), T = gl.getUniformLocation(pr, 't');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let running = true, raf = 0, last = 0;
  function draw(ms) {
    last = ms;
    const w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(R, w, h); gl.uniform1f(T, ms / 1000 + 4); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (running && !still) raf = requestAnimationFrame(draw);
  }
  draw(0);
  if (still) addEventListener('resize', () => draw(last)); // reduced motion: one still frame, redrawn on resize
  return {
    pause() { running = false; cancelAnimationFrame(raf); },
    resume() { if (!running) { running = true; raf = requestAnimationFrame(draw); } },
  };
}
