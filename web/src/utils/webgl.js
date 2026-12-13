// The 3D scene needs WebGL2. If the browser can't create a context we fall
// back to a plain CSS background and the forms still work normally.
export function isWebGL2Available() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(window.WebGL2RenderingContext && canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}
