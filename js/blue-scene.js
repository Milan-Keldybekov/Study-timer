// =========================================================
// Blue page background: the landscape picture, drawn with WebGL
// so the grass can sway in the wind.
//
// How it works: for every pixel on screen, a tiny program (the
// "shader") decides which pixel of the picture to show. In the grass
// area it picks a pixel slightly to the left or right, by an amount
// that moves like waves of wind — so the grass appears to bend.
// The trees work the same way: wherever the picture is darker than the
// sky (= a tree), the crowns drift gently while the trunks stay put.
// =========================================================

(() => {
  const canvas = document.getElementById('scene');
  const gl = canvas.getContext('webgl');
  if (!gl) return;               // no WebGL: the CSS background picture is shown instead

  // ---- Settings ----
  const IMAGE_URL = 'images/blue-background.jpg';
  const WIND_STRENGTH = 7.0;     // how far the grass tips sway (in picture pixels)
  const GRASS_TOP = 1345.0;      // y in the picture where the swaying starts (above = still)
  const GRASS_FULL = 1420.0;     // y where the sway reaches full strength (the grass tips)
  const TREE_STRENGTH = 5.0;     // how far the treetops sway (in picture pixels)
  const TREE_HEIGHT = 800.0;     // how far above the ground the sway reaches full strength

  // ---- The shaders (small programs that run on the graphics card) ----
  const vertexSource = `
    attribute vec2 position;
    void main() { gl_Position = vec4(position, 0.0, 1.0); }
  `;

  const fragmentSource = `
    precision mediump float;
    uniform sampler2D picture;
    uniform vec2 screenSize;     // canvas size in pixels
    uniform vec2 imageSize;      // picture size in pixels
    uniform float time;          // seconds
    uniform float windStrength;
    uniform float grassTop;
    uniform float grassFull;
    uniform float treeStrength;
    uniform float treeHeight;

    // How much of a tree is around this spot: 0 = open sky, 1 = tree.
    // Trees are darker than the sky. It looks at a small patch (5 x 5 spots)
    // instead of one pixel, so the result is soft and the edges don't tear.
    float treeAmount(vec2 p) {
      float amount = 0.0;
      for (int i = -2; i <= 2; i++) {
        for (int j = -2; j <= 2; j++) {
          vec2 spot = p + vec2(float(i), float(j)) * 9.0;
          float light = dot(texture2D(picture, spot / imageSize).rgb, vec3(0.299, 0.587, 0.114));
          amount += smoothstep(0.89, 0.55, light);   // sky (0.91) = 0, misty trees = half, dark trees = 1
        }
      }
      return amount / 25.0;
    }

    void main() {
      // "object-fit: cover": scale the picture to fill the screen, centred
      float scale = max(screenSize.x / imageSize.x, screenSize.y / imageSize.y);
      vec2 shown = imageSize * scale;
      vec2 offset = (screenSize - shown) * 0.5;
      vec2 screenPx = vec2(gl_FragCoord.x, screenSize.y - gl_FragCoord.y);
      vec2 p = (screenPx - offset) / scale;          // position in picture pixels

      // how much this row sways: 0 above the grass, 1 at the grass tips,
      // then less further down (the roots don't move)
      float sway = smoothstep(grassTop, grassFull, p.y)
                 * (1.0 - 0.65 * smoothstep(grassFull, grassFull + 450.0, p.y));

      // wind = a few overlapping waves travelling left-to-right,
      // plus slow gusts that make some patches move more than others
      float gust = 0.55 + 0.45 * sin(p.x * 0.0011 - time * 0.55);
      float wave = 0.6 * sin(p.x * 0.0045 - time * 1.6)
                 + 0.3 * sin(p.x * 0.013 - time * 2.7 + p.y * 0.015)
                 + 0.1 * sin(p.x * 0.031 - time * 4.1);
      p.x += sway * gust * wave * windStrength;

      // trees: only above the ground, more the higher up (trunks stay planted)
      float height = smoothstep(grassTop, grassTop - treeHeight, p.y);
      if (height > 0.0) {
        float drift = 0.7 * sin(time * 0.8 + p.x * 0.0015)             // slow lean, the whole crown
                    + 0.3 * sin(time * 2.1 + p.x * 0.011 + p.y * 0.017); // small flutter of the branches
        float treeGust = 0.6 + 0.4 * sin(p.x * 0.0009 - time * 0.45);
        p.x += treeAmount(p) * height * height * drift * treeGust * treeStrength;
      }

      gl_FragColor = texture2D(picture, p / imageSize);
    }
  `;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  gl.useProgram(program);

  // one rectangle that covers the whole canvas
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const positionLoc = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(positionLoc);
  gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

  const loc = (name) => gl.getUniformLocation(program, name);
  gl.uniform1f(loc('windStrength'), WIND_STRENGTH);
  gl.uniform1f(loc('grassTop'), GRASS_TOP);
  gl.uniform1f(loc('grassFull'), GRASS_FULL);
  gl.uniform1f(loc('treeStrength'), TREE_STRENGTH);
  gl.uniform1f(loc('treeHeight'), TREE_HEIGHT);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(loc('screenSize'), canvas.width, canvas.height);
  }
  window.addEventListener('resize', resize);
  resize();

  // load the picture into the graphics card, then start animating
  const image = new Image();
  image.onload = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform2f(loc('imageSize'), image.width, image.height);

    function frame(now) {
      gl.uniform1f(loc('time'), now / 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    canvas.classList.add('is-ready');      // fade the canvas in over the CSS picture
  };
  // Opened by double-clicking the file? Chrome blocks WebGL from reading the
  // normal picture then, so load a copy stored as text inside a script.
  if (location.protocol === 'file:') {
    const script = document.createElement('script');
    script.src = 'images/blue-background-data.js';
    script.onload = () => { image.src = window.BLUE_BACKGROUND_DATA; };
    document.head.appendChild(script);
  } else {
    image.src = IMAGE_URL;
  }
})();
